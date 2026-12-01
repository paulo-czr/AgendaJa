import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CabecalhoPublico } from '../../../components/CabecalhoPublico';
import { notificar } from '../../../lib/notificacoes';
import { usarAutenticacao } from '../../autenticacao/hooks/usarAutenticacao';

interface PropriedadesCabecalhoCliente {
	children?: ReactNode;
}

/** Faixa azul-petróleo das páginas do cliente, compartilhando o mesmo cabeçalho fixo da vitrine. */
export function CabecalhoCliente({ children }: PropriedadesCabecalhoCliente) {
	const { usuario, sair } = usarAutenticacao();
	const navegar = useNavigate();

	function encerrarSessao(): void {
		sair.mutate(undefined, {
			onSuccess: () => {
				notificar.sucesso('Sessão encerrada');
				navegar('/', { replace: true });
			},
			onError: () =>
				notificar.erro('Não foi possível encerrar sua sessão. Tente novamente.'),
		});
	}

	return (
		<CabecalhoPublico
			usuario={usuario}
			saindo={sair.isPending}
			aoSair={encerrarSessao}
			larguraContainer="5xl"
		>
			{children}
		</CabecalhoPublico>
	);
}
