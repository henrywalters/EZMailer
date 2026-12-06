import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { Interval } from "@nestjs/schedule";
import Handlebars from "handlebars";
import { isEmail } from "class-validator";
import { createTransport, Transporter } from "nodemailer";
import { requireEnv } from "../env";
import { EmailPriority, EmailRequest, EmailStatus } from "../entities/emailRequest.entity";
import { Sender } from "../entities/sender.entity";
import { SmtpAccount, SmtpSecurity } from "../entities/smtpAccount.entity";
import { WebHook, WebHookType } from "../entities/webhook.entity";
import { decryptSecret } from "../lib/secrets";

const MAX_ATTEMPTS = 3;
const MAX_RECIPIENTS = 50;
const BATCH_SIZE = 50;
const SEND_INTERVAL_MS = parseInt(process.env.EMAIL_DELAY ?? '5000', 10);
const WEBHOOK_TIMEOUT_MS = 5000;
const SMTP_TIMEOUT_MS = 15000;

@Injectable()
export class EmailService {

    private readonly logger = new Logger(EmailService.name);
    private readonly publicUrl = requireEnv('PUBLIC_URL').replace(/\/$/, '');
    private processing = false;

    public render(body: string, context: Record<string, unknown> = {}) {
        try {
            return Handlebars.compile(body)(context);
        } catch (e) {
            throw new BadRequestException(`Template could not be rendered: ${e.message}`);
        }
    }

    public assertValidTemplate(body: string) {
        try {
            Handlebars.precompile(body);
        } catch (e) {
            throw new BadRequestException(`Template has a syntax error: ${e.message}`);
        }
    }

    public parseRecipients(field: string, value: string | undefined | null, required = false): string | null {
        const addresses = (value ?? '').split(',').map(a => a.trim()).filter(a => a.length > 0);
        if (required && addresses.length === 0) {
            throw new BadRequestException(`${field} must contain at least one address`);
        }
        if (addresses.length > MAX_RECIPIENTS) {
            throw new BadRequestException(`${field} may contain at most ${MAX_RECIPIENTS} addresses`);
        }
        const invalid = addresses.filter(a => !isEmail(a));
        if (invalid.length > 0) {
            throw new BadRequestException(`${field} contains invalid addresses: ${invalid.join(', ')}`);
        }
        return addresses.length > 0 ? addresses.join(',') : null;
    }

    public trackingPixel(emailId: string) {
        return `<img src="${this.publicUrl}/tracking/${emailId}" alt="" width="1" height="1" style="display:none">`;
    }

    public transportFor(account: SmtpAccount): Transporter {
        const password = account.encryptedPassword ? decryptSecret(account.encryptedPassword) : undefined;
        return createTransport({
            host: account.host,
            port: account.port,
            secure: account.security === SmtpSecurity.Tls,
            requireTLS: account.security === SmtpSecurity.StartTls,
            ignoreTLS: account.security === SmtpSecurity.None,
            auth: account.username ? {user: account.username, pass: password} : undefined,
            connectionTimeout: SMTP_TIMEOUT_MS,
            greetingTimeout: SMTP_TIMEOUT_MS,
            socketTimeout: SMTP_TIMEOUT_MS,
        });
    }

    public async loadAccount(organizationId: string, id: string) {
        return await SmtpAccount.createQueryBuilder('a')
            .addSelect('a.encryptedPassword')
            .where('a.id = :id AND a.organizationId = :organizationId', {id, organizationId})
            .getOne();
    }

    public async verifyAccount(account: SmtpAccount) {
        const transport = this.transportFor(account);
        try {
            await transport.verify();
            return {ok: true};
        } catch (e) {
            this.logger.warn(`SMTP verification failed for account ${account.id}: ${e.message}`);
            return {ok: false, error: this.describeSmtpError(e)};
        } finally {
            transport.close();
        }
    }

