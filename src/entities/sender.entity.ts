import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsNotEmpty, IsOptional, IsString, IsUUID, Matches, MaxLength } from "class-validator";
import { BaseEntity, Column, Entity, Index, ManyToOne, PrimaryGeneratedColumn } from "typeorm";
import { Domain } from "./domain.entity";
import { SmtpAccount } from "./smtpAccount.entity";

export class SenderDto {
    @IsString()
    @IsOptional()
    @MaxLength(255)
    @ApiPropertyOptional()
    public name: string;

    @IsString()
    @IsNotEmpty()
    @Matches(/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$/, {message: 'email must be the part before the @, e.g. noreply'})
    @MaxLength(64)
    @ApiProperty({example: 'noreply'})
    public email: string;

    @IsUUID()
    @ApiProperty()
    public domainId: string;

    @IsUUID()
    @IsOptional()
    @ApiPropertyOptional()
    public smtpAccountId?: string | null;
}

@Entity()
export class Sender extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    public id: string;

    @Index("IDX_sender_organizationId")
    @Column({type: "varchar", length: 36})
    public organizationId: string;

    @Column()
    public name: string;

    @Column()
    public email: string;

    @ManyToOne(() => Domain, {onDelete: "CASCADE"})
    public domain: Domain;

    @ManyToOne(() => SmtpAccount, {nullable: true, onDelete: "SET NULL"})
    public smtpAccount: SmtpAccount | null;
}
