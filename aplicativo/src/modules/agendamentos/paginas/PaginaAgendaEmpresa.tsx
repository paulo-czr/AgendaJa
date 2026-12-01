import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
	Check,
	CheckCircle2,
	ChevronLeft,
	ChevronRight,
	Plus,
	StickyNote,
	X,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AvatarIniciais } from '../../../components/AvatarIniciais';
import { Botao } from '../../../components/Botao';
import { DialogoConfirmacao } from '../../../components/DialogoConfirmacao';
import { LayoutPainel } from '../../../components/LayoutPainel';
import {
	dataLocal,
	formatarDataPorExtenso,
	formatarHora,
	somarDias,
} from '../../../lib/datas';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { formatarTelefone } from '../../../lib/telefone';
import { usarAutenticacao } from '../../autenticacao/hooks/usarAutenticacao';
import { FichaCliente } from '../../clientes/componentes/FichaCliente';
import { FormularioCliente } from '../../clientes/componentes/FormularioCliente';
import type { ClienteResumo } from '../../clientes/servicos/clientesServico';
import { usarOrganizacao } from '../../organizacoes/hooks/usarOrganizacao';
import { EtiquetaStatus } from '../componentes/EtiquetaStatus';
import { FormularioAgendamento } from '../componentes/FormularioAgendamento';
import { ModalConfirmarRelatorioPosConclusao } from '../componentes/ModalConfirmarRelatorioPosConclusao';
import { usarAgendaEmpresa } from '../hooks/usarAgendamentos';
import type { AgendamentoEmpresa } from '../servicos/agendamentosServico';

const DATA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;

