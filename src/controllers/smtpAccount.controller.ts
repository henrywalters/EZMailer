import { Body, Controller, Delete, Get, NotFoundException, Param, ParseUUIDPipe, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { OrgId, Requires } from "../auth/context";
import { Privilege } from "../auth/privileges";
import { SmtpAccount, SmtpAccountDto } from "../entities/smtpAccount.entity";
import { findOwned } from "../lib/owned";
import { encryptSecret } from "../lib/secrets";
import { EmailService } from "../services/email.service";

@ApiTags('smtp-accounts')
@ApiBearerAuth()
@Controller("smtp-accounts")
export class SmtpAccountController {

    constructor(private readonly emails: EmailService) {}

    private async apply(account: SmtpAccount, req: SmtpAccountDto) {
        account.name = req.name;
        account.host = req.host.trim();
        account.port = req.port;
        account.security = req.security;
        account.username = req.username?.trim() || null;
        if (req.password !== undefined) {
            account.encryptedPassword = req.password.length > 0 ? encryptSecret(req.password) : null;
            account.hasPassword = req.password.length > 0;
        }
        await account.save();
        delete account.encryptedPassword;
        return account;
    }

    @Get()
    @Requires(Privilege.View)
    public async getAccounts(@OrgId() organizationId: string) {
        return await SmtpAccount.find({where: {organizationId}, order: {name: 'ASC'}});
    }

    @Get(":id")
    @Requires(Privilege.View)
    public async getAccount(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await findOwned(SmtpAccount, organizationId, id);
    }

    @Post()
    @Requires(Privilege.Manage)
    public async createAccount(@OrgId() organizationId: string, @Body() req: SmtpAccountDto) {
        return await this.apply(SmtpAccount.create({organizationId, hasPassword: false}), req);
    }

    @Put(":id")
    @Requires(Privilege.Manage)
    public async updateAccount(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string, @Body() req: SmtpAccountDto) {
        return await this.apply(await findOwned(SmtpAccount, organizationId, id), req);
    }

    @Post(":id/verify")
    @Requires(Privilege.Manage)
    public async verifyAccount(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        const account = await this.emails.loadAccount(organizationId, id);
        if (!account) {
            throw new NotFoundException('SmtpAccount not found');
        }
        return await this.emails.verifyAccount(account);
    }

    @Delete(":id")
    @Requires(Privilege.Manage)
    public async removeAccount(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        await (await findOwned(SmtpAccount, organizationId, id)).remove();
    }
}
