import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CurrentPrincipal, Principal } from "../auth/context";

@ApiTags('session')
@ApiBearerAuth()
@Controller('session')
export class SessionController {
    @Get()
    public getSession(@CurrentPrincipal() principal: Principal) {
        return principal;
    }
}
