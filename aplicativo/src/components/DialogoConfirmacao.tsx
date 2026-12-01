import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Botao, type VarianteBotao } from './Botao';

interface PropriedadesDialogoConfirmacao {
	aberto: boolean;
	titulo: string;
	children: ReactNode;
	textoConfirmar: string;
	textoCancelar?: string;
	variante?: Extract<VarianteBotao, 'perigo' | 'primario'>;
	carregando?: boolean;
	aoConfirmar: () => void;
	aoCancelar: () => void;
}

/**
 * Diálogo de confirmação para ações irreversíveis ou destrutivas
 * (ex.: excluir cliente, cancelar agendamento). O foco começa em "Voltar",
 * a opção segura; Esc e clique no fundo cancelam.
 */
export function DialogoConfirmacao({
	aberto,
	titulo,
	children,
	textoConfirmar,
	textoCancelar = 'Voltar',
	variante = 'perigo',
	carregando = false,
	aoConfirmar,
	aoCancelar,
}: PropriedadesDialogoConfirmacao) {
	const idTitulo = useId();
	const idTexto = useId();
	const botaoCancelar = useRef<HTMLButtonElement>(null);
	const aoCancelarRef = useRef(aoCancelar);
	aoCancelarRef.current = aoCancelar;

	useEffect(() => {
		if (!aberto) return;
		const focoAnterior = document.activeElement as HTMLElement | null;
		const quadro = window.setTimeout(() => botaoCancelar.current?.focus());

		function aoTeclar(evento: KeyboardEvent): void {
			if (evento.key === 'Escape') {
				// Impede que um painel lateral aberto por baixo também feche.
				evento.stopImmediatePropagation();
				aoCancelarRef.current();
			}
		}

		document.addEventListener('keydown', aoTeclar, true);
		return () => {
			window.clearTimeout(quadro);
			document.removeEventListener('keydown', aoTeclar, true);
			focoAnterior?.focus();
		};
	}, [aberto]);

	return createPortal(
		<AnimatePresence>
			{aberto && (
				<div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
					<motion.div
						className="absolute inset-0 bg-cor-secundaria/40"
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={{ opacity: 0 }}
						transition={{ duration: 0.2 }}
						onClick={carregando ? undefined : aoCancelar}
						aria-hidden="true"
					/>
					<motion.div
						role="alertdialog"
						aria-modal="true"
						aria-labelledby={idTitulo}
						aria-describedby={idTexto}
						className="relative w-full max-w-md rounded-2xl bg-cor-superficie p-6 shadow-2xl"
						initial={{ opacity: 0, y: 12, scale: 0.98 }}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={{ opacity: 0, y: 8, scale: 0.98 }}
						transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
					>
						<h2 id={idTitulo} className="text-lg font-semibold text-cor-fonte-primaria">
							{titulo}
						</h2>
						<div id={idTexto} className="mt-2 text-[13px] leading-relaxed text-cor-fonte-secundaria">
							{children}
						</div>
						<div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
							<Botao
								ref={botaoCancelar}
								variante="outline"
								onClick={aoCancelar}
								disabled={carregando}
							>
								{textoCancelar}
							</Botao>
							<Botao variante={variante} onClick={aoConfirmar} carregando={carregando}>
								{textoConfirmar}
							</Botao>
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
