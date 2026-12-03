import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus, Tag } from 'lucide-react';
import { Botao } from '../../../components/Botao';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { CampoConfiguracao } from '../../organizacoes/componentes/CartaoConfiguracao';
import { usarCategorias } from '../hooks/usarCategorias';
import type { CategoriaServico } from '../servicos/categorias.service';

interface PropriedadesModalCriarCategoria {
	aberto: boolean;
	aoFechar: () => void;
	aoCriar: (categoria: CategoriaServico) => void;
}

const SELETOR_FOCAVEL =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal focado para criação rápida de categoria durante o cadastro/edição
 * de um serviço. Mantém focus trap estrito, fecha apenas a si mesmo no Esc
 * (`stopImmediatePropagation`) e devolve o foco ao gatilho ao fechar.
 */
export function ModalCriarCategoria({
	aberto,
	aoFechar,
	aoCriar,
}: PropriedadesModalCriarCategoria) {
	const prefersReducedMotion = useReducedMotion();
	const { criar } = usarCategorias(false);
	const [nome, definirNome] = useState('');
	const [erro, definirErro] = useState<string | undefined>();

	const dialogRef = useRef<HTMLDivElement>(null);
	const aoFecharRef = useRef(aoFechar);
	aoFecharRef.current = aoFechar;

	const idTitulo = useId();
	const idDescricao = useId();
	const idInput = useId();
	const salvando = criar.isPending;

	useEffect(() => {
		if (!aberto) return;
		definirNome('');
		definirErro(undefined);
	}, [aberto]);

	useEffect(() => {
		if (!aberto) return;

		const focoAnterior = document.activeElement as HTMLElement | null;
		const quadro = window.setTimeout(() => {
			document.getElementById(idInput)?.focus();
		}, 40);

		function aoTeclar(evento: KeyboardEvent): void {
			if (evento.key === 'Escape') {
				evento.stopImmediatePropagation();
				if (!salvando) {
					aoFecharRef.current();
				}
				return;
			}

			if (evento.key !== 'Tab' || !dialogRef.current) return;

			const focaveis = Array.from(
				dialogRef.current.querySelectorAll<HTMLElement>(SELETOR_FOCAVEL),
			).filter((el) => el.offsetParent !== null);

			if (focaveis.length === 0) {
				evento.preventDefault();
				return;
			}

			const primeiro = focaveis[0];
			const ultimo = focaveis[focaveis.length - 1];
			const ativo = document.activeElement;

			if (evento.shiftKey) {
				if (ativo === primeiro || !dialogRef.current.contains(ativo)) {
					evento.preventDefault();
					ultimo.focus();
				}
			} else if (ativo === ultimo || !dialogRef.current.contains(ativo)) {
				evento.preventDefault();
				primeiro.focus();
			}
		}

		document.addEventListener('keydown', aoTeclar, true);
		return () => {
			window.clearTimeout(quadro);
			document.removeEventListener('keydown', aoTeclar, true);
			focoAnterior?.focus();
		};
	}, [aberto, salvando]);

	async function salvar(evento: FormEvent<HTMLFormElement>): Promise<void> {
		evento.preventDefault();
		evento.stopPropagation();
		if (salvando) return;

		const valor = nome.trim();
		if (valor.length < 2) {
			definirErro('O nome da categoria deve ter pelo menos 2 caracteres.');
			document.getElementById(idInput)?.focus();
			return;
		}

		definirErro(undefined);
		try {
			const criada = await criar.mutateAsync(valor);
			notificar.sucesso('Categoria adicionada');
			aoCriar(criada);
			aoFechar();
		} catch (falha) {
			const mensagem = obterMensagemErro(falha);
			definirErro(mensagem);
			notificar.erro(mensagem);
		}
	}

	return createPortal(
		<AnimatePresence>
			{aberto && (
				<div className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center">
					<motion.div
						aria-hidden="true"
						initial={prefersReducedMotion ? false : { opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={prefersReducedMotion ? undefined : { opacity: 0 }}
						transition={{ duration: 0.2 }}
						onClick={salvando ? undefined : aoFechar}
						className="absolute inset-0 bg-cor-secundaria/45 backdrop-blur-[2px]"
					/>

					<motion.div
						ref={dialogRef}
						role="dialog"
						aria-modal="true"
						aria-labelledby={idTitulo}
						aria-describedby={idDescricao}
						initial={
							prefersReducedMotion
								? false
								: { opacity: 0, y: 12, scale: 0.98 }
						}
						animate={{ opacity: 1, y: 0, scale: 1 }}
						exit={
							prefersReducedMotion
								? undefined
								: { opacity: 0, y: 8, scale: 0.98 }
						}
						transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
						className="relative w-full max-w-md rounded-2xl border border-cor-borda/80 bg-cor-superficie p-5 shadow-2xl sm:p-6"
					>
						<div className="flex items-center gap-3">
							<span className="grid size-10 shrink-0 place-items-center rounded-xl bg-cor-primaria-suave text-cor-primaria-escura">
								<Tag className="size-5" strokeWidth={1.75} aria-hidden="true" />
							</span>
							<div className="min-w-0">
								<h2
									id={idTitulo}
									className="text-base font-semibold leading-snug text-cor-fonte-primaria sm:text-lg"
								>
									Nova categoria
								</h2>
								<p
									id={idDescricao}
									className="text-xs text-cor-fonte-secundaria"
								>
									Agrupe serviços na vitrine pública da sua empresa.
								</p>
							</div>
						</div>

						<form
							onSubmit={(evento) => void salvar(evento)}
							noValidate
							className="mt-5 space-y-5"
						>
							<CampoConfiguracao
								id={idInput}
								rotulo="Nome da categoria"
								value={nome}
								onChange={(evento) => {
									definirNome(evento.target.value);
									if (erro) definirErro(undefined);
								}}
								placeholder="Ex.: Corte, Manutenção, Estética"
								maxLength={60}
								erro={erro}
								required
							/>

							<div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
								<Botao
									variante="outline"
									onClick={aoFechar}
									disabled={salvando}
									className="h-10 w-full sm:w-auto"
								>
									Cancelar
								</Botao>
								<Botao
									type="submit"
									variante="primario"
									iconeEsquerda={Plus}
									carregando={salvando}
									className="h-10 w-full sm:w-auto"
								>
									{salvando ? 'Criando...' : 'Criar categoria'}
								</Botao>
							</div>
						</form>
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
