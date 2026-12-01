import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const statusAgendamentoSchema = z.enum([
	'pendente',
	'confirmado',
	'cancelado',
	'concluido',
]);

export const clienteResumoSchema = z.object({
	id: z.number().int().positive(),
	nome: z.string(),
	telefone: z.string(),
	email: z.string().nullable(),
	observacoes: z.string().nullable(),
	possuiConta: z.boolean(),
	criadoEm: z.date(),
	totalAgendamentos: z.number().int().min(0),
	ultimoAtendimento: z.date().nullable(),
	proximoAgendamento: z.date().nullable(),
});

export class ClienteResumoDto extends createZodDto(clienteResumoSchema) {}

export class ListaClientesDto extends createZodDto(z.array(clienteResumoSchema)) {}

export const agendamentoHistoricoSchema = z.object({
	id: z.number().int().positive(),
	dataHoraInicio: z.date(),
	dataHoraFim: z.date(),
	status: statusAgendamentoSchema,
	observacoes: z.string().nullable(),
	servico: z.object({ id: z.number().int().positive(), nome: z.string() }),
});

export const fichaClienteSchema = clienteResumoSchema.extend({
	clienteDesde: z.date().nullable(),
	concluidos: z.number().int().min(0),
	cancelados: z.number().int().min(0),
	historico: z.array(agendamentoHistoricoSchema),
});

export class FichaClienteDto extends createZodDto(fichaClienteSchema) {}
