import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarCheck, UserPlus, Users } from 'lucide-react';
import { Botao } from '../../../components/Botao';
import { PainelLateral } from '../../../components/PainelLateral';
import { dataLocal, formatarDataPorExtenso, formatarHora } from '../../../lib/datas';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { apenasDigitos, formatarTelefone, telefoneValido } from '../../../lib/telefone';
import { usarClientes } from '../../clientes/hooks/usarClientes';
import { CampoConfiguracao } from '../../organizacoes/componentes/CartaoConfiguracao';
import { formatarDuracao, formatarPrecoCentavos } from '../../servicos/formatadores';
import { usarServicos } from '../../servicos/hooks/usarServicos';
import { usarAgendaEmpresa } from '../hooks/usarAgendamentos';
import { SeletorHorario } from './SeletorHorario';

interface PropriedadesFormularioAgendamento {
	aberto: boolean;
	aoFechar: () => void;
	/** Cliente já escolhido (ex.: aberto a partir da ficha). */
	idClienteInicial?: number | null;
	dataInicial?: string;
	aoAgendar?: (data: string) => void;
}

const ID_FORMULARIO = 'formulario-agendamento';
const CLASSE_SELECT =
	'mt-2 h-11 w-full rounded-lg border border-cor-borda bg-cor-fundo px-3 text-[13px] text-cor-fonte-primaria transition-colors focus-visible:border-cor-primaria focus-visible:bg-cor-superficie focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/25';

