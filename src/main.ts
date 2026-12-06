import './env';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { listEnv } from './env';

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule, {bodyParser: false});

	if (process.env.TRUST_PROXY === 'true') {
		app.set('trust proxy', 1);
	}
	app.disable('x-powered-by');

	app.useBodyParser('json', {limit: '2mb'});

	app.enableCors({
		origin: listEnv('CORS_ORIGINS'),
		allowedHeaders: ['authorization', 'content-type', 'x-organization-id'],
		credentials: false,
	});

	const documentation = new DocumentBuilder()
		.setTitle('EZMailer')
		.setDescription('Templated email for the henrywalters.dev ecosystem. Authenticate with an HAuth access token plus X-Organization-Id, or with an organization API key.')
		.setVersion('2.0')
		.addBearerAuth()
		.build();
	SwaggerModule.setup('documentation', app, SwaggerModule.createDocument(app, documentation));

	app.useGlobalPipes(new ValidationPipe({whitelist: true, transform: true}));

	await app.listen(parseInt(process.env.APP_PORT ?? '4300', 10));
}

bootstrap();