    private describeSmtpError(error: {code?: string, responseCode?: number}) {
        switch (error.code) {
            case 'EAUTH':
                return 'The SMTP server rejected the username or password';
            case 'ETIMEDOUT':
            case 'ECONNECTION':
            case 'ECONNREFUSED':
            case 'ESOCKET':
            case 'EDNS':
                return 'Could not connect to the SMTP server';
            case 'ETLS':
                return 'TLS negotiation with the SMTP server failed';
            default:
                return error.responseCode ? `The SMTP server responded with code ${error.responseCode}` : 'The SMTP server could not be verified';
        }
    }

    @Interval(SEND_INTERVAL_MS)
    public async processEmailRequests() {
        if (this.processing) {
            return;
        }
        this.processing = true;
        try {
            const requests = await EmailRequest.find({
                where: {status: EmailStatus.Pending},
                relations: {sender: {domain: true, smtpAccount: true}},
                order: {createdAt: 'ASC'},
                take: BATCH_SIZE,
            });
            for (const request of requests) {
                await this.attempt(request);
            }
        } catch (e) {
            this.logger.error(`Processing pending emails failed: ${e.message}`);
        } finally {
            this.processing = false;
        }
    }

    private async attempt(request: EmailRequest) {
        request.attempts++;
        try {
            await this.send(request);
            request.status = EmailStatus.Sent;
            request.sentAt = new Date();
            request.lastError = null;
        } catch (e) {
            request.lastError = (e.message ?? String(e)).slice(0, 1000);
            this.logger.warn(`Email ${request.id} attempt ${request.attempts} failed: ${request.lastError}`);
            if (request.attempts >= MAX_ATTEMPTS) {
                request.status = EmailStatus.Rejected;
            }
        }
        await request.save();
        if (request.status === EmailStatus.Sent) {
            await this.processWebHooks(WebHookType.EmailSent, request);
        }
    }

    private async send(req: EmailRequest) {
        const sender = req.sender;
        if (!sender) {
            throw new Error('The sender for this email was deleted');
        }
        if (!sender.smtpAccount) {
            throw new Error(`Sender ${sender.email}@${sender.domain.domain} has no SMTP account`);
        }

        const account = await this.loadAccount(req.organizationId, sender.smtpAccount.id);
        if (!account) {
            throw new Error('SMTP account not found');
        }

        const transport = this.transportFor(account);
        try {
            await transport.sendMail({
                from: {name: sender.name, address: `${sender.email}@${sender.domain.domain}`},
                to: req.to,
                cc: req.cc ?? undefined,
                bcc: req.bcc ?? undefined,
                subject: req.subject,
                html: req.body,
                priority: req.priority ?? EmailPriority.Normal,
            });
        } finally {
            transport.close();
        }
    }

    public async processWebHooks(type: WebHookType, email: EmailRequest) {
        const webhooks = await WebHook.find({
            where: {organizationId: email.organizationId, type, active: true},
            relations: {domain: true, sender: true},
        });

        const payload = JSON.stringify({timestamp: new Date().toISOString(), type, email});

        for (const webhook of webhooks) {
            if (webhook.domain && webhook.domain.id !== email.sender?.domain?.id) {
                continue;
            }
            if (webhook.sender && webhook.sender.id !== email.sender?.id) {
                continue;
            }
            try {
                const res = await fetch(webhook.endpoint, {
                    method: 'POST',
                    headers: {'content-type': 'application/json'},
                    body: payload,
                    redirect: 'manual',
                    signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
                });
                if (!res.ok) {
                    this.logger.warn(`Webhook ${webhook.id} responded ${res.status}`);
                }
            } catch (e) {
                this.logger.warn(`Webhook ${webhook.id} failed: ${e.message}`);
            }
        }
    }

    public async loadSender(organizationId: string, id: string) {
        return await Sender.findOne({where: {id, organizationId}, relations: {domain: true, smtpAccount: true}});
    }
}
