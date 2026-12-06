import { NotFoundException } from '@nestjs/common';
import { BaseEntity, FindOptionsRelations, FindOptionsWhere } from 'typeorm';

type OrgEntity = BaseEntity & {id: string, organizationId: string};

export async function findOwned<T extends OrgEntity>(
    entity: {new (): T} & typeof BaseEntity,
    organizationId: string,
    id: string | undefined | null,
    relations?: FindOptionsRelations<T>,
): Promise<T> {
    const where = {id, organizationId} as FindOptionsWhere<T>;
    const found = id ? await entity.findOne<T>({where, relations}) : null;
    if (!found) {
        throw new NotFoundException(`${entity.name} not found`);
    }
    return found;
}
