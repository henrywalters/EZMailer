import { Body, ConflictException, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiProperty, ApiPropertyOptional, ApiTags } from "@nestjs/swagger";
import { IsObject, IsOptional, IsString } from "class-validator";
import { OrgId, Requires } from "../auth/context";
import { Privilege } from "../auth/privileges";
import { Template, TemplateBodyDto, TemplateDto } from "../entities/template.entity";
import { findOwned } from "../lib/owned";
import { EmailService } from "../services/email.service";

class PreviewDto {
    @IsString()
    @ApiProperty()
    public body: string;

    @IsObject()
    @IsOptional()
    @ApiPropertyOptional()
    public context?: Record<string, unknown>;
}

@ApiTags('templates')
@ApiBearerAuth()
@Controller("templates")
export class TemplateController {

    constructor(private readonly emails: EmailService) {}

    @Get()
    @Requires(Privilege.View)
    public async getTemplates(@OrgId() organizationId: string) {
        return await Template.find({where: {organizationId}, order: {name: 'ASC', version: 'DESC'}});
    }

    @Post("preview")
    @Requires(Privilege.View)
    public preview(@Body() req: PreviewDto) {
        return {html: this.emails.render(req.body, req.context ?? {})};
    }

    @Get(":id")
    @Requires(Privilege.View)
    public async getTemplate(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        return await findOwned(Template, organizationId, id);
    }

    @Post()
    @Requires(Privilege.Manage)
    public async createTemplate(@OrgId() organizationId: string, @Body() req: TemplateDto) {
        if (await Template.findOneBy({organizationId, name: req.name})) {
            throw new ConflictException("Template with this name already exists. Please duplicate to create a new version");
        }
        this.emails.assertValidTemplate(req.body);
        return await Template.create({organizationId, name: req.name, body: req.body, version: 1}).save();
    }

    @Post(":id/duplicate")
    @Requires(Privilege.Manage)
    public async duplicateTemplate(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        const template = await findOwned(Template, organizationId, id);
        const latest = await Template.findOne({where: {organizationId, name: template.name}, order: {version: 'DESC'}});
        return await Template.create({
            organizationId,
            name: template.name,
            body: template.body,
            version: (latest?.version ?? template.version) + 1,
        }).save();
    }

    @Put(":id")
    @Requires(Privilege.Manage)
    public async updateTemplate(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string, @Body() req: TemplateBodyDto) {
        const template = await findOwned(Template, organizationId, id);
        this.emails.assertValidTemplate(req.body);
        template.body = req.body;
        return await template.save();
    }

    @Delete(":id")
    @Requires(Privilege.Manage)
    public async removeTemplate(@OrgId() organizationId: string, @Param("id", ParseUUIDPipe) id: string) {
        await (await findOwned(Template, organizationId, id)).remove();
    }
}
