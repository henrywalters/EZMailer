import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Logger, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { belongsTo, hasPrivileges, HAuthVerifier } from "hauth-lib/server";
import { requireEnv } from "../env";
import { ApiKeysService } from "./apiKeys.service";
import { AuthenticatedRequest, Principal, PRIVILEGES_KEY, PUBLIC_KEY } from "./context";
import { API_KEY_PRIVILEGES, Privilege } from "./privileges";

export const ORGANIZATION_HEADER = 'x-organization-id';

@Injectable()
export class AuthGuard implements CanActivate {

    private readonly logger = new Logger(AuthGuard.name);
    private readonly verifier = new HAuthVerifier({
        issuer: requireEnv('HAUTH_ISSUER'),
        applicationId: requireEnv('HAUTH_APPLICATION_ID'),
    });

    constructor(private readonly reflector: Reflector, private readonly apiKeys: ApiKeysService) {}

    private async userPrincipal(req: AuthenticatedRequest, token: string): Promise<Principal> {
        let claims;
        try {
            claims = await this.verifier.verify(token);
        } catch (e) {
            this.logger.warn(e.message);
            throw new UnauthorizedException();
        }

        const organizationId = req.header(ORGANIZATION_HEADER);
        if (!organizationId) {
            throw new ForbiddenException(`The ${ORGANIZATION_HEADER} header is required`);
        }
        if (!belongsTo(claims, organizationId)) {
            throw new ForbiddenException('You are not a member of this organization');
        }

        return {kind: 'user', id: claims.sub, name: claims.email ?? claims.sub, organizationId, privileges: claims.privileges};
    }

    private async apiKeyPrincipal(token: string): Promise<Principal> {
        const key = await this.apiKeys.authenticate(token);
        if (!key) {
            throw new UnauthorizedException();
        }
        return {kind: 'apiKey', id: key.id, name: key.name, organizationId: key.organizationId, privileges: API_KEY_PRIVILEGES};
    }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const targets = [context.getHandler(), context.getClass()];
        if (this.reflector.getAllAndOverride<boolean>(PUBLIC_KEY, targets)) {
            return true;
        }

        const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
        const header = req.header('authorization')?.trim();
        if (!header) {
            throw new UnauthorizedException();
        }

        const [scheme, credential, ...rest] = header.split(/\s+/);
        if (rest.length > 0) {
            throw new UnauthorizedException();
        }

        req.principal = scheme === 'Bearer' && credential
            ? await this.userPrincipal(req, credential)
            : await this.apiKeyPrincipal(scheme === 'ApiKey' && credential ? credential : header);

        const required = this.reflector.getAllAndOverride<Privilege[]>(PRIVILEGES_KEY, targets) ?? [];
        if (!hasPrivileges(req.principal, ...required)) {
            throw new ForbiddenException(`Requires the ${required.join(', ')} privilege`);
        }

        return true;
    }
}
