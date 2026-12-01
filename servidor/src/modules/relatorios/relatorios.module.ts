import { Module } from '@nestjs/common';
import { AutenticacaoModule } from '../autenticacao/autenticacao.module';
import { OrganizacoesModule } from '../organizacoes/organizacoes.module';
import { RelatoriosControlador } from './relatorios.controller';
import { RelatoriosServico } from './relatorios.service';

@Module({
	imports: [AutenticacaoModule, OrganizacoesModule],
	controllers: [RelatoriosControlador],
	providers: [RelatoriosServico],
})
export class RelatoriosModule {}
