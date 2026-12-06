import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsNotEmpty, IsObject, IsOptional, IsString, IsUUID, MaxLength } from "class-validator";
import { BaseEntity, Column, CreateDateColumn, Entity, Index, ManyToOne, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { Sender } from "./sender.entity";

export enum EmailStatus {
    Pending = 'pending',
    Sent = 'sent',
    Rejected = 'rejected',
}

export enum EmailPriority {
    Low = 'low',
    Normal = 'normal',
    High = 'high',
}

export class EmailRequestDto {
    @IsUUID()
    @ApiProperty()
    public senderId: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    @ApiProperty()
    public subject: string;

    @IsUUID()
    @ApiProperty()
    public templateId: string;

    @IsObject()
    @IsOptional()
    @ApiPropertyOptional()
    public context?: Record<string, unknown>;

    @IsIn(Object.values(EmailPriority))
    @IsOptional()
    @ApiPropertyOptional({enum: EmailPriority})
    public priority?: EmailPriority;

    @IsString()
    @IsNotEmpty()
    @ApiProperty({description: 'Comma separated addresses'})
    public to: string;

    @IsString()
    @IsOptional()
    @ApiPropertyOptional({description: 'Comma separated addresses'})
    public cc?: string;

    @IsString()
    @IsOptional()
    @ApiPropertyOptional({description: 'Comma separated addresses'})
    public bcc?: string;
}

@Entity()
export class EmailRequest extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    public id: string;

    @Index("IDX_email_request_organizationId")
    @Column({type: "varchar", length: 36})
    public organizationId: string;

    @CreateDateColumn()
    public createdAt: Date;

    @UpdateDateColumn()
    public lastUpdate: Date;

    @ManyToOne(() => Sender, {nullable: true, onDelete: "SET NULL"})
    public sender: Sender | null;

    @Column()
    public subject: string;

    @Column({type: "longtext"})
    public body: string;

    @Column({type: "text"})
    public to: string;

    @Column({type: "text", nullable: true})
    public cc: string | null;

    @Column({type: "text", nullable: true})
    public bcc: string | null;

    @Index("IDX_email_request_status")
    @Column({type: "enum", enum: EmailStatus})
    public status: EmailStatus;

    @Column({type: "enum", enum: EmailPriority})
    public priority: EmailPriority;

    @Column({type: "int", default: 0})
    public attempts: number;

    @Column({type: "text", nullable: true})
    public lastError: string | null;

    @Column({type: "datetime", nullable: true})
    public sentAt: Date | null;

    @Column({type: "datetime", nullable: true})
    public firstOpenedAt?: Date | null;

    @Column({type: "datetime", nullable: true})
    public lastOpenedAt?: Date | null;
}