/** Agendamento feito pela empresa (telefone ou balcão) — RF05 da spec 005. */
export function FormularioAgendamento({
	aberto,
	aoFechar,
	idClienteInicial = null,
	dataInicial,
	aoAgendar,
}: PropriedadesFormularioAgendamento) {
	const { clientes, criar: criarCliente } = usarClientes(aberto);
	const { servicos } = usarServicos(aberto);
	const { agendar } = usarAgendaEmpresa(dataLocal(), false);

	const [idCliente, definirIdCliente] = useState<string>('');
	const [clienteNovo, definirClienteNovo] = useState(false);
	const [nomeNovo, definirNomeNovo] = useState('');
	const [telefoneNovo, definirTelefoneNovo] = useState('');
	const [idServico, definirIdServico] = useState<string>('');
	const [data, definirData] = useState(dataInicial ?? dataLocal());
	const [horario, definirHorario] = useState<string | null>(null);
	const [observacoes, definirObservacoes] = useState('');

	const servicosAtivos = useMemo(() => servicos.filter((servico) => servico.ativo), [servicos]);
	const servicoEscolhido = servicosAtivos.find((servico) => String(servico.id) === idServico);
	const salvando = agendar.isPending || criarCliente.isPending;

	useEffect(() => {
		if (!aberto) return;
		definirIdCliente(idClienteInicial ? String(idClienteInicial) : '');
		definirClienteNovo(false);
		definirNomeNovo('');
		definirTelefoneNovo('');
		definirIdServico('');
		definirData(dataInicial && dataInicial >= dataLocal() ? dataInicial : dataLocal());
		definirHorario(null);
		definirObservacoes('');
	}, [aberto, idClienteInicial, dataInicial]);

	async function confirmar(evento: FormEvent<HTMLFormElement>): Promise<void> {
		evento.preventDefault();
		if (salvando) return;

		if (clienteNovo) {
			if (nomeNovo.trim().length < 2) {
				notificar.erro('Informe o nome do cliente.');
				return;
			}
			if (!telefoneValido(telefoneNovo)) {
				notificar.erro('Informe o telefone do cliente com DDD.');
				return;
			}
		} else if (!idCliente) {
			notificar.erro('Escolha o cliente.');
			return;
		}
		if (!servicoEscolhido) {
			notificar.erro('Escolha o serviço.');
			return;
		}
		if (!horario) {
			notificar.erro('Escolha um horário livre.');
			return;
		}

		try {
			let id = Number(idCliente);
			if (clienteNovo) {
				const criado = await criarCliente.mutateAsync({
					nome: nomeNovo.trim(),
					telefone: apenasDigitos(telefoneNovo),
					email: null,
					observacoes: null,
				});
				id = criado.id;
				// Se o agendamento falhar, o cliente já fica selecionado para nova tentativa.
				definirClienteNovo(false);
				definirIdCliente(String(criado.id));
			}

			await agendar.mutateAsync({
				idCliente: id,
				idServico: servicoEscolhido.id,
				dataHoraInicio: horario,
				observacoes: observacoes.trim() || null,
			});
			notificar.sucesso({
				titulo: 'Agendamento confirmado',
				mensagem: `${formatarDataPorExtenso(data)}, às ${formatarHora(horario)}.`,
			});
			aoAgendar?.(data);
			aoFechar();
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
			definirHorario(null);
		}
	}

	return (
		<PainelLateral
			aberto={aberto}
			aoFechar={aoFechar}
			largura="larga"
			contexto="Agenda"
			titulo="Novo agendamento"
			descricao="Para clientes que marcam por telefone ou no balcão. Já entra confirmado."
			rodape={
				<>
					<Botao variante="outline" onClick={aoFechar} disabled={salvando}>
						Voltar
					</Botao>
					<Botao
						type="submit"
						form={ID_FORMULARIO}
						variante="primario"
						iconeEsquerda={CalendarCheck}
						carregando={salvando}
						className="flex-1"
					>
						{salvando
							? 'Agendando...'
							: horario
								? `Agendar às ${formatarHora(horario)}`
								: 'Agendar'}
					</Botao>
				</>
			}
		>
			<form id={ID_FORMULARIO} onSubmit={(evento) => void confirmar(evento)} noValidate className="space-y-6">
				<section>
					<div className="flex items-center justify-between gap-2">
						<label htmlFor="agendamento-cliente" className="text-xs font-medium text-cor-fonte-primaria">
							Cliente
						</label>
						<button
							type="button"
							onClick={() => definirClienteNovo((atual) => !atual)}
							className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-cor-primaria-escura transition-colors hover:bg-cor-primaria-suave focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
						>
							{clienteNovo ? (
								<>
									<Users className="size-3.5" aria-hidden="true" /> Escolher cadastrado
								</>
							) : (
								<>
									<UserPlus className="size-3.5" aria-hidden="true" /> Cliente novo
								</>
							)}
						</button>
					</div>
					{clienteNovo ? (
						<div className="mt-2 grid gap-3 rounded-xl bg-cor-fundo p-4 sm:grid-cols-2">
							<CampoConfiguracao
								id="agendamento-cliente-nome"
								rotulo="Nome"
								compacto
								value={nomeNovo}
								onChange={(evento) => definirNomeNovo(evento.target.value)}
								placeholder="Nome do cliente"
								autoComplete="off"
								data-foco-inicial
							/>
							<CampoConfiguracao
								id="agendamento-cliente-telefone"
								rotulo="Telefone"
								type="tel"
								compacto
								tabular
								value={telefoneNovo}
								onChange={(evento) => definirTelefoneNovo(formatarTelefone(evento.target.value))}
								placeholder="(81) 99945-6789"
								autoComplete="off"
							/>
							<p className="text-[11px] text-cor-fonte-secundaria sm:col-span-2">
								O cliente entra na sua lista de clientes ao agendar.
							</p>
						</div>
					) : (
						<select
							id="agendamento-cliente"
							value={idCliente}
							onChange={(evento) => definirIdCliente(evento.target.value)}
							className={CLASSE_SELECT}
						>
							<option value="">
								{clientes.length === 0 ? 'Nenhum cliente cadastrado ainda' : 'Escolha o cliente'}
							</option>
							{clientes.map((cliente) => (
								<option key={cliente.id} value={String(cliente.id)}>
									{cliente.nome} · {formatarTelefone(cliente.telefone)}
								</option>
							))}
						</select>
					)}
				</section>

				<section>
					<label htmlFor="agendamento-servico" className="text-xs font-medium text-cor-fonte-primaria">
						Serviço
					</label>
					<select
						id="agendamento-servico"
						value={idServico}
						onChange={(evento) => {
							definirIdServico(evento.target.value);
							definirHorario(null);
						}}
						className={CLASSE_SELECT}
					>
						<option value="">
							{servicosAtivos.length === 0 ? 'Cadastre um serviço primeiro' : 'Escolha o serviço'}
						</option>
						{servicosAtivos.map((servico) => (
							<option key={servico.id} value={String(servico.id)}>
								{servico.nomeServico} · {formatarDuracao(servico.duracaoMinutos)} ·{' '}
								{formatarPrecoCentavos(servico.precoCentavos)}
							</option>
						))}
					</select>
				</section>

				<SeletorHorario
					idServico={servicoEscolhido?.id ?? null}
					data={data}
					aoMudarData={definirData}
					horario={horario}
					aoEscolherHorario={definirHorario}
					publico={false}
					dias={30}
				/>

				<div>
					<label htmlFor="agendamento-observacoes" className="block text-xs font-medium text-cor-fonte-primaria">
						Observações (opcional)
					</label>
					<textarea
						id="agendamento-observacoes"
						rows={2}
						maxLength={500}
						value={observacoes}
						onChange={(evento) => definirObservacoes(evento.target.value)}
						placeholder="Ex.: cliente pediu para chegar 10 minutos antes"
						className="mt-2 w-full rounded-lg border border-cor-borda bg-cor-fundo p-3 text-[13px] text-cor-fonte-primaria transition-colors placeholder:text-cor-fonte-secundaria focus-visible:border-cor-primaria focus-visible:bg-cor-superficie focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/25"
					/>
				</div>
			</form>
		</PainelLateral>
	);
}
