import { useMemo } from 'react';
import { CalendarDays, Check, ChevronRight, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { Botao } from '../../../components/Botao';
import {
	dataLocal,
	formatarHora,
	partesDoDia,
	somarDias,
} from '../../../lib/datas';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { formatarPrecoCentavos } from '../../servicos/formatadores';
import type { AgendamentoEmpresa } from '../servicos/agendamentosServico';

interface PainelAgendamentosFuturosProps {
	agendamentos: AgendamentoEmpresa[];
	carregando: boolean;
	atualizando: boolean;
	erro: unknown;
	dataSelecionada: string;
	confirmandoId: number | null;
	desabilitarAcoes: boolean;
	aoRecarregar: () => void;
	aoSelecionarDia: (data: string) => void;
	aoConfirmar: (agendamento: AgendamentoEmpresa) => void;
	aoNovoAgendamento: () => void;
}

function rotuloDiaFuturo(data: string, hoje: string): string {
	if (data === somarDias(hoje, 1)) {
		const { dia, mes } = partesDoDia(data);
		return `Amanhã · ${dia} ${mes}`;
	}
	const { semana, dia, mes } = partesDoDia(data);
	const semanaCapitalizada = semana.charAt(0).toUpperCase() + semana.slice(1);
	return `${semanaCapitalizada}, ${dia} ${mes}`;
}

/** Painel lateral com os agendamentos ativos dos próximos 7 dias agrupados por data. */
export function PainelAgendamentosFuturos({
	agendamentos,
	carregando,
	atualizando,
	erro,
	dataSelecionada,
	confirmandoId,
	desabilitarAcoes,
	aoRecarregar,
	aoSelecionarDia,
	aoConfirmar,
	aoNovoAgendamento,
}: PainelAgendamentosFuturosProps) {
	const hoje = dataLocal();

	const grupos = useMemo(() => {
		const mapa = new Map<string, AgendamentoEmpresa[]>();
		for (const agendamento of agendamentos) {
			const dia = dataLocal(new Date(agendamento.dataHoraInicio));
			const lista = mapa.get(dia);
			if (lista) {
				lista.push(agendamento);
			} else {
				mapa.set(dia, [agendamento]);
			}
		}
		return Array.from(mapa.entries());
	}, [agendamentos]);

	const pendentesFuturos = useMemo(
		() => agendamentos.filter((a) => a.status === 'pendente').length,
		[agendamentos],
	);

	return (
		<aside
			aria-label="Próximos agendamentos"
			className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-4 shadow-sutil sm:p-5 lg:sticky lg:top-6"
		>
			<div className="flex items-start justify-between gap-3 border-b border-cor-borda/70 pb-3.5">
				<div className="min-w-0">
					<div className="flex items-center gap-2">
						<CalendarDays
							className="size-4 shrink-0 text-cor-primaria-escura"
							strokeWidth={1.5}
							aria-hidden="true"
						/>
						<h2 className="text-base font-semibold tracking-tight text-cor-fonte-primaria">
							Próximos agendamentos
						</h2>
					</div>
					<p className="mt-0.5 text-xs text-cor-fonte-secundaria">
						Próximos 7 dias a partir de amanhã
					</p>
				</div>

				{!carregando && !erro && (
					<span className="shrink-0 rounded-full bg-cor-fundo px-2.5 py-1 text-xs font-semibold tabular-nums text-cor-fonte-primaria">
						{agendamentos.length}
					</span>
				)}
			</div>

			{!carregando && !erro && pendentesFuturos > 0 && (
				<p className="mt-3 rounded-xl bg-cor-alerta-fundo px-3 py-2 text-xs font-medium text-cor-alerta">
					{pendentesFuturos === 1
						? '1 agendamento futuro aguardando confirmação'
						: `${pendentesFuturos} agendamentos futuros aguardando confirmação`}
				</p>
			)}

			{erro ? (
				<div className="mt-4 rounded-xl border border-cor-perigo/20 bg-cor-perigo-fundo/50 p-4 text-xs text-cor-perigo" role="alert">
					<p className="font-semibold">Não foi possível carregar os próximos dias</p>
					<p className="mt-1 text-cor-fonte-secundaria">{obterMensagemErro(erro)}</p>
					<Botao
						variante="outline"
						tamanho="pequeno"
						className="mt-3"
						onClick={aoRecarregar}
					>
						Tentar novamente
					</Botao>
				</div>
			) : carregando ? (
				<div className="mt-4 space-y-3" aria-busy="true" aria-label="Carregando próximos agendamentos">
					{[0, 1, 2].map((item) => (
						<div key={item} className="space-y-2">
							<div className="h-3.5 w-28 animate-pulse rounded bg-cor-fundo" />
							<div className="h-16 animate-pulse rounded-xl bg-cor-fundo" />
						</div>
					))}
				</div>
			) : grupos.length === 0 ? (
				<div className="mt-4 rounded-xl bg-cor-fundo/70 px-4 py-6 text-center">
					<p className="text-sm font-medium text-cor-fonte-primaria">
						Agenda livre nos próximos 7 dias
					</p>
					<p className="mt-1 text-xs leading-relaxed text-cor-fonte-secundaria">
						Novos pedidos da vitrine ou agendamentos manuais para a semana aparecem aqui.
					</p>
					<Botao
						variante="outline"
						tamanho="pequeno"
						iconeEsquerda={Plus}
						className="mt-3.5"
						onClick={aoNovoAgendamento}
					>
						Agendar horário
					</Botao>
				</div>
			) : (
				<div
					className={`mt-4 space-y-4 transition-opacity ${atualizando ? 'opacity-70' : ''}`}
				>
					{grupos.map(([dia, itens]) => {
						const ativo = dia === dataSelecionada;
						return (
							<section key={dia} aria-label={rotuloDiaFuturo(dia, hoje)}>
								<div className="mb-1.5 flex items-center justify-between gap-2 px-1">
									<button
										type="button"
										onClick={() => aoSelecionarDia(dia)}
										className={`text-xs font-semibold transition-colors hover:text-cor-primaria-escura focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria rounded ${ativo ? 'text-cor-primaria-escura' : 'text-cor-fonte-secundaria'
											}`}
									>
										{rotuloDiaFuturo(dia, hoje)}
									</button>
									<span className="text-[11px] tabular-nums text-cor-fonte-secundaria">
										{itens.length} {itens.length === 1 ? 'horário' : 'horários'}
									</span>
								</div>

								<ul className="space-y-1.5">
									{itens.map((agendamento, indice) => {
										const pendente = agendamento.status === 'pendente';
										const confirmandoEste = confirmandoId === agendamento.id;
										return (
											<motion.li
												key={agendamento.id}
												initial={{ opacity: 0, y: 4 }}
												animate={{ opacity: 1, y: 0 }}
												transition={{
													duration: 0.18,
													delay: Math.min(indice, 6) * 0.02,
													ease: [0.22, 1, 0.36, 1],
												}}
												className={`rounded-xl border transition-colors ${pendente
													? 'border-cor-alerta/40 bg-cor-alerta-fundo/35'
													: ativo
														? 'border-cor-primaria/40 bg-cor-primaria-suave/30'
														: 'border-cor-borda/80 bg-cor-fundo/50 hover:bg-cor-fundo'
													}`}
											>
												<div className="flex items-center gap-2 p-2.5">
													<button
														type="button"
														onClick={() => aoSelecionarDia(dia)}
														className="group flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
													>
														<span className="w-11 shrink-0 text-xs font-semibold tabular-nums text-cor-fonte-primaria">
															{formatarHora(agendamento.dataHoraInicio)}
														</span>
														<span className="min-w-0 flex-1">
															<span className="block truncate text-xs font-semibold text-cor-fonte-primaria group-hover:underline">
																{agendamento.cliente.nome}
															</span>
															<span className="block truncate text-[11px] text-cor-fonte-secundaria">
																{agendamento.servico.nome} ·{' '}
																<span className="tabular-nums">
																	{formatarPrecoCentavos(agendamento.servico.precoCentavos)}
																</span>
															</span>
														</span>
														{!pendente && (
															<ChevronRight
																className="size-3.5 shrink-0 text-cor-fonte-secundaria transition-transform group-hover:translate-x-0.5"
																aria-hidden="true"
															/>
														)}
													</button>

													{pendente && (
														<Botao
															variante="primario"
															tamanho="pequeno"
															iconeEsquerda={Check}
															carregando={confirmandoEste}
															disabled={desabilitarAcoes}
															onClick={() => aoConfirmar(agendamento)}
															aria-label={`Confirmar agendamento de ${agendamento.cliente.nome}`}
															className="shrink-0"
														>
															Confirmar
														</Botao>
													)}
												</div>
											</motion.li>
										);
									})}
								</ul>
							</section>
						);
					})}
				</div>
			)}
		</aside>
	);
}
