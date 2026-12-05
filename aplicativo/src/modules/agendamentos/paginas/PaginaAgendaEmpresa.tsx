import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Filter, Plus } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Botao } from '../../../components/Botao';
import { DialogoConfirmacao } from '../../../components/DialogoConfirmacao';
import { LayoutPainel } from '../../../components/LayoutPainel';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
} from '../../../components/ui/select';
import {
	dataLocal,
	formatarDataPorExtenso,
	formatarHora,
	partesDoDia,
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
import { FormularioAgendamento } from '../componentes/FormularioAgendamento';
import { LinhaDoTempoAgenda } from '../componentes/LinhaDoTempoAgenda';
import { ModalConfirmarRelatorioPosConclusao } from '../componentes/ModalConfirmarRelatorioPosConclusao';
import { PainelAgendamentosFuturos } from '../componentes/PainelAgendamentosFuturos';
import {
	usarAgendaEmpresa,
	usarAgendamentosFuturos,
} from '../hooks/usarAgendamentos';
import type {
	AgendamentoEmpresa,
	StatusAgendamento,
} from '../servicos/agendamentosServico';

const DATA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;
type FiltroStatus = 'todos' | StatusAgendamento;

function rotuloCabecalhoDia(data: string, hoje: string): string {
	if (data === hoje) return 'Hoje';
	if (data === somarDias(hoje, 1)) return 'Amanhã';
	if (data === somarDias(hoje, -1)) return 'Ontem';
	return formatarDataPorExtenso(data).split(',')[0] ?? '';
}

/** Agenda do dia da empresa com linha do tempo, filtros e próximos agendamentos. */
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

	const futuros = usarAgendamentosFuturos(Boolean(organizacao));

	const [filtroStatus, definirFiltroStatus] = useState<FiltroStatus>('todos');
	const [novoAberto, definirNovoAberto] = useState(false);
	const [paraCancelar, definirParaCancelar] = useState<AgendamentoEmpresa | null>(null);
	const [paraRelatorio, definirParaRelatorio] = useState<AgendamentoEmpresa | null>(null);
	const [idFicha, definirIdFicha] = useState<number | null>(null);
	const [clienteEmEdicao, definirClienteEmEdicao] = useState<ClienteResumo | null>(null);
	const [agendarPara, definirAgendarPara] = useState<number | null>(null);

	const diasRapidos = useMemo(
		() => Array.from({ length: 7 }, (_, indice) => somarDias(hoje, indice)),
		[hoje],
	);

	const contagem = useMemo(() => {
		const por = (status: StatusAgendamento) =>
			agendamentos.filter((agendamento) => agendamento.status === status).length;
		return {
			todos: agendamentos.length,
			pendentes: por('pendente'),
			confirmados: por('confirmado'),
			concluidos: por('concluido'),
			cancelados: por('cancelado'),
		};
	}, [agendamentos]);

	const agendamentosFiltrados = useMemo(() => {
		if (filtroStatus === 'todos') return agendamentos;
		return agendamentos.filter((agendamento) => agendamento.status === filtroStatus);
	}, [agendamentos, filtroStatus]);

	const filtrosResumo: Array<{
		chave: FiltroStatus;
		rotulo: string;
		valor: number;
		alerta?: boolean;
	}> = [
			{ chave: 'todos', rotulo: 'Todos deste dia', valor: contagem.todos },
			{
				chave: 'pendente',
				rotulo: 'Aguardando confirmação',
				valor: contagem.pendentes,
				alerta: contagem.pendentes > 0,
			},
			{ chave: 'confirmado', rotulo: 'Confirmados', valor: contagem.confirmados },
			{ chave: 'concluido', rotulo: 'Concluídos', valor: contagem.concluidos },
			{ chave: 'cancelado', rotulo: 'Cancelados', valor: contagem.cancelados },
		];

	function irPara(novaData: string): void {
		definirFiltroStatus('todos');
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

	const mutacaoEmAndamento = alterarStatus.isPending || concluir.isPending;
	const confirmandoId =
		alterarStatus.isPending && alterarStatus.variables?.status === 'confirmado'
			? alterarStatus.variables.id
			: null;
	const concluindoId = concluir.isPending ? (concluir.variables ?? null) : null;

	return (
		<MotionConfig reducedMotion="user">
			<LayoutPainel
				itemAtivo="agendamentos"
				titulo="Agendamentos"
				descricao="Acompanhe a linha do tempo do dia, filtre atendimentos e visualize os próximos 7 dias"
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
				{/* Cabeçalho de navegação por data, faixa semanal e filtros de status */}
				<section
					aria-label="Navegação e resumo do dia"
					className="mb-6 rounded-2xl border border-cor-borda/80 bg-cor-superficie p-4 shadow-sutil sm:p-5"
				>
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
									{rotuloCabecalhoDia(data, hoje)}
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
								className="h-9 rounded-lg border border-cor-borda bg-cor-fundo px-2.5 text-xs text-cor-fonte-primaria focus-visible:border-cor-primaria focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/25"
							/>
							<Select
								value={filtroStatus}
								onValueChange={(valor) => definirFiltroStatus(valor as FiltroStatus)}
							>
								<SelectTrigger
									variante="icone"
									aria-label="Filtrar agendamentos por status"
									title="Filtrar por status"
									className={`relative ${filtroStatus !== 'todos'
										? 'border-cor-primaria bg-cor-primaria-suave/60 text-cor-primaria-escura'
										: ''
										}`}
								>
									{filtroStatus !== 'todos' && (
										<span
											className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-cor-primaria"
											aria-hidden="true"
										/>
									)}
								</SelectTrigger>
								<SelectContent align="end">
									{filtrosResumo.map((item) => (
										<SelectItem key={item.chave} value={item.chave}>
											<span className="flex w-full items-center justify-between gap-4">
												<span>{item.rotulo}</span>
												<span className="tabular-nums text-cor-fonte-secundaria">
													{item.valor}
												</span>
											</span>
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					{/* Faixa rápida dos próximos 7 dias */}
					<div
						className="mt-4 flex gap-2 overflow-x-auto pb-1"
						role="group"
						aria-label="Atalho para os próximos dias"
					>
						{diasRapidos.map((diaItem) => {
							const { semana, dia, mes } = partesDoDia(diaItem);
							const selecionado = diaItem === data;
							const etiqueta =
								diaItem === hoje
									? 'Hoje'
									: diaItem === somarDias(hoje, 1)
										? 'Amanhã'
										: semana;
							return (
								<button
									key={diaItem}
									type="button"
									aria-pressed={selecionado}
									onClick={() => irPara(diaItem)}
									className={`flex min-w-[72px] shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria ${selecionado
										? 'border-cor-secundaria bg-cor-secundaria text-cor-fonte-invertida'
										: 'border-cor-borda/80 bg-cor-fundo/60 text-cor-fonte-primaria hover:bg-cor-fundo'
										}`}
								>
									<span
										className={`text-[11px] font-medium capitalize ${selecionado ? 'text-cor-fonte-invertida/80' : 'text-cor-fonte-secundaria'
											}`}
									>
										{etiqueta}
									</span>
									<span className="mt-0.5 text-sm font-semibold tabular-nums">
										{dia}{' '}
										<span className="text-[11px] font-normal capitalize">{mes}</span>
									</span>
								</button>
							);
						})}
					</div>

				</section>

				{/* Conteúdo principal em duas colunas no desktop */}
				<div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start xl:grid-cols-[minmax(0,1fr)_372px]">
					<div className="min-w-0">
						{erro ? (
							<div
								className="rounded-2xl border border-cor-perigo/20 bg-cor-superficie p-6 text-sm text-cor-perigo"
								role="alert"
							>
								<p className="font-semibold">Não foi possível carregar a agenda</p>
								<p className="mt-1 text-xs text-cor-fonte-secundaria">
									{obterMensagemErro(erro)}
								</p>
								<Botao
									variante="outline"
									tamanho="pequeno"
									className="mt-3"
									onClick={() => void recarregar()}
								>
									Tentar novamente
								</Botao>
							</div>
						) : carregando ? (
							<div className="space-y-3" aria-busy="true" aria-label="Carregando agenda do dia">
								{[0, 1, 2].map((linha) => (
									<div
										key={linha}
										className="h-24 animate-pulse rounded-2xl bg-cor-superficie"
									/>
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
								<Botao
									variante="primario"
									iconeEsquerda={Plus}
									onClick={() => definirNovoAberto(true)}
									className="mt-5 h-11"
								>
									Novo agendamento
								</Botao>
							</section>
						) : agendamentosFiltrados.length === 0 ? (
							<section className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-8 text-center shadow-sutil">
								<h2 className="text-base font-semibold text-cor-fonte-primaria">
									Nenhum agendamento com este status
								</h2>
								<p className="mx-auto mt-1.5 max-w-md text-xs leading-5 text-cor-fonte-secundaria">
									Existem {agendamentos.length}{' '}
									{agendamentos.length === 1 ? 'agendamento' : 'agendamentos'} neste dia em
									outros status.
								</p>
								<Botao
									variante="outline"
									tamanho="pequeno"
									className="mt-4"
									onClick={() => definirFiltroStatus('todos')}
								>
									Mostrar todos do dia
								</Botao>
							</section>
						) : (
							<LinhaDoTempoAgenda
								agendamentos={agendamentosFiltrados}
								eHoje={data === hoje}
								atualizando={atualizando}
								concluindoId={concluindoId}
								desabilitarAcoes={mutacaoEmAndamento}
								aoAbrirFichaCliente={definirIdFicha}
								aoConfirmar={(agendamento) => void mudarStatus(agendamento, 'confirmado')}
								aoConcluir={(agendamento) => void concluirAtendimento(agendamento)}
								aoSolicitarCancelamento={definirParaCancelar}
							/>
						)}
					</div>

					<PainelAgendamentosFuturos
						agendamentos={futuros.agendamentos}
						carregando={futuros.carregando}
						atualizando={futuros.atualizando}
						erro={futuros.erro}
						dataSelecionada={data}
						confirmandoId={confirmandoId}
						desabilitarAcoes={mutacaoEmAndamento}
						aoRecarregar={() => void futuros.recarregar()}
						aoSelecionarDia={irPara}
						aoConfirmar={(agendamento) => void mudarStatus(agendamento, 'confirmado')}
						aoNovoAgendamento={() => definirNovoAberto(true)}
					/>
				</div>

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
		</MotionConfig>
	);
}
