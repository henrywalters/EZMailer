import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { OrgId, Requires } from "../auth/context";
import { Privilege } from "../auth/privileges";
import { Domain } from "../entities/domain.entity";
import { Sender } from "../entities/sender.entity";
import { WebHook, WebHookDto } from "../entities/webhook.entity";
import { findOwned } from "../lib/owned";

@ApiTags('webhooks')
@ApiBearerAuth()
@Controller('webhooks')
export class WebHookController {

    private async apply(organizationId: string, webhook: WebHook, req: WebHookDto) {
        webhook.type = req.type;
        webhook.endpoint = req.endpoint;
        webhook.domain = req.domainId ? await findOwned(Domain, organizationId, req.domainId) : null;
        webhook.sender = req.senderId ? await findOwned(Sender, organizationId, req.senderId) : null;
        return await webhook.save();
    }

    @Get()
    @Requires(Privilege.View)
    public async getWebHooks(@OrgId() organizationId: string) {
        return await WebHook.find({where: {organizationId, active: true}, relations: {domain: true, sender: true}, order: {createdAt: 'DESC'}});
    }

    @Get(":id")
    @Requires(Privilege.View)
    public async getWebHook(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await findOwned(WebHook, organizationId, id, {domain: true, sender: true});
    }

    @Post()
    @Requires(Privilege.Manage)
    public async createWebHook(@OrgId() organizationId: string, @Body() req: WebHookDto) {
        return await this.apply(organizationId, WebHook.create({organizationId, active: true}), req);
    }

    @Put(":id")
    @Requires(Privilege.Manage)
    public async updateWebHook(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string, @Body() req: WebHookDto) {
        return await this.apply(organizationId, await findOwned(WebHook, organizationId, id), req);
    }

    @Delete(":id")
    @Requires(Privilege.Manage)
    public async deleteWebHook(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        await (await findOwned(WebHook, organizationId, id)).remove();
    }
}
