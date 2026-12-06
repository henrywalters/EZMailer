import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsOptional, IsUrl, IsUUID } from "class-validator";
import { BaseEntity, Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Domain } from "./domain.entity";
import { Sender } from "./sender.entity";

export enum WebHookType {
    EmailSent = 'email_sent',
    EmailOpened = 'email_opened',
}

export class WebHookDto {
    @IsIn(Object.values(WebHookType))
    @ApiProperty({enum: WebHookType})
    public type: WebHookType;

    @IsUrl({require_tld: false, require_protocol: true, protocols: ['http', 'https']})
    @ApiProperty()
    public endpoint: string;

    @IsUUID()
    @IsOptional()
    @ApiPropertyOptional()
    public domainId?: string | null;

    @IsUUID()
    @IsOptional()
    @ApiPropertyOptional()
    public senderId?: string | null;
}

@Entity()
export class WebHook extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    public id: string;

    @Index("IDX_web_hook_organizationId")
    @Column({type: "varchar", length: 36})
    public organizationId: string;

    @CreateDateColumn()
    public createdAt: Date;

    @UpdateDateColumn()
    public lastUpdate: Date;

    @Column()
    public type: WebHookType;

    @Column()
    public endpoint: string;

    @ManyToOne(() => Domain, {nullable: true, onDelete: "CASCADE"})
    public domain?: Domain | null;

    @ManyToOne(() => Sender, {nullable: true, onDelete: "CASCADE"})
    public sender?: Sender | null;

    @Column({type: "bool", default: true})
    public active: boolean;
}
