import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiQuery, ApiTags } from "@nestjs/swagger";
import { OrgId, Requires } from "../auth/context";
import { Privilege } from "../auth/privileges";
import { EmailPriority, EmailRequest, EmailRequestDto, EmailStatus } from "../entities/emailRequest.entity";
import { Sender } from "../entities/sender.entity";
import { Template } from "../entities/template.entity";
import { findOwned } from "../lib/owned";
import { EmailService } from "../services/email.service";

const MAX_PAGE = 200;

@ApiTags('emails')
@ApiBearerAuth()
@Controller("emails")
export class EmailController {

    constructor(private readonly emails: EmailService) {}

    @Get()
    @Requires(Privilege.View)
    @ApiQuery({name: 'status', enum: EmailStatus, required: false})
    @ApiQuery({name: 'limit', required: false})
    @ApiQuery({name: 'offset', required: false})
    public async getEmails(@OrgId() organizationId: string, @Query('status') status?: string, @Query('limit') limit?: string, @Query('offset') offset?: string) {
        return await EmailRequest.find({
            where: {organizationId, ...(Object.values(EmailStatus).includes(status as EmailStatus) ? {status: status as EmailStatus} : {})},
            relations: {sender: {domain: true}},
            order: {createdAt: 'DESC'},
            take: Math.min(Math.max(parseInt(limit ?? '50', 10) || 50, 1), MAX_PAGE),
            skip: Math.max(parseInt(offset ?? '0', 10) || 0, 0),
        });
    }

    @Get(":id")
    @Requires(Privilege.View)
    public async getEmail(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await findOwned(EmailRequest, organizationId, id, {sender: {domain: true}});
    }

    @Post()
    @Requires(Privilege.Send)
    public async sendEmail(@OrgId() organizationId: string, @Body() req: EmailRequestDto) {
        const sender = await findOwned(Sender, organizationId, req.senderId, {domain: true});
        const template = await findOwned(Template, organizationId, req.templateId);

        const email = EmailRequest.create({
            organizationId,
            sender,
            subject: req.subject,
            to: this.emails.parseRecipients('to', req.to, true),
            cc: this.emails.parseRecipients('cc', req.cc),
            bcc: this.emails.parseRecipients('bcc', req.bcc),
            priority: req.priority ?? EmailPriority.Normal,
            status: EmailStatus.Pending,
            attempts: 0,
            body: this.emails.render(template.body, req.context ?? {}),
        });
        await email.save();

        email.body += this.emails.trackingPixel(email.id);
        await email.save();

        return email;
    }
}
