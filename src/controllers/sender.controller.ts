import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { OrgId, Requires } from "../auth/context";
import { Privilege } from "../auth/privileges";
import { Domain } from "../entities/domain.entity";
import { EmailRequest } from "../entities/emailRequest.entity";
import { Sender, SenderDto } from "../entities/sender.entity";
import { SmtpAccount } from "../entities/smtpAccount.entity";
import { findOwned } from "../lib/owned";

@ApiTags('senders')
@ApiBearerAuth()
@Controller("senders")
export class SenderController {

    private async apply(organizationId: string, sender: Sender, req: SenderDto) {
        sender.domain = await findOwned(Domain, organizationId, req.domainId);
        sender.smtpAccount = req.smtpAccountId ? await findOwned(SmtpAccount, organizationId, req.smtpAccountId) : null;
        sender.name = req.name ?? '';
        sender.email = req.email;
        return await sender.save();
    }

    @Get()
    @Requires(Privilege.View)
    public async getSenders(@OrgId() organizationId: string) {
        return await Sender.find({where: {organizationId}, relations: {domain: true, smtpAccount: true}, order: {email: 'ASC'}});
    }

    @Get(":id")
    @Requires(Privilege.View)
    public async getSender(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await findOwned(Sender, organizationId, id, {domain: true, smtpAccount: true});
    }

    @Get(":id/emails")
    @Requires(Privilege.View)
    public async getEmails(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await EmailRequest.find({
            where: {organizationId, sender: {id}},
            relations: {sender: {domain: true}},
            order: {createdAt: 'DESC'},
            take: 200,
        });
    }

    @Post()
    @Requires(Privilege.Manage)
    public async createSender(@OrgId() organizationId: string, @Body() req: SenderDto) {
        return await this.apply(organizationId, Sender.create({organizationId}), req);
    }

    @Put(":id")
    @Requires(Privilege.Manage)
    public async updateSender(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string, @Body() req: SenderDto) {
        return await this.apply(organizationId, await findOwned(Sender, organizationId, id), req);
    }

    @Delete(":id")
    @Requires(Privilege.Manage)
    public async removeSender(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        await (await findOwned(Sender, organizationId, id)).remove();
    }
}
