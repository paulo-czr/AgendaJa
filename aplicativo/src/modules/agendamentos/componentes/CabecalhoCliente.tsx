import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificar } from '../../../lib/notificacoes';
import { usarAutenticacao } from '../../autenticacao/hooks/usarAutenticacao';
import { NavegacaoPublicaCliente } from '../../home-cliente/componentes/NavegacaoPublicaCliente';

interface PropriedadesCabecalhoCliente {
	children?: ReactNode;
}

/** Faixa azul-petróleo das páginas do cliente, no mesmo padrão da vitrine. */
export function CabecalhoCliente({ children }: PropriedadesCabecalhoCliente) {
	const { usuario, sair } = usarAutenticacao();
	const navegar = useNavigate();

	function encerrarSessao(): void {
		sair.mutate(undefined, {
			onSuccess: () => {
				notificar.sucesso('Sessão encerrada');
				navegar('/', { replace: true });
			},
			onError: () => notificar.erro('Não foi possível encerrar sua sessão. Tente novamente.'),
		});
	}

	return (
		<header className="border-b border-cor-secundaria-borda bg-cor-secundaria text-cor-fonte-invertida">
			<div className="mx-auto max-w-5xl px-5 py-6 sm:px-8">
				<NavegacaoPublicaCliente usuario={usuario} saindo={sair.isPending} aoSair={encerrarSessao} />
				{children && <div className="mt-8 pb-2">{children}</div>}
			</div>
		</header>
	);
}
