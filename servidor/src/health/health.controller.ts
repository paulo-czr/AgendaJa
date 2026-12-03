import { Controller, Get, Inject } from '@nestjs/common';
import {
	HealthCheck,
	HealthCheckError,
	HealthCheckService,
	type HealthIndicatorResult,
} from '@nestjs/terminus';
import { Throttle } from '@nestjs/throttler';
import { sql } from 'drizzle-orm';
import { BANCO_DADOS, type BancoDados } from '../database/banco-dados.module';

@Controller('health')
export class HealthController {
	constructor(
		private readonly health: HealthCheckService,
		@Inject(BANCO_DADOS) private readonly bancoDados: BancoDados,
	) {}

	@Get()
	@Throttle({ default: { limit: 30, ttl: 60_000 } })
	@HealthCheck()
	check() {
		return this.health.check([
			async (): Promise<HealthIndicatorResult> => {
				try {
					await this.bancoDados.execute(sql`select 1`);
					return { supabase: { status: 'up' } };
				} catch {
					throw new HealthCheckError('Banco de dados indisponível.', {
						supabase: { status: 'down' },
					});
				}
			},
		]);
	}
}
