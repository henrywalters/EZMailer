import { Injectable } from "@nestjs/common";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { IsNull } from "typeorm";
import { ApiKey } from "../entities/apiKey.entity";

const LAST_USED_RESOLUTION_MS = 60 * 1000;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function hash(secret: string) {
    return createHash('sha256').update(secret).digest('hex');
}

@Injectable()
export class ApiKeysService {

    public async create(organizationId: string, name: string, createdBy: string) {
        const secret = randomBytes(32).toString('base64url');
        const key = ApiKey.create({organizationId, name, createdBy, secretHash: hash(secret), lastUsedAt: null, revokedAt: null});
        await key.save();
        delete key.secretHash;
        return {apiKey: key, token: Buffer.from(`${key.id}.${secret}`).toString('base64')};
    }

    public async authenticate(token: string): Promise<ApiKey | null> {
        const decoded = Buffer.from(token, 'base64').toString('utf8');
        const separator = decoded.indexOf('.');
        const id = decoded.slice(0, separator);
        const secret = decoded.slice(separator + 1);
        if (separator < 0 || !UUID_PATTERN.test(id) || secret.length === 0) {
            return null;
        }

        const key = await ApiKey.createQueryBuilder('k')
            .addSelect('k.secretHash')
            .where('k.id = :id AND k.revokedAt IS NULL', {id})
            .getOne();
        if (!key?.secretHash) {
            return null;
        }

        const expected = Buffer.from(key.secretHash, 'hex');
        const actual = Buffer.from(hash(secret), 'hex');
        if (!timingSafeEqual(expected, actual)) {
            return null;
        }

        if (!key.lastUsedAt || Date.now() - key.lastUsedAt.getTime() > LAST_USED_RESOLUTION_MS) {
            await ApiKey.update({id: key.id}, {lastUsedAt: new Date()});
        }
        delete key.secretHash;
        return key;
    }

    public async list(organizationId: string) {
        return await ApiKey.find({where: {organizationId, revokedAt: IsNull()}, order: {createdAt: 'DESC'}});
    }

    public async revoke(organizationId: string, id: string) {
        const result = await ApiKey.update({id, organizationId, revokedAt: IsNull()}, {revokedAt: new Date()});
        return (result.affected ?? 0) > 0;
    }
}
