import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/** Data local no formato YYYY-MM-DD (fuso da empresa). */
export const dataLocalSchema = z
	.string()
	.regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a data no formato AAAA-MM-DD.')
	.refine((data) => !Number.isNaN(new Date(`${data}T12:00:00Z`).getTime()), {
		message: 'Informe uma data válida.',
	});

const dataHoraSchema = z
	.string()
	.datetime({ offset: true, message: 'Informe data e hora válidas.' })
	.transform((valor) => new Date(valor));

const observacoesSchema = z
	.string()
	.trim()
	.max(500, 'As observações podem ter no máximo 500 caracteres.')
	.nullish()
	.transform((texto) => texto || null);

const idSchema = z.coerce.number().int().positive();

export const consultarHorariosSchema = z.object({
	idServico: idSchema,
	data: dataLocalSchema,
});

export class ConsultarHorariosDto extends createZodDto(consultarHorariosSchema) {}

export const consultarAgendaSchema = z.object({ data: dataLocalSchema });

export class ConsultarAgendaDto extends createZodDto(consultarAgendaSchema) {}

export const agendarClienteSchema = z.object({
	idServico: idSchema,
	dataHoraInicio: dataHoraSchema,
	observacoes: observacoesSchema,
});

export class AgendarClienteDto extends createZodDto(agendarClienteSchema) {}

export const agendarEmpresaSchema = agendarClienteSchema.extend({
	idCliente: idSchema,
});

export class AgendarEmpresaDto extends createZodDto(agendarEmpresaSchema) {}

export const alterarStatusSchema = z.object({
	status: z.enum(['confirmado', 'concluido', 'cancelado']),
});

export class AlterarStatusDto extends createZodDto(alterarStatusSchema) {}

export const parametroIdAgendamentoSchema = z.object({ id: idSchema });

export class ParametroIdAgendamentoDto extends createZodDto(
	parametroIdAgendamentoSchema,
) {}
