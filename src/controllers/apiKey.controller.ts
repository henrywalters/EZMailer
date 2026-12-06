import { Body, Controller, Delete, ForbiddenException, Get, NotFoundException, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { ApiKeysService } from "../auth/apiKeys.service";
import { CurrentPrincipal, OrgId, Principal, Requires } from "../auth/context";
import { Privilege } from "../auth/privileges";
import { ApiKeyDto } from "../entities/apiKey.entity";

@ApiTags('api-keys')
@ApiBearerAuth()
@Controller('api-keys')
export class ApiKeyController {

    constructor(private readonly apiKeys: ApiKeysService) {}

    private assertUser(principal: Principal) {
        if (principal.kind !== 'user') {
            throw new ForbiddenException('API keys can only be managed by signed-in users');
        }
    }

    @Get()
    @Requires(Privilege.Manage)
    public async getApiKeys(@OrgId() organizationId: string, @CurrentPrincipal() principal: Principal) {
        this.assertUser(principal);
        return await this.apiKeys.list(organizationId);
    }

    @Post()
    @Requires(Privilege.Manage)
    public async createApiKey(@OrgId() organizationId: string, @CurrentPrincipal() principal: Principal, @Body() req: ApiKeyDto) {
        this.assertUser(principal);
        return await this.apiKeys.create(organizationId, req.name, principal.name);
    }

    @Delete(":id")
    @Requires(Privilege.Manage)
    public async revokeApiKey(@OrgId() organizationId: string, @CurrentPrincipal() principal: Principal, @Param("id", ParseUUIDPipe) id: string) {
        this.assertUser(principal);
        if (!await this.apiKeys.revoke(organizationId, id)) {
            throw new NotFoundException('ApiKey not found');
        }
    }
}
