import { useMemo, useState } from 'react';
import { CalendarX2, MapPin, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Botao } from '../../../components/Botao';
import { DialogoConfirmacao } from '../../../components/DialogoConfirmacao';
import { dataLocal, formatarDataPorExtenso, formatarHora } from '../../../lib/datas';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { formatarPrecoCentavos } from '../../servicos/formatadores';
import { CabecalhoCliente } from '../componentes/CabecalhoCliente';
import { EtiquetaStatus } from '../componentes/EtiquetaStatus';
import { usarMeusAgendamentos } from '../hooks/usarAgendamentos';
import type { AgendamentoCliente } from '../servicos/agendamentosServico';

function CartaoAgendamento({
	agendamento,
	aoCancelar,
}: {
	agendamento: AgendamentoCliente;
	aoCancelar?: () => void;
}) {
	const ativo = agendamento.status === 'pendente' || agendamento.status === 'confirmado';
	return (
		<li className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-5 shadow-sutil">
			<div className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<p className="text-sm font-semibold text-cor-fonte-primaria">
						{formatarDataPorExtenso(dataLocal(new Date(agendamento.dataHoraInicio)))}
					</p>
					<p className="text-xs text-cor-fonte-secundaria tabular-nums">
						{formatarHora(agendamento.dataHoraInicio)} – {formatarHora(agendamento.dataHoraFim)}
					</p>
				</div>
				<EtiquetaStatus status={agendamento.status} />
			</div>
			<p className="mt-3 text-base font-medium text-cor-fonte-primaria">{agendamento.servico.nome}</p>
			<p className="mt-0.5 text-xs text-cor-fonte-secundaria">
				<Link to={`/vitrine/${agendamento.organizacao.id}`} className="font-medium text-cor-primaria-escura hover:underline">
					{agendamento.organizacao.nomeFantasia}
				</Link>{' '}
				· {formatarPrecoCentavos(agendamento.servico.precoCentavos)}
			</p>
			{agendamento.organizacao.endereco && ativo && (
				<p className="mt-2 inline-flex items-center gap-1.5 text-xs text-cor-fonte-secundaria">
					<MapPin className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
					{agendamento.organizacao.endereco}
				</p>
			)}
			{ativo && (
				<div className="mt-4 border-t border-cor-borda/70 pt-3">
					{agendamento.podeCancelar ? (
						<Botao variante="ghost" tamanho="pequeno" onClick={aoCancelar} className="text-cor-perigo hover:bg-cor-perigo-fundo hover:text-cor-perigo">
							Cancelar agendamento
						</Botao>
					) : (
						<p className="text-[11px] text-cor-fonte-secundaria">
							Faltam menos de 2 horas: para desmarcar, fale direto com a empresa
							{agendamento.organizacao.telefone ? ` pelo ${agendamento.organizacao.telefone}` : ''}.
						</p>
					)}
				</div>
			)}
		</li>
	);
}

/** Agendamentos do cliente logado (spec 005, RF03). */
export function PaginaMeusAgendamentos() {
	const { agendamentos, carregando, erro, recarregar, cancelar } = usarMeusAgendamentos();
	const [paraCancelar, definirParaCancelar] = useState<AgendamentoCliente | null>(null);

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
								<ul className="mt-3 grid gap-3 sm:grid-cols-2">
									{proximos.map((agendamento) => (
										<CartaoAgendamento
											key={agendamento.id}
											agendamento={agendamento}
											aoCancelar={() => definirParaCancelar(agendamento)}
										/>
									))}
								</ul>
							)}
						</section>

						{anteriores.length > 0 && (
							<section>
								<h2 className="text-lg font-semibold text-cor-fonte-primaria">Histórico</h2>
								<ul className="mt-3 grid gap-3 sm:grid-cols-2">
									{anteriores.map((agendamento) => (
										<CartaoAgendamento key={agendamento.id} agendamento={agendamento} />
									))}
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
