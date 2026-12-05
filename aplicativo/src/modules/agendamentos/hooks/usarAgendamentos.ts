import {
	keepPreviousData,
	useMutation,
	useQuery,
	useQueryClient,
} from '@tanstack/react-query';
import { CHAVE_CLIENTES } from '../../clientes/hooks/usarClientes';
import {
	agendamentosServico,
	type StatusAgendamento,
} from '../servicos/agendamentosServico';

export const CHAVE_AGENDA_EMPRESA = ['agendamentos-empresa'] as const;
export const CHAVE_MEUS_AGENDAMENTOS = ['meus-agendamentos'] as const;

/** Agenda da empresa em um dia e as mutações de agendar e mudar status. */
export function usarAgendaEmpresa(data: string, habilitado = true) {
	const clienteConsultas = useQueryClient();
	const consulta = useQuery({
		queryKey: [...CHAVE_AGENDA_EMPRESA, data],
		queryFn: () => agendamentosServico.listarDoDia(data),
		enabled: habilitado,
		placeholderData: keepPreviousData,
	});

	function invalidar(): void {
		void clienteConsultas.invalidateQueries({ queryKey: CHAVE_AGENDA_EMPRESA });
		void clienteConsultas.invalidateQueries({ queryKey: ['horarios'] });
		void clienteConsultas.invalidateQueries({ queryKey: CHAVE_CLIENTES });
		void clienteConsultas.invalidateQueries({ queryKey: ['cliente'] });
		void clienteConsultas.invalidateQueries({ queryKey: ['resumo-empresa'] });
	}

	const alterarStatus = useMutation({
		mutationFn: ({
			id,
			status,
		}: {
			id: number;
			status: Exclude<StatusAgendamento, 'pendente'>;
		}) => agendamentosServico.alterarStatus(id, status),
		onSuccess: invalidar,
	});
	const concluir = useMutation({
		mutationFn: (id: number) => agendamentosServico.concluir(id),
		onSuccess: invalidar,
	});
	const agendar = useMutation({
		mutationFn: agendamentosServico.agendarPelaEmpresa,
		onSuccess: invalidar,
	});

	return {
		agendamentos: consulta.data ?? [],
		carregando: consulta.isPending && habilitado,
		atualizando: consulta.isFetching,
		erro: consulta.error,
		recarregar: consulta.refetch,
		alterarStatus,
		concluir,
		agendar,
	};
}

/**
 * Horários livres de um serviço em uma data. `publico` usa as regras do
 * cliente (2 horas de antecedência); senão, as da empresa.
 */
/** Agendamentos ativos da empresa nos próximos 7 dias (a partir de amanhã). */
export function usarAgendamentosFuturos(habilitado = true) {
	const consulta = useQuery({
		queryKey: [...CHAVE_AGENDA_EMPRESA, 'futuros'],
		queryFn: agendamentosServico.listarFuturos,
		enabled: habilitado,
		staleTime: 30_000,
	});

	return {
		agendamentos: consulta.data ?? [],
		carregando: consulta.isPending && habilitado,
		atualizando: consulta.isFetching,
		erro: consulta.error,
		recarregar: consulta.refetch,
	};
}

export function usarHorariosLivres(
	idServico: number | null,
	data: string,
	publico: boolean,
) {
	return useQuery({
		queryKey: ['horarios', publico ? 'publico' : 'empresa', idServico, data],
		queryFn: () =>
			publico
				? agendamentosServico.horariosPublicos(idServico ?? 0, data)
				: agendamentosServico.horariosEmpresa(idServico ?? 0, data),
		enabled: idServico !== null && Boolean(data),
		staleTime: 15_000,
	});
}

export function usarMeusAgendamentos() {
	const clienteConsultas = useQueryClient();
	const consulta = useQuery({
		queryKey: CHAVE_MEUS_AGENDAMENTOS,
		queryFn: agendamentosServico.listarMeus,
	});

	const agendar = useMutation({
		mutationFn: agendamentosServico.agendarPeloCliente,
		onSuccess: () => {
			void clienteConsultas.invalidateQueries({ queryKey: CHAVE_MEUS_AGENDAMENTOS });
			void clienteConsultas.invalidateQueries({ queryKey: ['horarios'] });
		},
	});
	const cancelar = useMutation({
		mutationFn: agendamentosServico.cancelarMeu,
		onSuccess: () => {
			void clienteConsultas.invalidateQueries({ queryKey: CHAVE_MEUS_AGENDAMENTOS });
			void clienteConsultas.invalidateQueries({ queryKey: ['horarios'] });
		},
	});

	return {
		agendamentos: consulta.data ?? [],
		carregando: consulta.isPending,
		erro: consulta.error,
		recarregar: consulta.refetch,
		agendar,
		cancelar,
	};
}
