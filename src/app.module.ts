import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApiKeysService } from './auth/apiKeys.service';
import { AuthGuard } from './auth/auth.guard';
import { ApiKeyController } from './controllers/apiKey.controller';
import { DomainController } from './controllers/domain.controller';
import { EmailController } from './controllers/email.controller';
import { SenderController } from './controllers/sender.controller';
import { SessionController } from './controllers/session.controller';
import { SmtpAccountController } from './controllers/smtpAccount.controller';
import { TemplateController } from './controllers/template.controller';
import { TrackingController } from './controllers/tracking.controller';
import { WebHookController } from './controllers/webhook.controller';
import { databaseOptions } from './database';
import { EmailService } from './services/email.service';

@Module({
  imports: [
    TypeOrmModule.forRoot(databaseOptions()),
    ScheduleModule.forRoot(),
  ],
  controllers: [
    SessionController,
    SmtpAccountController,
    DomainController,
    SenderController,
    TemplateController,
    EmailController,
    TrackingController,
    WebHookController,
    ApiKeyController,
  ],
  providers: [
    EmailService,
    ApiKeysService,
    {provide: APP_GUARD, useClass: AuthGuard},
  ],
})
export class AppModule {}
