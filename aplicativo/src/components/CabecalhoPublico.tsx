import { useEffect, useState, type ReactNode } from 'react';
import type { UsuarioPublico } from '../modules/autenticacao/servicos/autenticacaoServico';
import { NavegacaoPublicaCliente } from '../modules/home-cliente/componentes/NavegacaoPublicaCliente';

interface PropriedadesCabecalhoPublico {
	usuario: UsuarioPublico | null;
	saindo: boolean;
	aoSair: () => void;
	hrefAgendamentos?: string;
	larguraContainer?: '5xl' | '6xl';
	idConteudoPrincipal?: string;
	children?: ReactNode;
}

const CLASSES_LARGURA = {
	'5xl': 'max-w-5xl px-4 sm:px-8',
	'6xl': 'max-w-6xl px-4 sm:px-6 lg:px-8',
} as const;

/**
 * Cabeçalho compartilhado das telas públicas e do cliente:
 * mantém logo e ações fixos no topo ao rolar enquanto o bloco interno recolhe naturalmente.
 */
export function CabecalhoPublico({
	usuario,
	saindo,
	aoSair,
	hrefAgendamentos,
	larguraContainer = '6xl',
	idConteudoPrincipal = 'conteudo-principal',
	children,
}: PropriedadesCabecalhoPublico) {
	const [estaRolado, definirEstaRolado] = useState(false);

	useEffect(() => {
		function atualizarRolagem(): void {
			const rolado = window.scrollY > 16;
			definirEstaRolado((anterior) => (anterior === rolado ? anterior : rolado));
		}

		atualizarRolagem();
		window.addEventListener('scroll', atualizarRolagem, { passive: true });
		return () => window.removeEventListener('scroll', atualizarRolagem);
	}, []);

	const classeContainer = CLASSES_LARGURA[larguraContainer];

	return (
		<>
			<a
				href={`#${idConteudoPrincipal}`}
				className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cor-primaria focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-cor-secundaria"
			>
				Pular para o conteúdo principal
			</a>

			<div
				className={`sticky top-0 z-30 border-b text-cor-fonte-invertida transition-[background-color,border-color,box-shadow,backdrop-filter] duration-200 ${
					estaRolado
						? 'border-cor-secundaria-borda/90 bg-cor-secundaria/90 shadow-flutuante backdrop-blur-md'
						: 'border-transparent bg-cor-secundaria'
				}`}
			>
				<div className={`mx-auto py-3 sm:py-4 ${classeContainer}`}>
					<NavegacaoPublicaCliente
						usuario={usuario}
						saindo={saindo}
						aoSair={aoSair}
						hrefAgendamentos={hrefAgendamentos}
					/>
				</div>
			</div>

			{children && (
				<header className="border-b border-cor-secundaria-borda bg-cor-secundaria text-cor-fonte-invertida">
					<div className={`mx-auto pb-6 pt-3 sm:pb-8 sm:pt-6 ${classeContainer}`}>
						{children}
					</div>
				</header>
			)}
		</>
	);
}
