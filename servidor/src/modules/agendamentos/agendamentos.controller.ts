import {
	Body,
	Controller,
	Get,
	Param,
	Patch,
	Post,
	Query,
	UseGuards,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';
import { Papeis } from '../../common/decoradores/papeis.decorator';
import { UsuarioAtual } from '../../common/decoradores/usuario-atual.decorator';
import { GuardaAutenticacao } from '../../common/guardas/guarda-autenticacao.guard';
import { GuardaPapeis } from '../../common/guardas/guarda-papeis.guard';
import type { UsuarioAutenticado } from '../../common/tipos/usuario-autenticado.interface';
import { AgendamentosServico } from './agendamentos.service';
import {
	AgendarClienteDto,
	AgendarEmpresaDto,
	AlterarStatusDto,
	ConsultarAgendaDto,
	ConsultarHorariosDto,
	ParametroIdAgendamentoDto,
} from './dtos/agendamentos.dto';
import {
	AgendamentoClienteDto,
	AgendamentoEmpresaDto,
	HorariosLivresDto,
} from './dtos/respostas.dto';

/** Consulta pública de horários livres, usada pela vitrine. */
@Controller('agendamentos')
export class AgendamentosPublicosControlador {
	constructor(private readonly agendamentos: AgendamentosServico) {}

	@Get('disponibilidade')
	@ZodSerializerDto(HorariosLivresDto)
	horariosPublicos(@Query() consulta: ConsultarHorariosDto) {
		return this.agendamentos.horariosPublicos(consulta.idServico, consulta.data);
	}
}

/** Agendamentos do cliente logado. */
@Controller('agendamentos/meus')
@UseGuards(GuardaAutenticacao, GuardaPapeis)
@Papeis('cliente')
export class AgendamentosClienteControlador {
	constructor(private readonly agendamentos: AgendamentosServico) {}

	@Get()
	@ZodSerializerDto(AgendamentoClienteDto)
	listar(@UsuarioAtual() usuario: UsuarioAutenticado) {
		return this.agendamentos.listarDoCliente(usuario.id);
	}

	@Post()
	@ZodSerializerDto(AgendamentoClienteDto)
	agendar(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Body() dados: AgendarClienteDto,
	) {
		return this.agendamentos.agendarPeloCliente(usuario.id, dados);
	}

	@Patch(':id/cancelar')
	@ZodSerializerDto(AgendamentoClienteDto)
	cancelar(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Param() parametros: ParametroIdAgendamentoDto,
	) {
		return this.agendamentos.cancelarPeloCliente(usuario.id, parametros.id);
	}
}

/** Agenda da organização do prestador logado. */
@Controller('agendamentos')
@UseGuards(GuardaAutenticacao, GuardaPapeis)
@Papeis('prestador')
export class AgendamentosEmpresaControlador {
	constructor(private readonly agendamentos: AgendamentosServico) {}

	@Get()
	@ZodSerializerDto(AgendamentoEmpresaDto)
	listar(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Query() consulta: ConsultarAgendaDto,
	) {
		return this.agendamentos.listarDaEmpresa(usuario.id, consulta.data);
	}

	@Get('futuros')
	@ZodSerializerDto(AgendamentoEmpresaDto)
	listarFuturos(@UsuarioAtual() usuario: UsuarioAutenticado) {
		return this.agendamentos.listarFuturosDaEmpresa(usuario.id);
	}

	@Get('horarios-livres')
	@ZodSerializerDto(HorariosLivresDto)
	horariosLivres(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Query() consulta: ConsultarHorariosDto,
	) {
		return this.agendamentos.horariosEmpresa(
			usuario.id,
			consulta.idServico,
			consulta.data,
		);
	}

	@Post()
	@ZodSerializerDto(AgendamentoEmpresaDto)
	agendar(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Body() dados: AgendarEmpresaDto,
	) {
		return this.agendamentos.agendarPelaEmpresa(usuario.id, dados);
	}

	@Patch(':id/status')
	@ZodSerializerDto(AgendamentoEmpresaDto)
	alterarStatus(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Param() parametros: ParametroIdAgendamentoDto,
		@Body() dados: AlterarStatusDto,
	) {
		return this.agendamentos.alterarStatus(usuario.id, parametros.id, dados.status);
	}

	@Patch(':id/concluir')
	@ZodSerializerDto(AgendamentoEmpresaDto)
	concluir(
		@UsuarioAtual() usuario: UsuarioAutenticado,
		@Param() parametros: ParametroIdAgendamentoDto,
	) {
		return this.agendamentos.concluir(usuario.id, parametros.id);
	}
}
