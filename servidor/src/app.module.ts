import { resolve } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { TerminusModule } from '@nestjs/terminus';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ZodSerializerInterceptor } from 'nestjs-zod';
import { GuardaCsrfGuard } from './common/guardas/guarda-csrf.guard';
import { validarConfiguracao } from './config/configuracao.schema';
import { BancoDadosModule } from './database/banco-dados.module';
import { HealthController } from './health/health.controller';
import { AgendamentosModule } from './modules/agendamentos/agendamentos.module';
import { AutenticacaoModule } from './modules/autenticacao/autenticacao.module';
import { ClientesModule } from './modules/clientes/clientes.module';
import { ConfiguracoesAgendaModule } from './modules/configuracoes-agenda/configuracoes-agenda.module';
import { OrganizacoesModule } from './modules/organizacoes/organizacoes.module';
import { RelatoriosModule } from './modules/relatorios/relatorios.module';
import { ServicosModule } from './modules/servicos/servicos.module';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: [
				resolve(process.cwd(), '../.env'),
				resolve(process.cwd(), '.env'),
			],
			validate: validarConfiguracao,
		}),
		ThrottlerModule.forRoot([
			{
				ttl: 60_000,
				limit: 120,
			},
		]),
		BancoDadosModule,
		AutenticacaoModule,
		OrganizacoesModule,
		ConfiguracoesAgendaModule,
		ServicosModule,
		ClientesModule,
		AgendamentosModule,
		RelatoriosModule,
		TerminusModule,
	],
	controllers: [HealthController],
	providers: [
		{
			provide: APP_GUARD,
			useClass: ThrottlerGuard,
		},
		{
			provide: APP_GUARD,
			useClass: GuardaCsrfGuard,
		},
		{
			provide: APP_INTERCEPTOR,
			useClass: ZodSerializerInterceptor,
		},
	],
})
export class AppModule {}
