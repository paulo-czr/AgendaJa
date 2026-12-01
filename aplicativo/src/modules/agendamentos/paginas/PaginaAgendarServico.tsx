import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CalendarCheck, CircleCheck, Clock, MapPin } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { Botao } from '../../../components/Botao';
import { dataLocal, formatarDataPorExtenso, formatarHora } from '../../../lib/datas';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { formatarDuracao, formatarPrecoCentavos } from '../../servicos/formatadores';
import { usarVitrinePublica } from '../../servicos/hooks/usarServicos';
import { CabecalhoCliente } from '../componentes/CabecalhoCliente';
import { SeletorHorario } from '../componentes/SeletorHorario';
import { usarMeusAgendamentos } from '../hooks/usarAgendamentos';
import type { AgendamentoCliente } from '../servicos/agendamentosServico';

/** Agendamento pelo cliente a partir da vitrine (spec 005, RF02). */
export function PaginaAgendarServico() {
	const parametros = useParams();
	const idOrganizacao = Number(parametros.idOrganizacao);
	const idServico = Number(parametros.idServico);
	const { data: vitrine, isPending, error } = usarVitrinePublica(idOrganizacao);
	const { agendar } = usarMeusAgendamentos();

	const [data, definirData] = useState(dataLocal());
	const [horario, definirHorario] = useState<string | null>(null);
	const [observacoes, definirObservacoes] = useState('');
	const [confirmado, definirConfirmado] = useState<AgendamentoCliente | null>(null);

	const servico = vitrine?.servicos.find((item) => item.id === idServico);
	const linkVitrine = `/vitrine/${idOrganizacao}`;

	async function confirmar(evento: FormEvent<HTMLFormElement>): Promise<void> {
		evento.preventDefault();
		if (!servico || !horario || agendar.isPending) return;

		try {
			const criado = await agendar.mutateAsync({
				idServico: servico.id,
				dataHoraInicio: horario,
				observacoes: observacoes.trim() || null,
			});
			definirConfirmado(criado);
			window.scrollTo({ top: 0 });
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
			definirHorario(null);
		}
	}

	if (isPending) {
		return (
			<div className="min-h-screen bg-cor-fundo">
				<CabecalhoCliente />
				<main className="mx-auto max-w-5xl space-y-4 px-5 py-8 sm:px-8" aria-busy="true">
					<div className="h-28 animate-pulse rounded-2xl bg-cor-superficie" />
					<div className="h-72 animate-pulse rounded-2xl bg-cor-superficie" />
				</main>
			</div>
		);
	}

	if (error || !vitrine || !servico) {
		return (
			<div className="min-h-screen bg-cor-fundo">
				<CabecalhoCliente />
				<main className="mx-auto max-w-md px-5 py-16 text-center">
					<h1 className="text-lg font-semibold text-cor-fonte-primaria">Serviço indisponível</h1>
					<p className="mt-2 text-sm text-cor-fonte-secundaria">
						{error
							? obterMensagemErro(error)
							: 'Este serviço não está mais disponível para agendamento.'}
					</p>
					<Link
						to={Number.isInteger(idOrganizacao) ? linkVitrine : '/'}
						className="mt-6 inline-flex h-10 items-center gap-2 rounded-lg bg-cor-primaria px-4 text-[13px] font-semibold text-cor-secundaria"
					>
						<ArrowLeft className="size-4" aria-hidden="true" /> Ver outros serviços
					</Link>
				</main>
			</div>
		);
	}

	const { organizacao } = vitrine;

	if (confirmado) {
		return (
			<div className="min-h-screen bg-cor-fundo">
				<CabecalhoCliente />
				<main className="mx-auto max-w-lg px-5 py-12 sm:px-8">
					<motion.section
						initial={{ opacity: 0, y: 12 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
						className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-6 text-center shadow-sutil sm:p-8"
						role="status"
					>
						<CircleCheck className="mx-auto size-12 text-cor-primaria" strokeWidth={1.5} aria-hidden="true" />
						<h1 className="mt-4 text-2xl font-bold text-cor-fonte-primaria">Pedido enviado!</h1>
						<p className="mt-2 text-sm text-cor-fonte-secundaria">
							{organizacao.nomeFantasia} vai confirmar seu horário. Você acompanha tudo em
							Meus agendamentos.
						</p>
						<dl className="mt-6 space-y-2 rounded-xl bg-cor-fundo p-4 text-left text-[13px]">
							<div className="flex justify-between gap-3">
								<dt className="text-cor-fonte-secundaria">Serviço</dt>
								<dd className="text-right font-medium text-cor-fonte-primaria">{confirmado.servico.nome}</dd>
							</div>
							<div className="flex justify-between gap-3">
								<dt className="text-cor-fonte-secundaria">Quando</dt>
								<dd className="text-right font-medium text-cor-fonte-primaria">
									{formatarDataPorExtenso(dataLocal(new Date(confirmado.dataHoraInicio)))}, às{' '}
									{formatarHora(confirmado.dataHoraInicio)}
								</dd>
							</div>
							<div className="flex justify-between gap-3">
								<dt className="text-cor-fonte-secundaria">Valor</dt>
								<dd className="font-medium text-cor-fonte-primaria tabular-nums">
									{formatarPrecoCentavos(confirmado.servico.precoCentavos)}
								</dd>
							</div>
						</dl>
						<div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
							<Link
								to="/meus-agendamentos"
								className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-cor-primaria px-4 text-[13px] font-semibold text-cor-secundaria transition-colors hover:bg-cor-primaria-hover"
							>
								<CalendarCheck className="size-4" aria-hidden="true" /> Meus agendamentos
							</Link>
							<Link
								to={linkVitrine}
								className="inline-flex h-11 flex-1 items-center justify-center rounded-lg border border-cor-borda px-4 text-[13px] font-medium text-cor-fonte-primaria transition-colors hover:bg-cor-fundo"
							>
								Voltar à vitrine
							</Link>
						</div>
					</motion.section>
				</main>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-cor-fundo">
			<CabecalhoCliente>
				<Link
					to={linkVitrine}
					className="inline-flex items-center gap-1.5 text-xs font-medium text-cor-fonte-invertida-suave transition-colors hover:text-cor-fonte-invertida"
				>
					<ArrowLeft className="size-3.5" aria-hidden="true" /> {organizacao.nomeFantasia}
				</Link>
				<h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Agendar {servico.nomeServico}</h1>
				<div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-cor-fonte-invertida-suave">
					<span className="inline-flex items-center gap-1.5 tabular-nums">
						<Clock className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
						{formatarDuracao(servico.duracaoMinutos)} · {formatarPrecoCentavos(servico.precoCentavos)}
					</span>
					{organizacao.endereco && (
						<span className="inline-flex items-center gap-1.5">
							<MapPin className="size-3.5" strokeWidth={1.5} aria-hidden="true" />
							{organizacao.endereco}
						</span>
					)}
				</div>
			</CabecalhoCliente>

			<main
				id="conteudo-principal"
				className="mx-auto max-w-5xl scroll-mt-20 px-5 pb-16 pt-6 sm:px-8"
			>
				<form
					onSubmit={(evento) => void confirmar(evento)}
					className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start"
				>
					<section className="min-w-0 rounded-2xl border border-cor-borda/80 bg-cor-superficie p-5 shadow-sutil sm:p-6">
						<h2 className="text-base font-semibold text-cor-fonte-primaria">Escolha dia e horário</h2>
						<p className="mt-1 text-xs text-cor-fonte-secundaria">
							Mostramos só os horários livres, com pelo menos 2 horas de antecedência.
						</p>
						<div className="mt-5">
							<SeletorHorario
								idServico={servico.id}
								data={data}
								aoMudarData={definirData}
								horario={horario}
								aoEscolherHorario={definirHorario}
								publico
							/>
						</div>
						<div className="mt-5">
							<label htmlFor="agendar-observacoes" className="block text-xs font-medium text-cor-fonte-primaria">
								Recado para a empresa (opcional)
							</label>
							<textarea
								id="agendar-observacoes"
								rows={2}
								maxLength={500}
								value={observacoes}
								onChange={(evento) => definirObservacoes(evento.target.value)}
								placeholder="Ex.: é minha primeira vez"
								className="mt-2 w-full rounded-lg border border-cor-borda bg-cor-fundo p-3 text-[13px] text-cor-fonte-primaria transition-colors placeholder:text-cor-fonte-secundaria focus-visible:border-cor-primaria focus-visible:bg-cor-superficie focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/25"
							/>
						</div>
					</section>

					<aside className="rounded-2xl bg-cor-secundaria p-5 text-cor-fonte-invertida lg:sticky lg:top-24">
						<p className="text-xs text-cor-fonte-invertida-suave">Seu agendamento</p>
						<p className="mt-2 text-lg font-semibold">{servico.nomeServico}</p>
						<p className="mt-1 text-sm text-cor-fonte-invertida-suave" aria-live="polite">
							{horario
								? `${formatarDataPorExtenso(data)}, às ${formatarHora(horario)}`
								: 'Escolha um horário ao lado'}
						</p>
						<p className="mt-4 text-2xl font-semibold tabular-nums">
							{formatarPrecoCentavos(servico.precoCentavos)}
						</p>
						<Botao
							type="submit"
							variante="primario"
							larguraTotal
							carregando={agendar.isPending}
							disabled={!horario}
							iconeEsquerda={CalendarCheck}
							className="mt-5 h-11"
						>
							{agendar.isPending ? 'Enviando...' : 'Confirmar agendamento'}
						</Botao>
						<p className="mt-3 text-[11px] leading-4 text-cor-fonte-invertida-suave">
							A empresa confirma o horário. Você pode cancelar até 2 horas antes.
						</p>
					</aside>
				</form>
			</main>
		</div>
	);
}
