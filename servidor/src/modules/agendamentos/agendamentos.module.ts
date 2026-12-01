import { Module } from '@nestjs/common';
import { AutenticacaoModule } from '../autenticacao/autenticacao.module';
import { ClientesModule } from '../clientes/clientes.module';
import { OrganizacoesModule } from '../organizacoes/organizacoes.module';
import {
	AgendamentosClienteControlador,
	AgendamentosEmpresaControlador,
	AgendamentosPublicosControlador,
} from './agendamentos.controller';
import { AgendamentosServico } from './agendamentos.service';

@Module({
	imports: [AutenticacaoModule, OrganizacoesModule, ClientesModule],
	// A ordem importa: rotas fixas ("disponibilidade", "meus") antes das com parâmetro.
	controllers: [
		AgendamentosPublicosControlador,
		AgendamentosClienteControlador,
		AgendamentosEmpresaControlador,
	],
	providers: [AgendamentosServico],
})
export class AgendamentosModule {}
