import { ApiProperty } from "@nestjs/swagger";
import { IsFQDN } from "class-validator";
import { BaseEntity, Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

export class DomainDto {
    @IsFQDN()
    @ApiProperty({example: 'henrywalters.dev'})
    public domain: string;
}

@Entity()
@Index("IDX_domain_organization_domain", ["organizationId", "domain"], {unique: true})
export class Domain extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    public id: string;

    @Column({type: "varchar", length: 36})
    public organizationId: string;

    @Column()
    public domain: string;
}
