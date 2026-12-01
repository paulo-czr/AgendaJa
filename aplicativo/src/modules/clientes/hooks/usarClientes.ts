import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { clientesServico, type DadosCliente } from '../servicos/clientesServico';

export const CHAVE_CLIENTES = ['clientes'] as const;
export const chaveFichaCliente = (id: number) => ['cliente', id] as const;

/** Lista de clientes da empresa e mutações de cadastro, edição e exclusão. */
export function usarClientes(habilitado = true) {
	const clienteConsultas = useQueryClient();
	const consulta = useQuery({
		queryKey: CHAVE_CLIENTES,
		queryFn: clientesServico.listar,
		enabled: habilitado,
	});

	function invalidar(id?: number): void {
		void clienteConsultas.invalidateQueries({ queryKey: CHAVE_CLIENTES });
		if (id) {
			void clienteConsultas.invalidateQueries({ queryKey: chaveFichaCliente(id) });
		}
	}

	const criar = useMutation({
		mutationFn: clientesServico.criar,
		onSuccess: () => invalidar(),
	});
	const atualizar = useMutation({
		mutationFn: ({ id, dados }: { id: number; dados: DadosCliente }) =>
			clientesServico.atualizar(id, dados),
		onSuccess: (cliente) => invalidar(cliente.id),
	});
	const excluir = useMutation({
		mutationFn: clientesServico.excluir,
		onSuccess: (_resultado, id) => {
			clienteConsultas.removeQueries({ queryKey: chaveFichaCliente(id) });
			invalidar();
		},
	});

	return {
		clientes: consulta.data ?? [],
		carregando: consulta.isPending && habilitado,
		erro: consulta.error,
		recarregar: consulta.refetch,
		criar,
		atualizar,
		excluir,
	};
}

export function usarFichaCliente(id: number | null) {
	return useQuery({
		queryKey: chaveFichaCliente(id ?? 0),
		queryFn: () => clientesServico.buscarFicha(id ?? 0),
		enabled: id !== null,
	});
}
