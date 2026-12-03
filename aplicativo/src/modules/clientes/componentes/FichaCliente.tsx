import { CalendarPlus, Mail, MessageCircle, Pencil, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { Botao } from '../../../components/Botao';
import { PainelLateral } from '../../../components/PainelLateral';
import {
	formatarDataCurta,
	formatarDataHoraRelativa,
	formatarHora,
} from '../../../lib/datas';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { formatarTelefone, linkWhatsapp } from '../../../lib/telefone';
import { EtiquetaStatus } from '../../agendamentos/componentes/EtiquetaStatus';
import { usarFichaCliente } from '../hooks/usarClientes';
import type { ClienteResumo } from '../servicos/clientesServico';

interface PropriedadesFichaCliente {
	idCliente: number | null;
	aoFechar: () => void;
	aoEditar: (cliente: ClienteResumo) => void;
	aoAgendar: (cliente: ClienteResumo) => void;
}

const formatoDataHistorico = new Intl.DateTimeFormat('pt-BR', {
	timeZone: 'America/Sao_Paulo',
	day: '2-digit',
	month: 'short',
	year: 'numeric',
});

function Indicador({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
	return (
		<div className="rounded-xl bg-cor-fundo px-4 py-3">
			<p className="text-[11px] text-cor-fonte-secundaria">{rotulo}</p>
			<p className="mt-1 text-sm font-semibold text-cor-fonte-primaria tabular-nums">{valor}</p>
		</div>
	);
}

/** Ficha com contato, indicadores e histórico */
export function FichaCliente({ idCliente, aoFechar, aoEditar, aoAgendar }: PropriedadesFichaCliente) {
	const { data: ficha, isPending, error, refetch } = usarFichaCliente(idCliente);
	const contato = ficha
		? [formatarTelefone(ficha.telefone), ficha.email].filter(Boolean).join(' · ')
		: undefined;

	return (
		<PainelLateral
			aberto={idCliente !== null}
			aoFechar={aoFechar}
			largura="larga"
			contexto="Histórico do cliente"
			titulo={ficha?.nome ?? 'Carregando...'}
			descricao={contato}
			rodape={
				ficha ? (
					<>
						<Botao variante="outline" iconeEsquerda={Pencil} onClick={() => aoEditar(ficha)}>
							Editar
						</Botao>
						<Botao
							variante="primario"
							iconeEsquerda={CalendarPlus}
							onClick={() => aoAgendar(ficha)}
							className="flex-1"
						>
							Agendar horário
						</Botao>
					</>
				) : undefined
			}
		>
			{isPending ? (
				<div className="space-y-3" aria-busy="true">
					<div className="h-10 animate-pulse rounded-xl bg-cor-fundo" />
					<div className="grid grid-cols-2 gap-3">
						<div className="h-16 animate-pulse rounded-xl bg-cor-fundo" />
						<div className="h-16 animate-pulse rounded-xl bg-cor-fundo" />
					</div>
					<div className="h-24 animate-pulse rounded-xl bg-cor-fundo" />
				</div>
			) : error || !ficha ? (
				<div className="rounded-xl bg-cor-perigo-fundo p-5 text-sm text-cor-perigo" role="alert">
					<p>{obterMensagemErro(error)}</p>
					<Botao variante="outline" tamanho="pequeno" className="mt-3" onClick={() => void refetch()}>
						Tentar novamente
					</Botao>
				</div>
			) : (
				<div className="space-y-6">
					<div className="flex flex-wrap gap-2">
						<a
							href={`tel:+55${ficha.telefone}`}
							aria-label="Ligar"
							title="Ligar"
							className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg border border-cor-borda text-xs font-medium text-cor-fonte-primaria transition-colors hover:bg-cor-fundo lg:w-auto lg:justify-start lg:px-3"
						>
							<Phone className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
							<span className="hidden lg:inline">Ligar</span>
						</a>

						<a
							href={linkWhatsapp(ficha.telefone)}
							target="_blank"
							rel="noopener noreferrer"
							aria-label="WhatsApp"
							title="WhatsApp"
							className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg border border-cor-borda text-xs font-medium text-cor-fonte-primaria transition-colors hover:bg-cor-fundo lg:w-auto lg:justify-start lg:px-3"
						>
							<MessageCircle className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
							<span className="hidden lg:inline">WhatsApp</span>
						</a>

						{ficha.email && (
							<a
								href={`mailto:${ficha.email}`}
								aria-label="E-mail"
								title="E-mail"
								className="inline-flex h-9 w-9 items-center justify-center gap-1.5 rounded-lg border border-cor-borda text-xs font-medium text-cor-fonte-primaria transition-colors hover:bg-cor-fundo lg:w-auto lg:justify-start lg:px-3"
							>
								<Mail className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
								<span className="hidden lg:inline">E-mail</span>
							</a>
						)}

						{ficha.possuiConta && (
							<span className="inline-flex h-9 items-center rounded-lg bg-cor-primaria-suave px-3 text-xs font-medium text-cor-primaria-escura">
								Tem conta no AgendaJá
							</span>
						)}
					</div>

					<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
						<Indicador
							rotulo="Cliente desde"
							valor={formatarDataCurta(ficha.clienteDesde ?? ficha.criadoEm)}
						/>
						<Indicador rotulo="Atendimentos" valor={ficha.concluidos} />
						<Indicador rotulo="Cancelamentos" valor={ficha.cancelados} />
						<Indicador
							rotulo="Próximo horário"
							valor={
								ficha.proximoAgendamento
									? formatarDataHoraRelativa(ficha.proximoAgendamento)
									: 'Nenhum'
							}
						/>
					</div>

					{ficha.observacoes && (
						<section>
							<h3 className="text-xs font-medium text-cor-fonte-primaria">Observações internas</h3>
							<p className="mt-2 whitespace-pre-line rounded-xl border border-cor-borda px-4 py-3 text-[13px] leading-relaxed text-cor-fonte-primaria">
								{ficha.observacoes}
							</p>
						</section>
					)}

					<section>
						<h3 className="text-xs font-medium text-cor-fonte-primaria">Agendamentos</h3>
						{ficha.historico.length === 0 ? (
							<p className="mt-2 rounded-xl bg-cor-fundo px-4 py-6 text-center text-xs text-cor-fonte-secundaria">
								Nenhum agendamento ainda. Use "Agendar horário" para marcar o primeiro.
							</p>
						) : (
							<ul className="mt-2 space-y-3">
								{ficha.historico.map((item) => (
									<li key={item.id} className="rounded-xl bg-cor-fundo px-5 py-4">
										<div className="flex flex-wrap items-start justify-between gap-2">
											<p className="text-[13px] font-semibold text-cor-fonte-primaria tabular-nums">
												{formatoDataHistorico.format(new Date(item.dataHoraInicio)).replace('.', '')} ·{' '}
												{formatarHora(item.dataHoraInicio)}
											</p>
											<EtiquetaStatus status={item.status} />
										</div>
										<p className="mt-2 text-base font-medium text-cor-fonte-primaria">
											{item.servico.nome}
										</p>
										{item.observacoes && (
											<p className="mt-1 text-xs text-cor-fonte-secundaria">{item.observacoes}</p>
										)}
									</li>
								))}
							</ul>
						)}
					</section>
				</div>
			)}
		</PainelLateral>
	);
}
