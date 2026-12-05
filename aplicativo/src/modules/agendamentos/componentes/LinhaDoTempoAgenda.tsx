import { useMemo } from 'react';
import { Check, CheckCircle2, Clock, StickyNote, X } from 'lucide-react';
import { motion } from 'motion/react';
import { AvatarIniciais } from '../../../components/AvatarIniciais';
import { Botao } from '../../../components/Botao';
import { formatarHora } from '../../../lib/datas';
import { formatarTelefone } from '../../../lib/telefone';
import { formatarDuracao, formatarPrecoCentavos } from '../../servicos/formatadores';
import type { AgendamentoEmpresa } from '../servicos/agendamentosServico';
import { EtiquetaStatus } from './EtiquetaStatus';

interface LinhaDoTempoAgendaProps {
	agendamentos: AgendamentoEmpresa[];
	eHoje: boolean;
	atualizando: boolean;
	concluindoId: number | null;
	desabilitarAcoes: boolean;
	aoAbrirFichaCliente: (idCliente: number) => void;
	aoConfirmar: (agendamento: AgendamentoEmpresa) => void;
	aoConcluir: (agendamento: AgendamentoEmpresa) => void;
	aoSolicitarCancelamento: (agendamento: AgendamentoEmpresa) => void;
}

function duracaoEmMinutos(inicioIso: string, fimIso: string): number {
	const diferenca = new Date(fimIso).getTime() - new Date(inicioIso).getTime();
	return Math.max(0, Math.round(diferenca / 60_000));
}

