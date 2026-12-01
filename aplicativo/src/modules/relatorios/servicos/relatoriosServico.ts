import clienteHttp from '../../../lib/clienteHttp';

export interface DadosCriarRelatorio {
	idAgendamento: number;
	nomePrestador?: string;
	observacao?: string | null;
	descricaoRelatorio: string;
}

export interface RelatorioCriado {
	id: number;
	idAgendamento: number | null;
	idServico: number;
	nomePrestador: string;
	observacao: string | null;
	descricaoRelatorio: string;
	criadoEm: string;
}

export const relatoriosServico = {
	async criar(dados: DadosCriarRelatorio): Promise<RelatorioCriado> {
		const resposta = await clienteHttp.post<RelatorioCriado>(
			'/relatorios',
			dados,
		);
		return resposta.data;
	},
};
