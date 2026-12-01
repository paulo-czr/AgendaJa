import clienteHttp from '../../../lib/clienteHttp';
import type { StatusAgendamento } from '../../agendamentos/servicos/agendamentosServico';

export interface ClienteResumo {
	id: number;
	nome: string;
	telefone: string;
	email: string | null;
	observacoes: string | null;
	possuiConta: boolean;
	criadoEm: string;
	totalAgendamentos: number;
	ultimoAtendimento: string | null;
	proximoAgendamento: string | null;
}

export interface AgendamentoHistorico {
	id: number;
	dataHoraInicio: string;
	dataHoraFim: string;
	status: StatusAgendamento;
	observacoes: string | null;
	servico: { id: number; nome: string };
}

export interface FichaCliente extends ClienteResumo {
	clienteDesde: string | null;
	concluidos: number;
	cancelados: number;
	historico: AgendamentoHistorico[];
}

export interface DadosCliente {
	nome: string;
	telefone: string;
	email: string | null;
	observacoes: string | null;
}

export const clientesServico = {
	async listar(): Promise<ClienteResumo[]> {
		const resposta = await clienteHttp.get<ClienteResumo[]>('/clientes');
		return resposta.data;
	},

	async buscarFicha(id: number): Promise<FichaCliente> {
		const resposta = await clienteHttp.get<FichaCliente>(`/clientes/${id}`);
		return resposta.data;
	},

	async criar(dados: DadosCliente): Promise<ClienteResumo> {
		const resposta = await clienteHttp.post<ClienteResumo>('/clientes', dados);
		return resposta.data;
	},

	async atualizar(id: number, dados: DadosCliente): Promise<ClienteResumo> {
		const resposta = await clienteHttp.patch<ClienteResumo>(`/clientes/${id}`, dados);
		return resposta.data;
	},

	async excluir(id: number): Promise<void> {
		await clienteHttp.delete(`/clientes/${id}`);
	},
};
