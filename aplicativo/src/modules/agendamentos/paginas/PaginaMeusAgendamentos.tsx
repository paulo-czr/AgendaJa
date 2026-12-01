import { useMemo, useState } from 'react';
import {
	CalendarX2,
	ChevronDown,
	ExternalLink,
	MapPin,
	Search,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { Botao } from '../../../components/Botao';
import { DialogoConfirmacao } from '../../../components/DialogoConfirmacao';
import { Card } from '../../../components/Card';
import { dataLocal, formatarDataPorExtenso, formatarHora } from '../../../lib/datas';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { formatarPrecoCentavos } from '../../servicos/formatadores';
import { CabecalhoCliente } from '../componentes/CabecalhoCliente';
import { EtiquetaStatus } from '../componentes/EtiquetaStatus';
import { usarMeusAgendamentos } from '../hooks/usarAgendamentos';
import type { AgendamentoCliente } from '../servicos/agendamentosServico';

/** Agendamentos do cliente logado (spec 005, RF03). */
export function PaginaMeusAgendamentos() {
	const { agendamentos, carregando, erro, recarregar, cancelar } = usarMeusAgendamentos();
	const [paraCancelar, definirParaCancelar] = useState<AgendamentoCliente | null>(null);
	const [idExpandido, definirIdExpandido] = useState<number | null>(null);

	function alternarDetalhes(id: number): void {
		definirIdExpandido((atual) => (atual === id ? null : id));
	}

	function renderizarAgendamento(
		agendamento: AgendamentoCliente,
		permitirCancelar: boolean,
	) {
		const ativo =
			agendamento.status === 'pendente' || agendamento.status === 'confirmado';
		const expandido = idExpandido === agendamento.id;

		return (
			<li key={agendamento.id}>
				<Card aberto={expandido}>
					<button
						type="button"
						onClick={() => alternarDetalhes(agendamento.id)}
						aria-expanded={expandido}
						aria-controls={`detalhes-agendamento-${agendamento.id}`}
						className="w-full p-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cor-primaria [touch-action:manipulation]"
					>
						<div className="flex flex-wrap items-start justify-between gap-3">
							<div>
								<p className="text-sm font-semibold text-cor-fonte-primaria">
									{formatarDataPorExtenso(
										dataLocal(new Date(agendamento.dataHoraInicio)),
									)}
								</p>
								<p className="text-xs text-cor-fonte-secundaria tabular-nums">
									{formatarHora(agendamento.dataHoraInicio)} –{' '}
									{formatarHora(agendamento.dataHoraFim)}
								</p>
							</div>
							<EtiquetaStatus status={agendamento.status} />
						</div>

						<p className="mt-3 text-base font-medium text-cor-fonte-primaria">
							{agendamento.servico.nome}
						</p>

						<div className="mt-1 flex items-center justify-between gap-2">
							<p className="truncate text-xs font-medium text-cor-primaria-escura">
								{agendamento.organizacao.nomeFantasia}
							</p>
							<span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-cor-fonte-secundaria">
								{expandido ? 'Ocultar' : 'Detalhes'}
								<ChevronDown
									className={`size-3.5 transition-transform duration-200 ${expandido ? 'rotate-180' : ''
										}`}
									aria-hidden="true"
								/>
							</span>
						</div>
					</button>

					<AnimatePresence initial={false}>
						{expandido && (
							<motion.div
								id={`detalhes-agendamento-${agendamento.id}`}
								initial={{ height: 0, opacity: 0 }}
								animate={{ height: 'auto', opacity: 1 }}
								exit={{ height: 0, opacity: 0 }}
								transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
								className="overflow-hidden"
							>
								<div className="space-y-3 border-t border-cor-borda/70 bg-cor-fundo/40 px-5 py-4 text-xs">
									<div className="flex items-center justify-between gap-2">
										<span className="text-cor-fonte-secundaria">
											Valor do serviço
										</span>
										<span className="font-semibold tabular-nums text-cor-fonte-primaria">
											{formatarPrecoCentavos(agendamento.servico.precoCentavos)}
										</span>
									</div>

									<div className="flex items-start justify-between gap-4">
										<span className="inline-flex shrink-0 items-center gap-1 text-cor-fonte-secundaria">
											<MapPin
												className="size-3.5"
												strokeWidth={1.5}
												aria-hidden="true"
											/>
											Endereço
										</span>
										<span className="text-right font-medium text-cor-fonte-primaria">
											{agendamento.organizacao.endereco ||
												'Endereço não informado'}
										</span>
									</div>

									<div className="flex flex-wrap items-center justify-between gap-2 border-t border-cor-borda/60 pt-3">
										<Link
											to={`/vitrine/${agendamento.organizacao.id}`}
											className="inline-flex items-center gap-1 font-semibold text-cor-primaria-escura hover:underline"
										>
											Ver empresa
											<ExternalLink className="size-3" aria-hidden="true" />
										</Link>

										{permitirCancelar &&
											ativo &&
											(agendamento.podeCancelar ? (
												<Botao
													variante="outline"
													tamanho="pequeno"
													onClick={() => definirParaCancelar(agendamento)}
													className="text-cor-perigo hover:bg-cor-perigo-fundo hover:text-cor-perigo"
												>
													Cancelar agendamento
												</Botao>
											) : (
												<p className="text-[11px] text-cor-fonte-secundaria">
													Faltam menos de 2h: fale com a empresa
													{agendamento.organizacao.telefone
														? ` pelo ${agendamento.organizacao.telefone}`
														: ''}
													.
												</p>
											))}
									</div>
								</div>
							</motion.div>
						)}
					</AnimatePresence>
				</Card>
			</li>
		);
	}

	const { proximos, anteriores } = useMemo(() => {
		const agora = Date.now();
		const proximosLista = agendamentos
			.filter(
				(item) =>
					(item.status === 'pendente' || item.status === 'confirmado') &&
					new Date(item.dataHoraFim).getTime() >= agora,
			)
			.sort((a, b) => a.dataHoraInicio.localeCompare(b.dataHoraInicio));
		const idsProximos = new Set(proximosLista.map((item) => item.id));
		return {
			proximos: proximosLista,
			anteriores: agendamentos.filter((item) => !idsProximos.has(item.id)),
		};
	}, [agendamentos]);

	async function confirmarCancelamento(): Promise<void> {
		if (!paraCancelar) return;
		try {
			await cancelar.mutateAsync(paraCancelar.id);
			notificar.sucesso({
				titulo: 'Agendamento cancelado',
				mensagem: `${paraCancelar.servico.nome} em ${paraCancelar.organizacao.nomeFantasia}.`,
			});
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
		} finally {
			definirParaCancelar(null);
		}
	}

	return (
		<div className="min-h-screen bg-cor-fundo">
			<CabecalhoCliente>
				<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Meus agendamentos</h1>
				<p className="mt-2 text-sm text-cor-fonte-invertida-suave">
					Seus horários marcados e o histórico de atendimentos.
				</p>
			</CabecalhoCliente>

			<main
				id="conteudo-principal"
				className="mx-auto max-w-5xl scroll-mt-20 space-y-8 px-5 pb-16 pt-6 sm:px-8"
			>
				{erro ? (
					<div className="rounded-2xl bg-cor-superficie p-6 text-sm text-cor-perigo shadow-sutil" role="alert">
						<p className="font-semibold">Não foi possível carregar seus agendamentos</p>
						<p className="mt-1 text-xs text-cor-fonte-secundaria">{obterMensagemErro(erro)}</p>
						<Botao variante="outline" tamanho="pequeno" className="mt-3" onClick={() => void recarregar()}>
							Tentar novamente
						</Botao>
					</div>
				) : carregando ? (
					<div className="grid gap-3 sm:grid-cols-2" aria-busy="true">
						{[0, 1].map((item) => (
							<div key={item} className="h-40 animate-pulse rounded-2xl bg-cor-superficie" />
						))}
					</div>
				) : (
					<>
						<section>
							<h2 className="text-lg font-semibold text-cor-fonte-primaria">Próximos</h2>
							{proximos.length === 0 ? (
								<div className="mt-3 flex flex-col items-center rounded-2xl border border-cor-borda/80 bg-cor-superficie px-6 py-10 text-center shadow-sutil">
									<CalendarX2 className="size-6 text-cor-fonte-secundaria" strokeWidth={1.5} aria-hidden="true" />
									<p className="mt-3 text-sm font-semibold text-cor-fonte-primaria">Nenhum horário marcado</p>
									<p className="mt-1 text-xs text-cor-fonte-secundaria">
										Encontre uma empresa e escolha o melhor horário para você.
									</p>
									<Link
										to="/#estabelecimentos"
										className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg bg-cor-primaria px-4 text-[13px] font-semibold text-cor-secundaria transition-colors hover:bg-cor-primaria-hover"
									>
										<Search className="size-4" aria-hidden="true" /> Encontrar serviços
									</Link>
								</div>
							) : (
								<ul className="mt-3 grid items-start gap-3 sm:grid-cols-2">
									{proximos.map((agendamento) =>
										renderizarAgendamento(agendamento, true),
									)}
								</ul>
							)}
						</section>

						{anteriores.length > 0 && (
							<section>
								<h2 className="text-lg font-semibold text-cor-fonte-primaria">Histórico</h2>
								<ul className="mt-3 grid items-start gap-3 sm:grid-cols-2">
									{anteriores.map((agendamento) =>
										renderizarAgendamento(agendamento, false),
									)}
								</ul>
							</section>
						)}
					</>
				)}
			</main>

			<DialogoConfirmacao
				aberto={paraCancelar !== null}
				titulo="Cancelar este agendamento?"
				textoConfirmar="Cancelar agendamento"
				textoCancelar="Manter"
				carregando={cancelar.isPending}
				aoConfirmar={() => void confirmarCancelamento()}
				aoCancelar={() => definirParaCancelar(null)}
			>
				{paraCancelar && (
					<>
						{paraCancelar.servico.nome} em {paraCancelar.organizacao.nomeFantasia},{' '}
						{formatarDataPorExtenso(dataLocal(new Date(paraCancelar.dataHoraInicio))).toLowerCase()} às{' '}
						{formatarHora(paraCancelar.dataHoraInicio)}. O horário fica livre para outras
						pessoas.
					</>
				)}
			</DialogoConfirmacao>
		</div>
	);
}