/** Agenda do dia da empresa (spec 005, RF04 a RF06). */
export function PaginaAgendaEmpresa() {
	const { sair } = usarAutenticacao();
	const navegar = useNavigate();
	const { organizacao } = usarOrganizacao();
	const [parametros, definirParametros] = useSearchParams();
	const hoje = dataLocal();
	const dataParametro = parametros.get('data') ?? '';
	const data = DATA_VALIDA.test(dataParametro) ? dataParametro : hoje;

	const {
		agendamentos,
		carregando,
		atualizando,
		erro,
		recarregar,
		alterarStatus,
		concluir,
	} = usarAgendaEmpresa(data, Boolean(organizacao));

	const [novoAberto, definirNovoAberto] = useState(false);
	const [paraCancelar, definirParaCancelar] = useState<AgendamentoEmpresa | null>(null);
	const [paraRelatorio, definirParaRelatorio] = useState<AgendamentoEmpresa | null>(null);
	const [idFicha, definirIdFicha] = useState<number | null>(null);
	const [clienteEmEdicao, definirClienteEmEdicao] = useState<ClienteResumo | null>(null);
	const [agendarPara, definirAgendarPara] = useState<number | null>(null);

	const contagem = useMemo(() => {
		const por = (status: AgendamentoEmpresa['status']) =>
			agendamentos.filter((agendamento) => agendamento.status === status).length;
		return {
			pendentes: por('pendente'),
			confirmados: por('confirmado'),
			concluidos: por('concluido'),
			cancelados: por('cancelado'),
		};
	}, [agendamentos]);

	function irPara(novaData: string): void {
		definirParametros(novaData === hoje ? {} : { data: novaData }, { replace: true });
	}

	async function mudarStatus(
		agendamento: AgendamentoEmpresa,
		status: 'confirmado' | 'cancelado',
	): Promise<void> {
		try {
			await alterarStatus.mutateAsync({ id: agendamento.id, status });
			const mensagens = {
				confirmado: 'Agendamento confirmado',
				cancelado: 'Agendamento cancelado',
			};
			notificar.sucesso({
				titulo: mensagens[status],
				mensagem: `${agendamento.cliente.nome} · ${formatarHora(agendamento.dataHoraInicio)}`,
			});
			definirParaCancelar(null);
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
		}
	}

	async function concluirAtendimento(agendamento: AgendamentoEmpresa): Promise<void> {
		try {
			const atualizado = await concluir.mutateAsync(agendamento.id);
			notificar.sucesso({
				titulo: 'Atendimento concluído',
				mensagem: `${agendamento.cliente.nome} · vaga liberada na agenda`,
			});
			if (organizacao?.exibirModalRelatorioAoConcluir !== false) {
				definirParaRelatorio(atualizado);
			}
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
		}
	}

	function encerrarSessao(): void {
		sair.mutate(undefined, { onSuccess: () => navegar('/entrar', { replace: true }) });
	}

	return (
		<LayoutPainel
			itemAtivo="agendamentos"
			titulo="Agendamentos"
			descricao="Acompanhe o dia, confirme pedidos e marque horários para seus clientes"
			empresa={{
				nome: organizacao?.nomeFantasia ?? 'Sua empresa',
				detalhe: organizacao?.endereco || 'Endereço não informado',
			}}
			acao={
				<Botao
					variante="primario"
					iconeEsquerda={Plus}
					onClick={() => definirNovoAberto(true)}
					className="h-11 lg:mt-1.5"
				>
					Novo agendamento
				</Botao>
			}
			aoSair={encerrarSessao}
			saindo={sair.isPending}
		>
			<section className="mb-6 rounded-2xl border border-cor-borda/80 bg-cor-superficie p-4 shadow-sutil sm:p-5">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={() => irPara(somarDias(data, -1))}
							aria-label="Dia anterior"
							className="grid size-10 place-items-center rounded-lg border border-cor-borda text-cor-fonte-primaria transition-colors hover:bg-cor-fundo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
						>
							<ChevronLeft className="size-4" aria-hidden="true" />
						</button>
						<button
							type="button"
							onClick={() => irPara(somarDias(data, 1))}
							aria-label="Próximo dia"
							className="grid size-10 place-items-center rounded-lg border border-cor-borda text-cor-fonte-primaria transition-colors hover:bg-cor-fundo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
						>
							<ChevronRight className="size-4" aria-hidden="true" />
						</button>
						<div className="ml-1">
							<p className="text-base font-semibold text-cor-fonte-primaria" aria-live="polite">
								{data === hoje ? 'Hoje' : formatarDataPorExtenso(data).split(',')[0]}
							</p>
							<p className="text-xs text-cor-fonte-secundaria">
								{formatarDataPorExtenso(data).split(', ')[1]}
							</p>
						</div>
					</div>
					<div className="flex items-center gap-2">
						{data !== hoje && (
							<Botao variante="outline" tamanho="pequeno" onClick={() => irPara(hoje)}>
								Hoje
							</Botao>
						)}
						<label className="sr-only" htmlFor="agenda-data">
							Ir para a data
						</label>
						<input
							id="agenda-data"
							type="date"
							value={data}
							onChange={(evento) => evento.target.value && irPara(evento.target.value)}
							className="h-8 rounded-lg border border-cor-borda bg-cor-fundo px-2.5 text-xs text-cor-fonte-primaria focus-visible:border-cor-primaria focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/25"
						/>
					</div>
				</div>

				<dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
					{[
						{ rotulo: 'Aguardando confirmação', valor: contagem.pendentes, destaque: contagem.pendentes > 0 },
						{ rotulo: 'Confirmados', valor: contagem.confirmados, destaque: false },
						{ rotulo: 'Concluídos', valor: contagem.concluidos, destaque: false },
						{ rotulo: 'Cancelados', valor: contagem.cancelados, destaque: false },
					].map((item) => (
						<div
							key={item.rotulo}
							className={`rounded-xl px-3.5 py-2.5 ${item.destaque ? 'bg-cor-alerta-fundo' : 'bg-cor-fundo'}`}
						>
							<dt className={`text-[11px] ${item.destaque ? 'text-cor-alerta' : 'text-cor-fonte-secundaria'}`}>
								{item.rotulo}
							</dt>
							<dd className="text-lg font-semibold text-cor-fonte-primaria tabular-nums">{item.valor}</dd>
						</div>
					))}
				</dl>
			</section>

			{erro ? (
				<div className="rounded-2xl border border-cor-perigo/20 bg-cor-superficie p-6 text-sm text-cor-perigo" role="alert">
					<p className="font-semibold">Não foi possível carregar a agenda</p>
					<p className="mt-1 text-xs text-cor-fonte-secundaria">{obterMensagemErro(erro)}</p>
					<Botao variante="outline" tamanho="pequeno" className="mt-3" onClick={() => void recarregar()}>
						Tentar novamente
					</Botao>
				</div>
			) : carregando ? (
				<div className="space-y-3" aria-busy="true">
					{[0, 1, 2].map((linha) => (
						<div key={linha} className="h-24 animate-pulse rounded-2xl bg-cor-superficie" />
					))}
				</div>
			) : agendamentos.length === 0 ? (
				<section className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-10 text-center shadow-sutil">
					<h2 className="text-base font-semibold text-cor-fonte-primaria">
						Nenhum agendamento {data === hoje ? 'para hoje' : 'neste dia'}
					</h2>
					<p className="mx-auto mt-2 max-w-md text-xs leading-5 text-cor-fonte-secundaria">
						Os pedidos feitos pela sua vitrine aparecem aqui. Você também pode marcar
						um horário para quem ligou ou veio ao balcão.
					</p>
					<Botao variante="primario" iconeEsquerda={Plus} onClick={() => definirNovoAberto(true)} className="mt-5 h-11">
						Novo agendamento
					</Botao>
				</section>
			) : (
				<ol className={`space-y-3 transition-opacity ${atualizando ? 'opacity-70' : ''}`}>
					{agendamentos.map((agendamento, indice) => {
						const encerrado = agendamento.status === 'cancelado' || agendamento.status === 'concluido';
						return (
							<motion.li
								key={agendamento.id}
								initial={{ opacity: 0, y: 6 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.2, delay: Math.min(indice, 8) * 0.03 }}
								className={`flex flex-col gap-4 rounded-2xl border bg-cor-superficie p-4 shadow-sutil sm:flex-row sm:items-center sm:p-5 ${
									agendamento.status === 'pendente' ? 'border-cor-alerta/40' : 'border-cor-borda/80'
								} ${agendamento.status === 'cancelado' ? 'opacity-60' : ''}`}
							>
								<div className="flex shrink-0 items-baseline gap-1.5 sm:w-28 sm:flex-col sm:gap-0">
									<span className="text-lg font-semibold text-cor-fonte-primaria tabular-nums">
										{formatarHora(agendamento.dataHoraInicio)}
									</span>
									<span className="text-xs text-cor-fonte-secundaria tabular-nums">
										até {formatarHora(agendamento.dataHoraFim)}
									</span>
								</div>

								<div className="min-w-0 flex-1">
									<button
										type="button"
										onClick={() => definirIdFicha(agendamento.cliente.id)}
										className="group flex items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
									>
										<AvatarIniciais nome={agendamento.cliente.nome} />
										<span className="min-w-0">
											<span className="block truncate text-sm font-semibold text-cor-fonte-primaria group-hover:underline">
												{agendamento.cliente.nome}
											</span>
											<span className="block text-xs text-cor-fonte-secundaria">
												{agendamento.servico.nome} · {formatarTelefone(agendamento.cliente.telefone)}
											</span>
										</span>
									</button>
									{agendamento.observacoes && (
										<p className="mt-2 flex items-start gap-1.5 text-xs text-cor-fonte-secundaria">
											<StickyNote className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
											{agendamento.observacoes}
										</p>
									)}
								</div>

								<div className="flex flex-wrap items-center gap-2 sm:justify-end">
									<EtiquetaStatus status={agendamento.status} />
									{!encerrado && (
										<div className="flex items-center gap-1.5">
											{agendamento.status === 'pendente' && (
												<Botao
													variante="primario"
													tamanho="pequeno"
													iconeEsquerda={Check}
													disabled={alterarStatus.isPending || concluir.isPending}
													onClick={() => void mudarStatus(agendamento, 'confirmado')}
												>
													Confirmar
												</Botao>
											)}
											<Botao
												variante="secundario"
												tamanho="pequeno"
												iconeEsquerda={CheckCircle2}
												ocultarTextoMobile
												carregando={concluir.isPending && concluir.variables === agendamento.id}
												disabled={alterarStatus.isPending || concluir.isPending}
												onClick={() => void concluirAtendimento(agendamento)}
											>
												Concluir
											</Botao>
											<Botao
												variante="ghost"
												tamanho="pequeno"
												iconeEsquerda={X}
												ocultarTextoMobile
												disabled={alterarStatus.isPending || concluir.isPending}
												onClick={() => definirParaCancelar(agendamento)}
												aria-label={`Cancelar agendamento de ${agendamento.cliente.nome}`}
											>
												Cancelar
											</Botao>
										</div>
									)}
								</div>
							</motion.li>
						);
					})}
				</ol>
			)}

			<FormularioAgendamento
				aberto={novoAberto || agendarPara !== null}
				idClienteInicial={agendarPara}
				dataInicial={data}
				aoFechar={() => {
					definirNovoAberto(false);
					definirAgendarPara(null);
				}}
				aoAgendar={irPara}
			/>
			<FichaCliente
				idCliente={idFicha}
				aoFechar={() => definirIdFicha(null)}
				aoEditar={(cliente) => {
					definirIdFicha(null);
					definirClienteEmEdicao(cliente);
				}}
				aoAgendar={(cliente) => {
					definirIdFicha(null);
					definirAgendarPara(cliente.id);
				}}
			/>
			<FormularioCliente
				aberto={clienteEmEdicao !== null}
				cliente={clienteEmEdicao}
				aoFechar={() => definirClienteEmEdicao(null)}
			/>
			<ModalConfirmarRelatorioPosConclusao
				agendamento={paraRelatorio}
				aoFechar={() => definirParaRelatorio(null)}
			/>
			<DialogoConfirmacao
				aberto={paraCancelar !== null}
				titulo="Cancelar este agendamento?"
				textoConfirmar="Cancelar agendamento"
				textoCancelar="Manter"
				carregando={alterarStatus.isPending}
				aoConfirmar={() => paraCancelar && void mudarStatus(paraCancelar, 'cancelado')}
				aoCancelar={() => definirParaCancelar(null)}
			>
				{paraCancelar && (
					<>
						{paraCancelar.cliente.nome} · {paraCancelar.servico.nome} às{' '}
						{formatarHora(paraCancelar.dataHoraInicio)}. O horário volta a ficar livre e
						essa ação não pode ser desfeita. Avise o cliente pelo telefone{' '}
						{formatarTelefone(paraCancelar.cliente.telefone)}.
					</>
				)}
			</DialogoConfirmacao>
		</LayoutPainel>
	);
}
