import { Controller, Get, Param, Res } from "@nestjs/common";
import { ApiExcludeController } from "@nestjs/swagger";
import { Response } from "express";
import { Public } from "../auth/context";
import { EmailRequest } from "../entities/emailRequest.entity";
import { WebHookType } from "../entities/webhook.entity";
import { EmailService } from "../services/email.service";

const PIXEL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=', 'base64');
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Public()
@ApiExcludeController()
@Controller("tracking")
export class TrackingController {

    constructor(private readonly emails: EmailService) {}

    @Get(":id")
    public async getTrackingImage(@Param("id") id: string, @Res() response: Response) {
        response.set({'content-type': 'image/png', 'cache-control': 'no-store'}).send(PIXEL);

        if (!UUID_PATTERN.test(id)) {
            return;
        }

        const email = await EmailRequest.findOne({where: {id}, relations: {sender: {domain: true}}});
        if (!email) {
            return;
        }

        const timestamp = new Date();
        await EmailRequest.update({id}, {firstOpenedAt: email.firstOpenedAt ?? timestamp, lastOpenedAt: timestamp});
        await this.emails.processWebHooks(WebHookType.EmailOpened, email);
    }
}
