import { Body, ConflictException, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { OrgId, Requires } from "../auth/context";
import { Privilege } from "../auth/privileges";
import { Domain, DomainDto } from "../entities/domain.entity";
import { EmailRequest } from "../entities/emailRequest.entity";
import { Sender } from "../entities/sender.entity";
import { findOwned } from "../lib/owned";

@ApiTags('domains')
@ApiBearerAuth()
@Controller("domains")
export class DomainController {

    private async assertUnique(organizationId: string, domain: string, id?: string) {
        const existing = await Domain.findOneBy({organizationId, domain: domain.toLowerCase()});
        if (existing && existing.id !== id) {
            throw new ConflictException('This domain already exists');
        }
    }

    @Get()
    @Requires(Privilege.View)
    public async getDomains(@OrgId() organizationId: string) {
        return await Domain.find({where: {organizationId}, order: {domain: 'ASC'}});
    }

    @Get(":id")
    @Requires(Privilege.View)
    public async getDomain(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await findOwned(Domain, organizationId, id);
    }

    @Get(":id/senders")
    @Requires(Privilege.View)
    public async getSenders(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await Sender.find({where: {organizationId, domain: {id}}, relations: {domain: true, smtpAccount: true}});
    }

    @Get(":id/emails")
    @Requires(Privilege.View)
    public async getEmails(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await EmailRequest.find({
            where: {organizationId, sender: {domain: {id}}},
            relations: {sender: {domain: true}},
            order: {createdAt: 'DESC'},
            take: 200,
        });
    }

    @Post()
    @Requires(Privilege.Manage)
    public async createDomain(@OrgId() organizationId: string, @Body() req: DomainDto) {
        await this.assertUnique(organizationId, req.domain);
        return await Domain.create({organizationId, domain: req.domain.toLowerCase()}).save();
    }

    @Put(":id")
    @Requires(Privilege.Manage)
    public async updateDomain(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string, @Body() req: DomainDto) {
        const domain = await findOwned(Domain, organizationId, id);
        await this.assertUnique(organizationId, req.domain, id);
        domain.domain = req.domain.toLowerCase();
        return await domain.save();
    }

    @Delete(":id")
    @Requires(Privilege.Manage)
    public async removeDomain(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        await (await findOwned(Domain, organizationId, id)).remove();
    }
}
