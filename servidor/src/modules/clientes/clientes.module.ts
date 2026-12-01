import { Module } from '@nestjs/common';
import { AutenticacaoModule } from '../autenticacao/autenticacao.module';
import { OrganizacoesModule } from '../organizacoes/organizacoes.module';
import { ClientesControlador } from './clientes.controller';
import { ClientesServico } from './clientes.service';

@Module({
	imports: [AutenticacaoModule, OrganizacoesModule],
	controllers: [ClientesControlador],
	providers: [ClientesServico],
	exports: [ClientesServico],
})
export class ClientesModule {}
