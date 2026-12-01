import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { icones } from '../../../assets/icones';
import { Botao } from '../../../components/Botao';
import { DialogoConfirmacao } from '../../../components/DialogoConfirmacao';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { usarAutenticacao } from '../../autenticacao/hooks/usarAutenticacao';

type EtapaOnboarding =
	| 'fechado'
	| 'confirmar-papel'
	| 'aviso-cadastro-empresa';

interface PropriedadesFluxoOnboardingPrestador {
	abertoInicialmente: boolean;
	aoConcluirParaEmpresa: () => void;
}

/**
 * Fluxo sequencial de dois modais para onboarding do prestador sem empresa
 * cadastrada (spec 002.1): confirma o perfil ou converte a conta para cliente.
 */
export function FluxoOnboardingPrestador({
	abertoInicialmente,
	aoConcluirParaEmpresa,
}: PropriedadesFluxoOnboardingPrestador) {
	const navegar = useNavigate();
	const { converterParaCliente } = usarAutenticacao();
	const prefersReducedMotion = useReducedMotion();
	const [etapa, definirEtapa] = useState<EtapaOnboarding>('fechado');
	const [confirmandoConversao, definirConfirmandoConversao] = useState(false);
	const jaIniciado = useRef(false);
	const botaoPrimarioRef = useRef<HTMLButtonElement>(null);

	const idTitulo = useId();
	const idDescricao = useId();
	const aberto = etapa !== 'fechado';
	const convertendo = converterParaCliente.isPending;

	useEffect(() => {
		if (abertoInicialmente && !jaIniciado.current) {
			jaIniciado.current = true;
			definirEtapa('confirmar-papel');
		}
	}, [abertoInicialmente]);

	useEffect(() => {
		if (!aberto) return;

		const overflowAnterior = document.body.style.overflow;
		document.body.style.overflow = 'hidden';

		const quadro = window.setTimeout(() => {
			botaoPrimarioRef.current?.focus();
		}, 50);

		function bloquearEsc(evento: KeyboardEvent): void {
			if (confirmandoConversao) return;
			if (evento.key === 'Escape') {
				evento.preventDefault();
				evento.stopPropagation();
			}
		}

		document.addEventListener('keydown', bloquearEsc, true);
		return () => {
			window.clearTimeout(quadro);
			document.removeEventListener('keydown', bloquearEsc, true);
			document.body.style.overflow = overflowAnterior;
		};
	}, [aberto, etapa, confirmandoConversao]);

	async function converterContaParaCliente(): Promise<void> {
		if (convertendo) return;
		try {
			await converterParaCliente.mutateAsync();
			definirConfirmandoConversao(false);
			definirEtapa('fechado');
			notificar.sucesso({
				titulo: 'Perfil alterado para cliente',
				mensagem: 'Agora você pode explorar empresas e agendar serviços.',
			});
			navegar('/', { replace: true });
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
		}
	}

	function concluirParaCadastroEmpresa(): void {
		definirEtapa('fechado');
		aoConcluirParaEmpresa();
	}

	return (
		<>
			{createPortal(
				<AnimatePresence>
					{aberto && (
						<div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
					<motion.div
						aria-hidden="true"
						initial={prefersReducedMotion ? false : { opacity: 0 }}
						animate={{ opacity: 1 }}
						exit={prefersReducedMotion ? undefined : { opacity: 0 }}
						transition={{ duration: 0.2 }}
						className="absolute inset-0 bg-cor-secundaria/50 backdrop-blur-[2px]"
					/>

					<motion.div
						key={etapa}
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
						<div className="flex items-center justify-between gap-3">
							{etapa === 'confirmar-papel' ? (
								<img
									src={icones.seloContextual}
									alt=""
									aria-hidden="true"
									width={48}
									height={48}
									className="size-12 shrink-0"
								/>
							) : (
								<span className="grid size-12 shrink-0 place-items-center rounded-full bg-cor-secundaria p-1">
									<img
										src={icones.seloAgenda}
										alt=""
										aria-hidden="true"
										width={40}
										height={40}
										className="size-10 shrink-0"
									/>
								</span>
							)}
							<span className="rounded-full bg-cor-fundo px-2.5 py-1 text-[11px] font-semibold tabular-nums text-cor-fonte-secundaria">
								{etapa === 'confirmar-papel' ? 'Etapa 1 de 2' : 'Etapa 2 de 2'}
							</span>
						</div>

						<h2
							id={idTitulo}
							className="mt-4 text-lg font-semibold leading-snug text-cor-fonte-primaria"
						>
							{etapa === 'confirmar-papel'
								? 'Conta cadastrada como Prestadora de Serviço'
								: 'Cadastre sua empresa para continuar'}
						</h2>

						<p
							id={idDescricao}
							className="mt-2 text-[13px] leading-relaxed text-cor-fonte-secundaria"
						>
							{etapa === 'confirmar-papel'
								? 'Identificamos que você criou sua conta como Prestador de Serviço. Essa informação está correta?'
								: 'Para prosseguir e utilizar o painel do sistema, é obrigatório concluir o cadastro dos dados da sua empresa nesta tela de Configurações.'}
						</p>

						<div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
							{etapa === 'confirmar-papel' ? (
								<>
									<Botao
										variante="outline"
										disabled={convertendo}
										onClick={() => definirConfirmandoConversao(true)}
										className="h-10 w-full sm:w-auto"
									>
										<span className="inline-flex items-center gap-2">
											<img
												src={icones.arredondado.clientes}
												alt=""
												aria-hidden="true"
												className="size-4 shrink-0"
											/>
											Não, sou cliente
										</span>
									</Botao>
									<Botao
										ref={botaoPrimarioRef}
										variante="primario"
										disabled={convertendo}
										onClick={() => definirEtapa('aviso-cadastro-empresa')}
										className="h-10 w-full sm:w-auto"
									>
										<span className="inline-flex items-center gap-2">
											Sim, continuar
											<img
												src={icones.arredondado.avancar}
												alt=""
												aria-hidden="true"
												className="size-4 shrink-0"
											/>
										</span>
									</Botao>
								</>
							) : (
								<>
									<Botao
										variante="outline"
										disabled={convertendo}
										onClick={() => definirConfirmandoConversao(true)}
										className="h-10 w-full sm:w-auto"
									>
										<span className="inline-flex items-center gap-2">
											<img
												src={icones.arredondado.clientes}
												alt=""
												aria-hidden="true"
												className="size-4 shrink-0"
											/>
											Sou cliente
										</span>
									</Botao>
									<Botao
										ref={botaoPrimarioRef}
										variante="primario"
										disabled={convertendo}
										onClick={concluirParaCadastroEmpresa}
										className="h-10 w-full sm:w-auto"
									>
										<span className="inline-flex items-center gap-2">
											Preencher dados da empresa
											<img
												src={icones.arredondado.avancar}
												alt=""
												aria-hidden="true"
												className="size-4 shrink-0"
											/>
										</span>
									</Botao>
								</>
							)}
						</div>
					</motion.div>
				</div>
			)}
		</AnimatePresence>,
		document.body,
	)}
			<DialogoConfirmacao
				aberto={confirmandoConversao}
				titulo="Tem certeza disso?"
				textoConfirmar="Sim, sou cliente"
				textoCancelar="Voltar"
				variante="primario"
				carregando={convertendo}
				aoConfirmar={() => void converterContaParaCliente()}
				aoCancelar={() => definirConfirmandoConversao(false)}
			>
				Sua conta será convertida para o perfil de{' '}
				<strong className="font-semibold text-cor-fonte-primaria">cliente</strong>{' '}
				e não terá mais acesso ao painel de empresa prestadora. Deseja continuar?
			</DialogoConfirmacao>
		</>
	);
}
