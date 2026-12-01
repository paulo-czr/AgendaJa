import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { FileText, Save } from 'lucide-react';
import { Botao } from '../../../components/Botao';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { usarAutenticacao } from '../../autenticacao/hooks/usarAutenticacao';
import { CampoConfiguracao } from '../../organizacoes/componentes/CartaoConfiguracao';
import { relatoriosServico } from '../../relatorios/servicos/relatoriosServico';
import type { AgendamentoEmpresa } from '../servicos/agendamentosServico';

interface PropriedadesModalRelatorio {
	agendamento: AgendamentoEmpresa | null;
	aoFechar: () => void;
}

/**
 * Modal condicional pós-conclusão (spec 005.1, RF03):
 * convida o prestador a registrar o relatório técnico do atendimento ou permite
 * preenchê-lo imediatamente.
 */
export function ModalConfirmarRelatorioPosConclusao({
	agendamento,
	aoFechar,
}: PropriedadesModalRelatorio) {
	const { usuario } = usarAutenticacao();
	const prefersReducedMotion = useReducedMotion();
	const [preenchendo, definirPreenchendo] = useState(false);
	const [nomePrestador, definirNomePrestador] = useState('');
	const [descricaoRelatorio, definirDescricaoRelatorio] = useState('');
	const [observacao, definirObservacao] = useState('');
	const [erroDescricao, definirErroDescricao] = useState<string | undefined>();
	const [salvando, definirSalvando] = useState(false);

	const botaoInicialRef = useRef<HTMLButtonElement>(null);
	const idTitulo = useId();
	const idDescricao = useId();
	const aberto = agendamento !== null;

	useEffect(() => {
		if (!agendamento) return;
		definirPreenchendo(false);
		definirNomePrestador(usuario?.nome ?? '');
		definirDescricaoRelatorio('');
		definirObservacao('');
		definirErroDescricao(undefined);
	}, [agendamento, usuario?.nome]);

	useEffect(() => {
		if (!aberto) return;
		const overflowAnterior = document.body.style.overflow;
		document.body.style.overflow = 'hidden';

		const quadro = window.setTimeout(() => {
			if (preenchendo) {
				document.getElementById('relatorio-descricao')?.focus();
			} else {
				botaoInicialRef.current?.focus();
			}
		}, 40);

		function aoTeclar(evento: KeyboardEvent): void {
			if (evento.key === 'Escape' && !salvando) {
				aoFechar();
			}
		}

		document.addEventListener('keydown', aoTeclar);
		return () => {
			window.clearTimeout(quadro);
			document.removeEventListener('keydown', aoTeclar);
			document.body.style.overflow = overflowAnterior;
		};
	}, [aberto, preenchendo, salvando, aoFechar]);

	async function salvarRelatorio(evento: FormEvent<HTMLFormElement>): Promise<void> {
		evento.preventDefault();
		if (!agendamento || salvando) return;

		const descricao = descricaoRelatorio.trim();
		if (descricao.length < 3) {
			definirErroDescricao('Descreva o atendimento realizado (mínimo 3 caracteres).');
			return;
		}

		definirSalvando(true);
		try {
			await relatoriosServico.criar({
				idAgendamento: agendamento.id,
				nomePrestador: nomePrestador.trim() || undefined,
				descricaoRelatorio: descricao,
				observacao: observacao.trim() || null,
			});
			notificar.sucesso('Relatório técnico registrado');
			aoFechar();
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
		} finally {
			definirSalvando(false);
		}
	}

	return createPortal(
		<AnimatePresence>
			{aberto && agendamento && (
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
								<FileText className="size-5" strokeWidth={1.75} aria-hidden="true" />
							</span>
							<div className="min-w-0">
								<h2
									id={idTitulo}
									className="text-base font-semibold leading-snug text-cor-fonte-primaria sm:text-lg"
								>
									{preenchendo
										? 'Registrar relatório técnico'
										: 'Deseja preencher o relatório agora?'}
								</h2>
								<p className="truncate text-xs text-cor-fonte-secundaria">
									{agendamento.cliente.nome} · {agendamento.servico.nome}
								</p>
							</div>
						</div>

						{!preenchendo ? (
							<>
								<p
									id={idDescricao}
									className="mt-3 text-[13px] leading-relaxed text-cor-fonte-secundaria"
								>
									O atendimento foi concluído e a vaga já está liberada na agenda.
									Você pode registrar observações técnicas internas sobre o serviço
									realizado.
								</p>

								<div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
									<Botao
										variante="outline"
										onClick={aoFechar}
										className="h-10 w-full sm:w-auto"
									>
										Agora não
									</Botao>
									<Botao
										ref={botaoInicialRef}
										variante="primario"
										onClick={() => definirPreenchendo(true)}
										className="h-10 w-full sm:w-auto"
									>
										Preencher relatório
									</Botao>
								</div>
							</>
						) : (
							<form
								id={idDescricao}
								onSubmit={(evento) => void salvarRelatorio(evento)}
								noValidate
								className="mt-4 space-y-4"
							>
								<CampoConfiguracao
									compacto
									id="relatorio-prestador"
									rotulo="Profissional responsável"
									value={nomePrestador}
									onChange={(evento) => definirNomePrestador(evento.target.value)}
									maxLength={255}
								/>

								<div>
									<label
										htmlFor="relatorio-descricao"
										className="block text-xs font-medium text-cor-fonte-primaria"
									>
										Descrição do atendimento
									</label>
									<textarea
										id="relatorio-descricao"
										rows={3}
										maxLength={2000}
										value={descricaoRelatorio}
										onChange={(evento) => {
											definirDescricaoRelatorio(evento.target.value);
											if (erroDescricao) definirErroDescricao(undefined);
										}}
										placeholder="Registre detalhes técnicos, procedimentos e resultados..."
										aria-invalid={erroDescricao ? true : undefined}
										className={`mt-1.5 w-full rounded-lg border p-3 text-[13px] text-cor-fonte-primaria transition-colors placeholder:text-cor-fonte-secundaria focus:bg-cor-superficie focus:outline-none focus:ring-2 ${
											erroDescricao
												? 'border-cor-perigo bg-cor-perigo-fundo/40 focus:border-cor-perigo focus:ring-cor-perigo/25'
												: 'border-cor-borda bg-cor-fundo focus:border-cor-primaria focus:ring-cor-primaria/25'
										}`}
									/>
									{erroDescricao && (
										<p role="alert" className="mt-1 text-[11px] font-medium text-cor-perigo">
											{erroDescricao}
										</p>
									)}
								</div>

								<div>
									<label
										htmlFor="relatorio-observacao"
										className="block text-xs font-medium text-cor-fonte-primaria"
									>
										Observação interna (opcional)
									</label>
									<textarea
										id="relatorio-observacao"
										rows={2}
										maxLength={1000}
										value={observacao}
										onChange={(evento) => definirObservacao(evento.target.value)}
										placeholder="Anotações para o próximo retorno..."
										className="mt-1.5 w-full rounded-lg border border-cor-borda bg-cor-fundo p-3 text-[13px] text-cor-fonte-primaria transition-colors placeholder:text-cor-fonte-secundaria focus:border-cor-primaria focus:bg-cor-superficie focus:outline-none focus:ring-2 focus:ring-cor-primaria/25"
									/>
								</div>

								<div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
									<Botao
										variante="outline"
										disabled={salvando}
										onClick={aoFechar}
										className="h-10 w-full sm:w-auto"
									>
										Cancelar
									</Botao>
									<Botao
										type="submit"
										variante="primario"
										iconeEsquerda={Save}
										carregando={salvando}
										className="h-10 w-full sm:w-auto"
									>
										{salvando ? 'Salvando...' : 'Salvar relatório'}
									</Botao>
								</div>
							</form>
						)}
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	);
}
