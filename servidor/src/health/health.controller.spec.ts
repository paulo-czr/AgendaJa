import {
	HealthCheckError,
	type HealthCheckService,
	type HealthIndicatorFunction,
} from '@nestjs/terminus';
import type { BancoDados } from '../database/banco-dados.module';
import { HealthController } from './health.controller';

describe('HealthController', () => {
	const criarServicoSaude = (): HealthCheckService =>
		({
			check: jest.fn(async (indicadores: HealthIndicatorFunction[]) => {
				const resultados = await Promise.all(
					indicadores.map((indicador) => indicador()),
				);
				return { status: 'ok', details: Object.assign({}, ...resultados) };
			}),
		}) as unknown as HealthCheckService;

	it('retorna status up quando o banco responde', async () => {
		const banco = {
			execute: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
		} as unknown as BancoDados;

		const controller = new HealthController(criarServicoSaude(), banco);
		const resposta = await controller.check();

		expect(resposta).toEqual({
			status: 'ok',
			details: { supabase: { status: 'up' } },
		});
	});

	it('omite detalhes sensíveis da string de conexão quando o banco falha', async () => {
		const banco = {
			execute: jest
				.fn()
				.mockRejectedValue(
					new Error('password authentication failed for postgresql://segredo'),
				),
		} as unknown as BancoDados;

		const controller = new HealthController(criarServicoSaude(), banco);

		await expect(controller.check()).rejects.toThrow(HealthCheckError);
		try {
			await controller.check();
		} catch (erro) {
			expect(JSON.stringify(erro)).not.toContain('postgresql://segredo');
		}
	});
});
