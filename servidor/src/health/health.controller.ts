import { Controller, Get, Inject } from '@nestjs/common';
import { HealthCheck, HealthCheckService, type HealthIndicatorResult } from '@nestjs/terminus';
import { sql } from 'drizzle-orm';
import { BANCO_DADOS, type BancoDados } from '../database/banco-dados.module';

@Controller('health')
export class HealthController {
    constructor(private readonly health: HealthCheckService, @Inject(BANCO_DADOS) private readonly bancoDados: BancoDados) { }


    @Get()
    @HealthCheck()
    check() {
        return this.health.check([
            async (): Promise<HealthIndicatorResult> => {
                await this.bancoDados.execute(sql`select 1`);
                return { supabase: { status: 'up' } }
            }
        ]);
    }
}