/** Linha do tempo cronológica dos agendamentos do dia selecionado. */
export function LinhaDoTempoAgenda({
	agendamentos,
	eHoje,
	atualizando,
	concluindoId,
	desabilitarAcoes,
	aoAbrirFichaCliente,
	aoConfirmar,
	aoConcluir,
	aoSolicitarCancelamento,
}: LinhaDoTempoAgendaProps) {
	const idProximoAtendimento = useMemo(() => {
		if (!eHoje) return null;
		const agora = Date.now();
		const proximo = agendamentos.find(
			(a) =>
				(a.status === 'pendente' || a.status === 'confirmado') &&
				new Date(a.dataHoraFim).getTime() >= agora,
		);
		return proximo?.id ?? null;
	}, [agendamentos, eHoje]);

	return (
		<ol
			className={`relative space-y-3 transition-opacity ${atualizando ? 'opacity-70' : ''}`}
		>
			{agendamentos.map((agendamento, indice) => {
				const encerrado =
					agendamento.status === 'cancelado' || agendamento.status === 'concluido';
				const proximo = agendamento.id === idProximoAtendimento;
				const duracao = duracaoEmMinutos(
					agendamento.dataHoraInicio,
					agendamento.dataHoraFim,
				);
				const ultimo = indice === agendamentos.length - 1;

				return (
					<motion.li
						key={agendamento.id}
						initial={{ opacity: 0, y: 6 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{
							duration: 0.2,
							delay: Math.min(indice, 8) * 0.03,
							ease: [0.22, 1, 0.36, 1],
						}}
						className="relative flex gap-3 sm:gap-4"
					>
						{/* Trilho cronológico lateral */}
						<div
							className="hidden flex-col items-center pt-5 sm:flex"
							aria-hidden="true"
						>
							{!ultimo && (
								<span className="mt-2 w-px flex-1 bg-cor-borda/80" />
							)}
						</div>

						{/* Cartão do atendimento */}
						<div
							className={`flex min-w-0 flex-1 flex-col gap-4 rounded-2xl border bg-cor-superficie p-4 shadow-sutil transition-colors sm:flex-row sm:items-center sm:p-5 ${proximo
								? 'border-cor-primaria/60'
								: agendamento.status === 'pendente'
									? 'border-cor-alerta/45'
									: 'border-cor-borda/80'
								} ${agendamento.status === 'cancelado' ? 'opacity-60' : ''}`}
						>
							{/* Coluna de horário e duração */}
							<div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-cor-borda/60 pb-3 sm:w-28 sm:flex-col sm:items-start sm:justify-start sm:gap-0.5 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-4">
								<div className="flex items-baseline gap-1.5 sm:flex-col sm:gap-0">
									<span className="text-lg font-semibold tabular-nums text-cor-fonte-primaria">
										{formatarHora(agendamento.dataHoraInicio)}
									</span>
									<span className="text-xs tabular-nums text-cor-fonte-secundaria">
										até {formatarHora(agendamento.dataHoraFim)}
									</span>
								</div>
								<div className="flex items-center gap-1.5 sm:mt-1.5">
									<span className="inline-flex items-center gap-1 text-[11px] tabular-nums text-cor-fonte-secundaria">
										<Clock className="size-3" strokeWidth={1.5} aria-hidden="true" />
										{formatarDuracao(duracao)}
									</span>
									{proximo && (
										<span className="rounded-full bg-cor-primaria-suave px-2 py-0.5 text-[10px] font-semibold text-cor-primaria-escura">
											Próximo
										</span>
									)}
								</div>
							</div>

							{/* Cliente, serviço e observações */}
							<div className="min-w-0 flex-1">
								<button
									type="button"
									onClick={() => aoAbrirFichaCliente(agendamento.cliente.id)}
									className="group flex w-full items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
								>
									<AvatarIniciais nome={agendamento.cliente.nome} />
									<span className="min-w-0 flex-1">
										<span className="block truncate text-sm font-semibold text-cor-fonte-primaria group-hover:underline">
											{agendamento.cliente.nome}
										</span>
										<span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-cor-fonte-secundaria">
											<span className="font-medium text-cor-fonte-primaria">
												{agendamento.servico.nome}
											</span>
											<span aria-hidden="true">·</span>
											<span className="tabular-nums font-medium text-cor-primaria-escura">
												{formatarPrecoCentavos(agendamento.servico.precoCentavos)}
											</span>
											<span aria-hidden="true">·</span>
											<span className="tabular-nums">
												{formatarTelefone(agendamento.cliente.telefone)}
											</span>
										</span>
									</span>
								</button>

								{agendamento.observacoes && (
									<p className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-cor-fundo/70 px-2.5 py-1.5 text-xs text-cor-fonte-secundaria">
										<StickyNote
											className="mt-0.5 size-3.5 shrink-0"
											strokeWidth={1.5}
											aria-hidden="true"
										/>
										<span className="min-w-0 break-words">
											{agendamento.observacoes}
										</span>
									</p>
								)}
							</div>

							{/* Status e ações */}
							<div className="flex flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end sm:justify-center">
								<EtiquetaStatus status={agendamento.status} />
								{!encerrado && (
									<div className="flex items-center gap-1.5">
										{agendamento.status === 'pendente' && (
											<Botao
												variante="primario"
												tamanho="pequeno"
												iconeEsquerda={Check}
												disabled={desabilitarAcoes}
												onClick={() => aoConfirmar(agendamento)}
											>
												Confirmar
											</Botao>
										)}
										<Botao
											variante="secundario"
											tamanho="pequeno"
											iconeEsquerda={CheckCircle2}
											ocultarTextoMobile
											carregando={concluindoId === agendamento.id}
											disabled={desabilitarAcoes}
											onClick={() => aoConcluir(agendamento)}
										>
											Concluir
										</Botao>
										<Botao
											variante="ghost"
											tamanho="pequeno"
											iconeEsquerda={X}
											ocultarTextoMobile
											disabled={desabilitarAcoes}
											onClick={() => aoSolicitarCancelamento(agendamento)}
											aria-label={`Cancelar agendamento de ${agendamento.cliente.nome}`}
										>
											Cancelar
										</Botao>
									</div>
								)}
							</div>
						</div>
					</motion.li>
				);
			})}
		</ol>
	);
}
