import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { ZodValidationPipe } from 'nestjs-zod';
import cookieParser = require('cookie-parser');
import { CABECALHO_CSRF_RESPOSTA } from './common/guardas/guarda-csrf.guard';
import { AppModule } from './app.module';

async function iniciarAplicacao(): Promise<void> {
	const aplicacao = await NestFactory.create<NestExpressApplication>(
		AppModule,
		{ bodyParser: false },
	);
	const configuracao = aplicacao.get(ConfigService);

	aplicacao.set('trust proxy', 1);
	aplicacao.useBodyParser('json', { limit: '100kb' });
	aplicacao.useBodyParser('urlencoded', { extended: true, limit: '100kb' });

	aplicacao.use(helmet());
	aplicacao.use(cookieParser());

	const origemPermitida = new URL(
		configuracao.getOrThrow<string>('URL_APLICATIVO'),
	).origin;

	aplicacao.enableCors({
		origin: origemPermitida,
		credentials: true,
		methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
		allowedHeaders: [
			'Content-Type',
			'Accept',
			'Authorization',
			CABECALHO_CSRF_RESPOSTA,
		],
		exposedHeaders: [CABECALHO_CSRF_RESPOSTA],
	});

	aplicacao.useGlobalPipes(new ZodValidationPipe());

	await aplicacao.listen(configuracao.getOrThrow<number>('PORTA_SERVIDOR'));
}

void iniciarAplicacao();
