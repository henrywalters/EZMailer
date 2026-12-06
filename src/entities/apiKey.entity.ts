import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";
import { BaseEntity, Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

export class ApiKeyDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    @ApiProperty()
    public name: string;
}

@Entity()
export class ApiKey extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    public id: string;

    @Index("IDX_api_key_organizationId")
    @Column({type: "varchar", length: 36})
    public organizationId: string;

    @CreateDateColumn()
    public createdAt: Date;

    @Column()
    public name: string;

    @Column({type: "char", length: 64, select: false})
    public secretHash?: string;

    @Column({type: "varchar", length: 255})
    public createdBy: string;

    @Column({type: "datetime", nullable: true})
    public lastUsedAt: Date | null;

    @Column({type: "datetime", nullable: true})
    public revokedAt: Date | null;
}
