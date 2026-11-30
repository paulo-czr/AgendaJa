import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../../components/Logo';
import BlurText from '../../../components/reactbits/BlurText';
import GhostCursor from '../../../components/reactbits/GhostCursor';

interface PropriedadesCartaoAutenticacao {
	titulo: string;
	descricao: string;
	children: ReactNode;
}

const SLOTS_PREVIA = [
	{
		horario: '09:00',
		servico: 'Atendimento padrão',
		cliente: 'Lucas Mendes',
		status: 'Confirmado',
		destaque: true,
	},
	{
		horario: '10:30',
		servico: 'Avaliação inicial',
		cliente: 'Mariana Silva',
		status: 'Concluído',
		destaque: false,
	},
	{
		horario: '14:00',
		servico: 'Horário disponível',
		cliente: 'Aberto para reserva',
		status: 'Livre',
		destaque: false,
	},
] as const;

/**
 * Layout das telas de autenticação seguindo o Design System do AgendaJá:
 * painel lateral em cor secundária com GhostCursor interativo, prévia da grade
 * de horários e área de formulário limpa.
 */
export function CartaoAutenticacao({
	titulo,
	descricao,
	children,
}: PropriedadesCartaoAutenticacao) {
	return (
		<main className="grid min-h-screen bg-cor-fundo lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
			<aside className="relative hidden flex-col justify-between overflow-hidden bg-cor-secundaria px-12 py-10 lg:flex">
				<GhostCursor
					color="#173747"
					size={200}
					trailLength={44}
					inertia={0.55}
					turbulence={0.5}
					glow={0.75}
					edgeFade={0.22}
				/>
				<div className="relative z-10 my-auto mx-auto max-w-md py-4 flex flex-col items-center text-center">
					<Link
						to="/"
						aria-label="AgendaJá — página inicial"
						className="relative z-10 mb-8 flex justify-center"
					>
						<Logo variante="claro" tamanho="extra" className="h-20 w-auto" />
					</Link>
					<h2 className="text-3xl font-semibold leading-tight tracking-tight text-cor-fonte-invertida text-balance">
						Sua agenda organizada!
					</h2>
					<p className="mt-3 text-sm leading-relaxed text-cor-fonte-invertida-suave">
						Sua rotina mais organizada a poucos cliques de distância.
					</p>
				</div>
				<nav
					aria-label="Redes sociais dos desenvolvedores"
					className="mt-8 flex items-center justify-center gap-6"
				>
					<a
						href="https://www.linkedin.com/in/SEU_USUARIO_LINKEDIN"
						target="_blank"
						rel="noopener noreferrer"
						aria-label="LinkedIn do desenvolvedor"
						className="text-cor-fonte-invertida-suave transition-colors hover:text-cor-fonte-invertida"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							className="h-6 w-6"
							aria-hidden="true"
						>
							<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-13h4v2" />
							<rect x="2" y="9" width="4" height="12" />
							<circle cx="4" cy="4" r="2" />
						</svg>
					</a>

					<a
						href="https://github.com/paulo-czr/AgendaJa"
						target="_blank"
						rel="noopener noreferrer"
						aria-label="GitHub do desenvolvedor"
						className="text-cor-fonte-invertida-suave transition-colors hover:text-cor-fonte-invertida"
					>
						<svg
							xmlns="http://www.w3.org/2000/svg"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							className="h-6 w-6"
							aria-hidden="true"
						>
							<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
						</svg>
					</a>

				</nav>
			</aside>

			<div className="flex items-center justify-center px-4 py-10 sm:px-8">
				<div className="w-full max-w-[440px]">
					<Link
						to="/"
						aria-label="AgendaJá — página inicial"
						className="mb-8 inline-block lg:hidden"
					>
						<Logo />
					</Link>

					<section className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-7 shadow-sutil sm:p-8">
						<header className="mb-7">
							<h1 className="text-2xl font-semibold tracking-tight text-cor-fonte-primaria">
								{titulo}
							</h1>
							<p className="mt-2 text-[13px] leading-relaxed text-cor-fonte-secundaria">
								{descricao}
							</p>
						</header>
						{children}
					</section>
				</div>
			</div>
		</main>
	);
}
