import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';
import { Papeis } from '../../common/decoradores/papeis.decorator';
import { UsuarioAtual } from '../../common/decoradores/usuario-atual.decorator';
import { GuardaAutenticacao } from '../../common/guardas/guarda-autenticacao.guard';
import { GuardaPapeis } from '../../common/guardas/guarda-papeis.guard';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.interface';
import {
	CriarRelatorioDto,
	RelatorioRespostaDto,
} from './dtos/criar-relatorio.dto';
import { RelatoriosServico } from './relatorios.service';

/** Relatórios técnicos internos de pós-atendimento (acesso exclusivo ao prestador). */
@Controller('relatorios')
@UseGuards(GuardaAutenticacao, GuardaPapeis)
@Papeis('prestador')
export class RelatoriosControlador {
	constructor(private readonly relatorios: RelatoriosServico) {}

	@Post()
	@ZodSerializerDto(RelatorioRespostaDto)
	criar(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Body() dados: CriarRelatorioDto,
	) {
		return this.relatorios.criar(usuario.id, dados);
	}
}
