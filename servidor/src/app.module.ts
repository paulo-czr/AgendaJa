import { resolve } from 'node:path';
import { TerminusModule } from '@nestjs/terminus';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validarConfiguracao } from './config/configuracao.schema';
import { BancoDadosModule } from './database/banco-dados.module';
import { AgendamentosModule } from './modules/agendamentos/agendamentos.module';
import { AutenticacaoModule } from './modules/autenticacao/autenticacao.module';
import { ClientesModule } from './modules/clientes/clientes.module';
import { ConfiguracoesAgendaModule } from './modules/configuracoes-agenda/configuracoes-agenda.module';
import { OrganizacoesModule } from './modules/organizacoes/organizacoes.module';
import { RelatoriosModule } from './modules/relatorios/relatorios.module';
import { ServicosModule } from './modules/servicos/servicos.module';
import { HealthController } from './health/health.controller';

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			envFilePath: [resolve(process.cwd(), '../.env'), resolve(process.cwd(), '.env')],
			validate: validarConfiguracao,
		}),
		BancoDadosModule,
		AutenticacaoModule,
		OrganizacoesModule,
		ConfiguracoesAgendaModule,
		ServicosModule,
		ClientesModule,
		AgendamentosModule,
		RelatoriosModule,
		TerminusModule
	],
	controllers: [HealthController],
})
export class AppModule { }