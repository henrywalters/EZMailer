import { createParamDecorator, ExecutionContext, SetMetadata } from "@nestjs/common";
import { Request } from "express";
import { Privilege } from "./privileges";

export const PUBLIC_KEY = 'ezmailer:public';
export const PRIVILEGES_KEY = 'ezmailer:privileges';

export interface Principal {
    kind: 'user' | 'apiKey';
    id: string;
    name: string;
    organizationId: string;
    privileges: string[];
}

export type AuthenticatedRequest = Request & {principal?: Principal};

export const Public = () => SetMetadata(PUBLIC_KEY, true);

export const Requires = (...privileges: Privilege[]) => SetMetadata(PRIVILEGES_KEY, privileges);

export const CurrentPrincipal = createParamDecorator((_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<AuthenticatedRequest>().principal);

export const OrgId = createParamDecorator((_: unknown, ctx: ExecutionContext) =>
    ctx.switchToHttp().getRequest<AuthenticatedRequest>().principal?.organizationId);
