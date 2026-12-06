import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsIn, IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { BaseEntity, Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

export enum SmtpSecurity {
    Tls = 'tls',
    StartTls = 'starttls',
    None = 'none',
}

export class SmtpAccountDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    @ApiProperty()
    public name: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    @ApiProperty()
    public host: string;

    @IsInt()
    @Min(1)
    @Max(65535)
    @ApiProperty()
    public port: number;

    @IsIn(Object.values(SmtpSecurity))
    @ApiProperty({enum: SmtpSecurity})
    public security: SmtpSecurity;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    @ApiPropertyOptional()
    public username?: string;

    @IsString()
    @IsOptional()
    @MaxLength(1024)
    @ApiPropertyOptional({description: 'Write-only. Omit to keep the stored password; send an empty string to clear it.'})
    public password?: string;
}

@Entity()
export class SmtpAccount extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    public id: string;

    @Index("IDX_smtp_account_organizationId")
    @Column({type: "varchar", length: 36})
    public organizationId: string;

    @CreateDateColumn()
    public createdAt: Date;

    @UpdateDateColumn()
    public updatedAt: Date;

    @Column()
    public name: string;

    @Column()
    public host: string;

    @Column({type: "int"})
    public port: number;

    @Column({type: "enum", enum: SmtpSecurity, default: SmtpSecurity.Tls})
    public security: SmtpSecurity;

    @Column({type: "varchar", nullable: true})
    public username: string | null;

    @Column({type: "text", nullable: true, select: false})
    public encryptedPassword?: string | null;

    @Column({type: "boolean", default: false})
    public hasPassword: boolean;
}
