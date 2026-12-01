/**
 * Datas e horários no fuso da empresa (America/Sao_Paulo, UTC−3), o mesmo
 * usado pelo servidor para montar a agenda (spec 005, decisão 1).
 */
export const FUSO_EMPRESA = 'America/Sao_Paulo';
const DESLOCAMENTO_MS = -3 * 60 * 60 * 1000;

/** Data local (AAAA-MM-DD) de um instante. */
export function dataLocal(instante: Date = new Date()): string {
	return new Date(instante.getTime() + DESLOCAMENTO_MS).toISOString().slice(0, 10);
}

/** Soma dias a uma data local AAAA-MM-DD. */
export function somarDias(data: string, dias: number): string {
	const base = new Date(`${data}T12:00:00Z`);
	base.setUTCDate(base.getUTCDate() + dias);
	return base.toISOString().slice(0, 10);
}

function instante(valor: string | Date): Date {
	return typeof valor === 'string' ? new Date(valor) : valor;
}

const formatoHora = new Intl.DateTimeFormat('pt-BR', {
	timeZone: FUSO_EMPRESA,
	hour: '2-digit',
	minute: '2-digit',
});
const formatoDiaMes = new Intl.DateTimeFormat('pt-BR', {
	timeZone: FUSO_EMPRESA,
	day: '2-digit',
	month: 'short',
});
const formatoDataCompleta = new Intl.DateTimeFormat('pt-BR', {
	timeZone: FUSO_EMPRESA,
	weekday: 'long',
	day: 'numeric',
	month: 'long',
});
const formatoDataCurta = new Intl.DateTimeFormat('pt-BR', {
	timeZone: FUSO_EMPRESA,
	day: '2-digit',
	month: '2-digit',
	year: 'numeric',
});
const formatoDiaSemanaCurto = new Intl.DateTimeFormat('pt-BR', {
	timeZone: 'UTC',
	weekday: 'short',
});

export function formatarHora(valor: string | Date): string {
	return formatoHora.format(instante(valor));
}

/** "Hoje, às 10:00", "Amanhã, às 09:30" ou "16 nov, às 15:00". */
export function formatarDataHoraRelativa(valor: string | Date): string {
	const momento = instante(valor);
	const dia = dataLocal(momento);
	const hoje = dataLocal();
	const hora = formatarHora(momento);

	if (dia === hoje) return `Hoje, às ${hora}`;
	if (dia === somarDias(hoje, 1)) return `Amanhã, às ${hora}`;
	if (dia === somarDias(hoje, -1)) return `Ontem, às ${hora}`;
	return `${formatoDiaMes.format(momento).replace('.', '')}, às ${hora}`;
}

/** "Segunda-feira, 1 de dezembro" para uma data local AAAA-MM-DD. */
export function formatarDataPorExtenso(data: string): string {
	const texto = formatoDataCompleta.format(new Date(`${data}T12:00:00-03:00`));
	return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function formatarDataCurta(valor: string | Date): string {
	return formatoDataCurta.format(instante(valor));
}

const formatoMesCurto = new Intl.DateTimeFormat('pt-BR', {
	timeZone: 'UTC',
	month: 'short',
});

/** Rótulos para os botões de dia: { semana: "seg", dia: "01", mes: "dez" }. */
export function partesDoDia(data: string): { semana: string; dia: string; mes: string } {
	const meio = new Date(`${data}T12:00:00Z`);
	return {
		semana: formatoDiaSemanaCurto.format(meio).replace('.', ''),
		dia: data.slice(8, 10),
		mes: formatoMesCurto.format(meio).replace('.', ''),
	};
}
