import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString, MaxLength } from "class-validator";
import { BaseEntity, Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

export class TemplateDto {
    @IsString()
    @ApiProperty()
    public body: string;

    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    @ApiProperty()
    public name: string;
}

export class TemplateBodyDto {
    @IsString()
    @ApiProperty()
    public body: string;
}

@Entity()
@Index("IDX_template_organization_name_version", ["organizationId", "name", "version"], {unique: true})
export class Template extends BaseEntity {
    @PrimaryGeneratedColumn("uuid")
    public id: string;

    @Column({type: "varchar", length: 36})
    public organizationId: string;

    @Column()
    public name: string;

    @Column({type: "int", default: 1})
    public version: number;

    @Column({type: "longtext"})
    public body: string;
}
