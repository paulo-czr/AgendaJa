import { useMemo } from 'react';
import { CalendarX2 } from 'lucide-react';
import { Botao } from '../../../components/Botao';
import { dataLocal, formatarHora, partesDoDia, somarDias } from '../../../lib/datas';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { usarHorariosLivres } from '../hooks/usarAgendamentos';

interface PropriedadesSeletorHorario {
	idServico: number | null;
	data: string;
	aoMudarData: (data: string) => void;
	horario: string | null;
	aoEscolherHorario: (horario: string | null) => void;
	/** Regras do cliente (2 h de antecedência) ou da empresa. */
	publico: boolean;
	/** Quantos dias, a partir de hoje, aparecem na faixa. */
	dias?: number;
}

const PERIODOS = [
	{ nome: 'Manhã', ate: 12 },
	{ nome: 'Tarde', ate: 18 },
	{ nome: 'Noite', ate: 24 },
];

/**
 * Escolha de dia (faixa rolável) e horário livre (grade por período),
 * compartilhada pelo agendamento da empresa e pelo da vitrine.
 */
export function SeletorHorario({
	idServico,
	data,
	aoMudarData,
	horario,
	aoEscolherHorario,
	publico,
	dias = 14,
}: PropriedadesSeletorHorario) {
	const hoje = dataLocal();
	const faixa = useMemo(
		() => Array.from({ length: dias }, (_valor, indice) => somarDias(hoje, indice)),
		[hoje, dias],
	);
	const consulta = usarHorariosLivres(idServico, data, publico);
	const horarios = consulta.data?.horarios ?? [];

	const grupos = PERIODOS.map((periodo, indice) => {
		const inicio = indice === 0 ? 0 : PERIODOS[indice - 1].ate;
		return {
			nome: periodo.nome,
			horarios: horarios.filter((item) => {
				const hora = Number(formatarHora(item).slice(0, 2));
				return hora >= inicio && hora < periodo.ate;
			}),
		};
	}).filter((grupo) => grupo.horarios.length > 0);

	return (
		<div className="space-y-5">
			{/* min-w-0: o fieldset tem min-width: min-content por padrão e esticaria a página. */}
			<fieldset className="min-w-0">
				<legend className="text-xs font-medium text-cor-fonte-primaria">Dia</legend>
				<div
					className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-2 [scrollbar-width:thin]"
					role="radiogroup"
					aria-label="Escolha o dia"
				>
					{faixa.map((dia) => {
						const partes = partesDoDia(dia);
						const ativo = dia === data;
						return (
							<button
								key={dia}
								type="button"
								role="radio"
								aria-checked={ativo}
								aria-label={`${partes.semana}, ${partes.dia} de ${partes.mes}`}
								onClick={() => {
									aoMudarData(dia);
									aoEscolherHorario(null);
								}}
								className={`flex h-[68px] w-14 shrink-0 flex-col items-center justify-center rounded-xl text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria ${
									ativo
										? 'bg-cor-secundaria text-cor-fonte-invertida'
										: 'bg-cor-fundo text-cor-fonte-primaria hover:bg-cor-superficie-neutra'
								}`}
							>
								<span className={`text-[11px] capitalize ${ativo ? 'text-cor-primaria' : 'text-cor-fonte-secundaria'}`}>
									{dia === hoje ? 'hoje' : partes.semana}
								</span>
								<span className="text-base font-semibold tabular-nums">{partes.dia}</span>
								<span className={`text-[10px] ${ativo ? 'text-cor-fonte-invertida-suave' : 'text-cor-fonte-secundaria'}`}>
									{partes.mes}
								</span>
							</button>
						);
					})}
				</div>
			</fieldset>

			<fieldset className="min-w-0">
				<legend className="text-xs font-medium text-cor-fonte-primaria">Horário</legend>
				{!idServico ? (
					<p className="mt-2 rounded-xl bg-cor-fundo px-4 py-5 text-center text-xs text-cor-fonte-secundaria">
						Escolha o serviço para ver os horários livres.
					</p>
				) : consulta.isPending ? (
					<div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5" aria-busy="true">
						{Array.from({ length: 10 }, (_valor, indice) => (
							<div key={indice} className="h-10 animate-pulse rounded-lg bg-cor-fundo" />
						))}
					</div>
				) : consulta.isError ? (
					<div className="mt-2 rounded-xl bg-cor-perigo-fundo px-4 py-4 text-xs text-cor-perigo" role="alert">
						<p>{obterMensagemErro(consulta.error)}</p>
						<Botao
							variante="outline"
							tamanho="pequeno"
							className="mt-3"
							onClick={() => void consulta.refetch()}
						>
							Tentar novamente
						</Botao>
					</div>
				) : grupos.length === 0 ? (
					<div className="mt-2 flex flex-col items-center gap-2 rounded-xl bg-cor-fundo px-4 py-6 text-center">
						<CalendarX2 className="size-5 text-cor-fonte-secundaria" strokeWidth={1.5} aria-hidden="true" />
						<p className="text-xs font-medium text-cor-fonte-primaria">
							Nenhum horário livre neste dia
						</p>
						<p className="text-[11px] text-cor-fonte-secundaria">
							A empresa pode estar fechada ou com a agenda cheia. Experimente outro dia.
						</p>
					</div>
				) : (
					<div className="mt-2 space-y-4" role="radiogroup" aria-label="Escolha o horário">
						{grupos.map((grupo) => (
							<div key={grupo.nome}>
								<p className="text-[11px] font-medium text-cor-fonte-secundaria">{grupo.nome}</p>
								<div className="mt-1.5 grid grid-cols-4 gap-2 sm:grid-cols-5">
									{grupo.horarios.map((item) => {
										const ativo = item === horario;
										return (
											<button
												key={item}
												type="button"
												role="radio"
												aria-checked={ativo}
												onClick={() => aoEscolherHorario(item)}
												className={`h-10 rounded-lg text-[13px] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria ${
													ativo
														? 'bg-cor-primaria text-cor-secundaria'
														: 'border border-cor-borda bg-cor-superficie text-cor-fonte-primaria hover:border-cor-primaria hover:bg-cor-primaria-suave'
												}`}
											>
												{formatarHora(item)}
											</button>
										);
									})}
								</div>
							</div>
						))}
					</div>
				)}
			</fieldset>
		</div>
	);
}
