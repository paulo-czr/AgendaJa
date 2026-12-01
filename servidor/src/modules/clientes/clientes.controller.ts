import {
	Body,
	Controller,
	Delete,
	Get,
	Param,
	Patch,
	Post,
	UseGuards,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';
import { Papeis } from '../../common/decoradores/papeis.decorator';
import { UsuarioAtual } from '../../common/decoradores/usuario-atual.decorator';
import { GuardaAutenticacao } from '../../common/guardas/guarda-autenticacao.guard';
import { GuardaPapeis } from '../../common/guardas/guarda-papeis.guard';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.interface';
import { RespostaMensagemDto } from '../autenticacao/dtos/respostas.dto';
import { ClientesServico } from './clientes.service';
import {
	ClienteResumoDto,
	FichaClienteDto,
	ListaClientesDto,
} from './dtos/respostas.dto';
import {
	AtualizarClienteDto,
	ParametroIdClienteDto,
	SalvarClienteDto,
} from './dtos/salvar-cliente.dto';

/** Fichas de clientes da organização do prestador logado. */
@Controller('clientes')
@UseGuards(GuardaAutenticacao, GuardaPapeis)
@Papeis('prestador')
export class ClientesControlador {
	constructor(private readonly clientes: ClientesServico) {}

	@Get()
	@ZodSerializerDto(ListaClientesDto)
	listar(@UsuarioAtual() usuario: UsuarioAutenticado) {
		return this.clientes.listar(usuario.id);
	}

	@Get(':id')
	@ZodSerializerDto(FichaClienteDto)
	buscarFicha(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Param() parametros: ParametroIdClienteDto,
	) {
		return this.clientes.buscarFicha(usuario.id, parametros.id);
	}

	@Post()
	@ZodSerializerDto(ClienteResumoDto)
	criar(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Body() dados: SalvarClienteDto,
	) {
		return this.clientes.criar(usuario.id, dados);
	}

	@Patch(':id')
	@ZodSerializerDto(ClienteResumoDto)
	atualizar(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Param() parametros: ParametroIdClienteDto,
		@Body() dados: AtualizarClienteDto,
	) {
		return this.clientes.atualizar(usuario.id, parametros.id, dados);
	}

	@Delete(':id')
	@ZodSerializerDto(RespostaMensagemDto)
	excluir(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Param() parametros: ParametroIdClienteDto,
	) {
		return this.clientes.excluir(usuario.id, parametros.id);
	}
}
