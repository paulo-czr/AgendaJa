import {
	dataHoraLocal,
	dataLocalDe,
	diaSemanaDe,
	gerarHorariosLivres,
	picoSimultaneo,
	transicaoPermitida,
	type ParametrosHorarios,
} from './disponibilidade';

const DATA = '2027-03-01'; // Segunda-feira

function horario(hhmm: string): Date {
	return dataHoraLocal(DATA, hhmm);
}

function parametros(alteracoes: Partial<ParametrosHorarios> = {}): ParametrosHorarios {
	return {
		data: DATA,
		dia: {
			ativo: true,
			horarioAbertura: '08:00',
			horarioFechamento: '12:00',
			inicioPausa: null,
			fimPausa: null,
		},
		duracaoServicoMinutos: 60,
		passoMinutos: 60,
		capacidade: 1,
		bloqueios: [],
		ocupados: [],
		inicioMinimo: new Date('2000-01-01T00:00:00Z'),
		...alteracoes,
	};
}

function emTexto(horarios: Date[]): string[] {
	return horarios.map((data) =>
		new Date(data.getTime() - 3 * 60 * 60 * 1000).toISOString().slice(11, 16),
	);
}

describe('fuso e datas locais', () => {
	it('interpreta a grade em UTC−3 e identifica o dia da semana local', () => {
		expect(horario('08:00').toISOString()).toBe('2027-03-01T11:00:00.000Z');
		expect(diaSemanaDe(DATA)).toBe(1);
		// 23:30 do dia 1 no Brasil ainda é dia 1, embora já seja dia 2 em UTC.
		expect(dataLocalDe(new Date('2027-03-02T02:30:00Z'))).toBe('2027-03-01');
	});
});

describe('horários livres', () => {
	it('gera horários que cabem inteiros no expediente', () => {
		expect(emTexto(gerarHorariosLivres(parametros()))).toEqual([
			'08:00',
			'09:00',
			'10:00',
			'11:00',
		]);
	});

	it('não abre horários em dia inativo ou sem grade', () => {
		const inativo = parametros();
		inativo.dia = { ...inativo.dia!, ativo: false };
		expect(gerarHorariosLivres(inativo)).toEqual([]);
		expect(gerarHorariosLivres(parametros({ dia: undefined }))).toEqual([]);
	});

	it('pula horários que cruzam a pausa', () => {
		const comPausa = parametros({ passoMinutos: 30 });
		comPausa.dia = { ...comPausa.dia!, inicioPausa: '10:00', fimPausa: '10:30' };

		expect(emTexto(gerarHorariosLivres(comPausa))).toEqual([
			'08:00',
			'08:30',
			'09:00',
			'10:30',
			'11:00',
		]);
	});

	it('pula horários que cruzam um bloqueio', () => {
		const resultado = gerarHorariosLivres(
			parametros({ bloqueios: [{ inicio: horario('09:30'), fim: horario('10:15') }] }),
		);
		expect(emTexto(resultado)).toEqual(['08:00', '11:00']);
	});

	it('respeita a capacidade simultânea', () => {
		const ocupados = [{ inicio: horario('09:00'), fim: horario('10:00') }];

		expect(emTexto(gerarHorariosLivres(parametros({ ocupados })))).toEqual([
			'08:00',
			'10:00',
			'11:00',
		]);
		expect(
			emTexto(gerarHorariosLivres(parametros({ ocupados, capacidade: 2 }))),
		).toEqual(['08:00', '09:00', '10:00', '11:00']);
	});

	it('aplica a antecedência mínima informada', () => {
		const resultado = gerarHorariosLivres(
			parametros({ inicioMinimo: horario('09:30') }),
		);
		expect(emTexto(resultado)).toEqual(['10:00', '11:00']);
	});
});

describe('pico de simultaneidade', () => {
	it('conta só quem acontece ao mesmo tempo, não toda sobreposição', () => {
		const intervalo = { inicio: horario('08:00'), fim: horario('10:00') };
		// Dois agendamentos dentro do intervalo, mas um depois do outro.
		const ocupados = [
			{ inicio: horario('08:00'), fim: horario('09:00') },
			{ inicio: horario('09:00'), fim: horario('10:00') },
		];
		expect(picoSimultaneo(intervalo, ocupados)).toBe(1);

		ocupados.push({ inicio: horario('08:30'), fim: horario('09:30') });
		expect(picoSimultaneo(intervalo, ocupados)).toBe(2);
	});
});

describe('transições de status', () => {
	it('permite o fluxo previsto e bloqueia os demais', () => {
		expect(transicaoPermitida('pendente', 'confirmado')).toBe(true);
		expect(transicaoPermitida('confirmado', 'concluido')).toBe(true);
		expect(transicaoPermitida('pendente', 'concluido')).toBe(false);
		expect(transicaoPermitida('cancelado', 'confirmado')).toBe(false);
		expect(transicaoPermitida('concluido', 'cancelado')).toBe(false);
	});
});
