/**
 * Regras puras de disponibilidade da agenda (spec 005). Não acessam o banco,
 * para que cada regra possa ser testada isoladamente.
 *
 * Fuso: os horários da grade ("HH:MM") são horários locais da empresa. Nesta
 * versão todas as organizações usam America/Sao_Paulo (UTC−3, sem horário de
 * verão desde 2019) — ver decisão 1 da spec 005.
 */

export const DESLOCAMENTO_FUSO = '-03:00';
const DESLOCAMENTO_FUSO_MS = -3 * 60 * 60 * 1000;

/** Antecedência mínima para o cliente agendar ou cancelar (Constituição, Art. 5.1). */
export const ANTECEDENCIA_MINIMA_CLIENTE_MS = 2 * 60 * 60 * 1000;

export type StatusAgendamento = 'pendente' | 'confirmado' | 'cancelado' | 'concluido';

/** Status que ocupam vaga na agenda (Art. 5.2). */
export const STATUS_ATIVOS: StatusAgendamento[] = ['pendente', 'confirmado'];

export interface Intervalo {
	inicio: Date;
	fim: Date;
}

export interface DiaFuncionamento {
	ativo: boolean;
	horarioAbertura: string;
	horarioFechamento: string;
	inicioPausa: string | null;
	fimPausa: string | null;
}

export interface ParametrosHorarios {
	/** Data local no formato YYYY-MM-DD. */
	data: string;
	dia: DiaFuncionamento | undefined;
	duracaoServicoMinutos: number;
	passoMinutos: number;
	capacidade: number;
	bloqueios: Intervalo[];
	/** Agendamentos ativos da organização que tocam o dia. */
	ocupados: Intervalo[];
	/** Nenhum horário pode começar antes deste instante. */
	inicioMinimo: Date;
}

/** Converte data local + "HH:MM" em instante absoluto. */
export function dataHoraLocal(data: string, horario: string): Date {
	return new Date(`${data}T${horario}:00${DESLOCAMENTO_FUSO}`);
}

/** Dia da semana (0 = Domingo … 6 = Sábado) da data local. */
export function diaSemanaDe(data: string): number {
	return new Date(`${data}T12:00:00${DESLOCAMENTO_FUSO}`).getUTCDay();
}

/** Data local (YYYY-MM-DD) de um instante. */
export function dataLocalDe(instante: Date): string {
	return new Date(instante.getTime() + DESLOCAMENTO_FUSO_MS)
		.toISOString()
		.slice(0, 10);
}

/** Início e fim (exclusivo) do dia local. */
export function intervaloDoDia(data: string): Intervalo {
	const inicio = dataHoraLocal(data, '00:00');
	return { inicio, fim: new Date(inicio.getTime() + 24 * 60 * 60 * 1000) };
}

export function seSobrepoem(a: Intervalo, b: Intervalo): boolean {
	return a.inicio < b.fim && b.inicio < a.fim;
}

/**
 * Maior número de agendamentos acontecendo ao mesmo tempo dentro do intervalo.
 * Intervalos são semiabertos [início, fim): quem termina às 10:00 não conflita
 * com quem começa às 10:00.
 */
export function picoSimultaneo(intervalo: Intervalo, ocupados: Intervalo[]): number {
	const eventos: Array<[number, number]> = [];

	for (const ocupado of ocupados) {
		if (!seSobrepoem(intervalo, ocupado)) {
			continue;
		}
		const inicio = Math.max(ocupado.inicio.getTime(), intervalo.inicio.getTime());
		const fim = Math.min(ocupado.fim.getTime(), intervalo.fim.getTime());
		eventos.push([inicio, 1], [fim, -1]);
	}

	// Em empate, encerramentos (-1) vêm antes de inícios (+1).
	eventos.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

	let atual = 0;
	let pico = 0;
	for (const [, delta] of eventos) {
		atual += delta;
		pico = Math.max(pico, atual);
	}

	return pico;
}

/** Horários de início livres para o serviço na data (RF01 da spec 005). */
export function gerarHorariosLivres(parametros: ParametrosHorarios): Date[] {
	const { data, dia } = parametros;
	if (!dia?.ativo) {
		return [];
	}

	const abertura = dataHoraLocal(data, dia.horarioAbertura);
	const fechamento = dataHoraLocal(data, dia.horarioFechamento);
	const pausa =
		dia.inicioPausa && dia.fimPausa
			? {
					inicio: dataHoraLocal(data, dia.inicioPausa),
					fim: dataHoraLocal(data, dia.fimPausa),
				}
			: null;
	const duracaoMs = parametros.duracaoServicoMinutos * 60 * 1000;
	const passoMs = Math.max(parametros.passoMinutos, 5) * 60 * 1000;
	const livres: Date[] = [];

	for (
		let inicioMs = abertura.getTime();
		inicioMs + duracaoMs <= fechamento.getTime();
		inicioMs += passoMs
	) {
		const candidato: Intervalo = {
			inicio: new Date(inicioMs),
			fim: new Date(inicioMs + duracaoMs),
		};

		if (candidato.inicio < parametros.inicioMinimo) continue;
		if (pausa && seSobrepoem(candidato, pausa)) continue;
		if (parametros.bloqueios.some((bloqueio) => seSobrepoem(candidato, bloqueio))) {
			continue;
		}
		if (picoSimultaneo(candidato, parametros.ocupados) >= parametros.capacidade) {
			continue;
		}

		livres.push(candidato.inicio);
	}

	return livres;
}

const TRANSICOES: Record<StatusAgendamento, StatusAgendamento[]> = {
	pendente: ['confirmado', 'cancelado'],
	confirmado: ['concluido', 'cancelado'],
	concluido: [],
	cancelado: [],
};

/** Fluxo de status permitido à empresa (RF06 da spec 005). */
export function transicaoPermitida(
	atual: StatusAgendamento,
	nova: StatusAgendamento,
): boolean {
	return TRANSICOES[atual].includes(nova);
}
