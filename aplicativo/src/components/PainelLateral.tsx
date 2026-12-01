import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

interface PropriedadesPainelLateral {
	aberto: boolean;
	aoFechar: () => void;
	/** Rótulo curto acima do título (ex.: "Clientes"). */
	contexto?: string;
	titulo: string;
	descricao?: string;
	children: ReactNode;
	/** Ações fixas no rodapé (ex.: Voltar / Salvar). */
	rodape?: ReactNode;
	largura?: 'padrao' | 'larga';
}

const SELETOR_FOCAVEIS =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const EASING = [0.22, 1, 0.36, 1] as const;

/**
 * Painel lateral (sheet) das telas do painel, no padrão dos frames
 * "Cadastrar cliente" e "Histórico do cliente" do Figma. Fecha com Esc,
 * clique no fundo ou botão; mantém o foco dentro enquanto aberto.
 *
 * Componente próprio (Constituição, Art. 7.3): o projeto ainda não tem o
 * `Sheet` do shadcn instalado e o Art. 7.3.4 veda nova biblioteca de UI.
 */
export function PainelLateral({
	aberto,
	aoFechar,
	contexto,
	titulo,
	descricao,
	children,
	rodape,
	largura = 'padrao',
}: PropriedadesPainelLateral) {
	const idTitulo = useId();
	const idDescricao = useId();
	const painel = useRef<HTMLDivElement>(null);
	const aoFecharRef = useRef(aoFechar);
	aoFecharRef.current = aoFechar;

	useEffect(() => {
		if (!aberto) return;

		const focoAnterior = document.activeElement as HTMLElement | null;
		const overflowAnterior = document.body.style.overflow;
		document.body.style.overflow = 'hidden';

		const quadro = window.setTimeout(() => {
			const primeiro = painel.current?.querySelector<HTMLElement>(
				'[data-foco-inicial], input, select, textarea',
			);
			(primeiro ?? painel.current)?.focus();
		});

		function aoTeclar(evento: KeyboardEvent): void {
			if (evento.key === 'Escape') {
				evento.stopPropagation();
				aoFecharRef.current();
				return;
			}
			if (evento.key !== 'Tab' || !painel.current) return;

			const focaveis = Array.from(
				painel.current.querySelectorAll<HTMLElement>(SELETOR_FOCAVEIS),
			);
			if (focaveis.length === 0) return;
			const primeiro = focaveis[0];
			const ultimo = focaveis[focaveis.length - 1];

			if (evento.shiftKey && document.activeElement === primeiro) {
				evento.preventDefault();
				ultimo.focus();
			} else if (!evento.shiftKey && document.activeElement === ultimo) {
				evento.preventDefault();
				primeiro.focus();
			}
		}

		document.addEventListener('keydown', aoTeclar);
		return () => {
			window.clearTimeout(quadro);
			document.removeEventListener('keydown', aoTeclar);
			document.body.style.overflow = overflowAnterior;
			focoAnterior?.focus();
		};
	}, [aberto]);

	return createPortal(
		<AnimatePresence>
			{aberto && (
				<div className="fixed inset-0 z-50 flex justify-end">
					<motion.div
						className="absolute inset-0 bg-cor-secundaria/30"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2 }}
						onClick={aoFechar}
						aria-hidden="true"
					/>
					<motion.div
						ref={painel}
						role="dialog"
						aria-modal="true"
						aria-labelledby={idTitulo}
						aria-describedby={descricao ? idDescricao : undefined}
						tabIndex={-1}
						className={`relative flex h-full w-full flex-col bg-cor-superficie shadow-2xl focus:outline-none ${
							largura === 'larga' ? 'sm:max-w-[640px]' : 'sm:max-w-[560px]'
						}`}
						initial={{ x: '100%' }}
						animate={{ x: 0 }}
						exit={{ x: '100%' }}
						transition={{ duration: 0.25, ease: EASING }}
					>
						<header className="flex items-start justify-between gap-4 px-5 pb-5 pt-6 sm:px-8 sm:pt-8">
							<div className="min-w-0">
								{contexto && (
									<p className="text-xs font-semibold text-cor-primaria-escura">
										{contexto}
									</p>
								)}
								<h2
									id={idTitulo}
									className="mt-1.5 text-2xl font-bold leading-tight text-cor-fonte-primaria text-balance"
								>
									{titulo}
								</h2>
								{descricao && (
									<p id={idDescricao} className="mt-2 text-[13px] text-cor-fonte-secundaria">
										{descricao}
									</p>
								)}
							</div>
							<button
								type="button"
								onClick={aoFechar}
								aria-label="Fechar"
								className="grid size-10 shrink-0 place-items-center rounded-lg bg-cor-fundo text-cor-fonte-primaria transition-colors hover:bg-cor-superficie-neutra focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
							>
								<X className="size-4" strokeWidth={2} aria-hidden="true" />
							</button>
						</header>

						<div className="flex-1 overflow-y-auto px-5 pb-6 sm:px-8">{children}</div>

						{rodape && (
							<footer className="flex flex-wrap gap-3 border-t border-cor-borda/80 px-5 py-4 sm:px-8 sm:py-5">
								{rodape}
							</footer>
						)}
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
