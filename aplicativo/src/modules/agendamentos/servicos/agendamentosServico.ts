import clienteHttp from '../../../lib/clienteHttp';

export type StatusAgendamento = 'pendente' | 'confirmado' | 'cancelado' | 'concluido';

export interface AgendamentoEmpresa {
	id: number;
	dataHoraInicio: string;
	dataHoraFim: string;
	status: StatusAgendamento;
	observacoes: string | null;
	cliente: { id: number; nome: string; telefone: string; possuiConta: boolean };
	servico: { id: number; nome: string; precoCentavos: number };
}

export interface AgendamentoCliente {
	id: number;
	dataHoraInicio: string;
	dataHoraFim: string;
	status: StatusAgendamento;
	observacoes: string | null;
	podeCancelar: boolean;
	organizacao: {
		id: number;
		nomeFantasia: string;
		telefone: string | null;
		endereco: string | null;
	};
	servico: { id: number; nome: string; precoCentavos: number; duracaoMinutos: number };
}

export interface HorariosLivres {
	data: string;
	horarios: string[];
}

export interface DadosAgendamentoCliente {
	idServico: number;
	dataHoraInicio: string;
	observacoes: string | null;
}

export interface DadosAgendamentoEmpresa extends DadosAgendamentoCliente {
	idCliente: number;
}

export const agendamentosServico = {
	// Empresa
	async listarDoDia(data: string): Promise<AgendamentoEmpresa[]> {
		const resposta = await clienteHttp.get<AgendamentoEmpresa[]>('/agendamentos', {
			params: { data },
		});
		return resposta.data;
	},

	async listarFuturos(): Promise<AgendamentoEmpresa[]> {
		const resposta = await clienteHttp.get<AgendamentoEmpresa[]>('/agendamentos/futuros');
		return resposta.data;
	},

	async horariosEmpresa(idServico: number, data: string): Promise<HorariosLivres> {
		const resposta = await clienteHttp.get<HorariosLivres>(
			'/agendamentos/horarios-livres',
			{ params: { idServico, data } },
		);
		return resposta.data;
	},

	async agendarPelaEmpresa(dados: DadosAgendamentoEmpresa): Promise<AgendamentoEmpresa> {
		const resposta = await clienteHttp.post<AgendamentoEmpresa>('/agendamentos', dados);
		return resposta.data;
	},

	async alterarStatus(
		id: number,
		status: Exclude<StatusAgendamento, 'pendente'>,
	): Promise<AgendamentoEmpresa> {
		const resposta = await clienteHttp.patch<AgendamentoEmpresa>(
			`/agendamentos/${id}/status`,
			{ status },
		);
		return resposta.data;
	},

	async concluir(id: number): Promise<AgendamentoEmpresa> {
		const resposta = await clienteHttp.patch<AgendamentoEmpresa>(
			`/agendamentos/${id}/concluir`,
		);
		return resposta.data;
	},

	// Cliente
	async horariosPublicos(idServico: number, data: string): Promise<HorariosLivres> {
		const resposta = await clienteHttp.get<HorariosLivres>(
			'/agendamentos/disponibilidade',
			{ params: { idServico, data } },
		);
		return resposta.data;
	},

	async listarMeus(): Promise<AgendamentoCliente[]> {
		const resposta = await clienteHttp.get<AgendamentoCliente[]>('/agendamentos/meus');
		return resposta.data;
	},

	async agendarPeloCliente(dados: DadosAgendamentoCliente): Promise<AgendamentoCliente> {
		const resposta = await clienteHttp.post<AgendamentoCliente>('/agendamentos/meus', dados);
		return resposta.data;
	},

	async cancelarMeu(id: number): Promise<AgendamentoCliente> {
		const resposta = await clienteHttp.patch<AgendamentoCliente>(
			`/agendamentos/meus/${id}/cancelar`,
		);
		return resposta.data;
	},
};
