import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const criarRelatorioSchema = z.object({
	idAgendamento: z.coerce.number().int().positive(),
	nomePrestador: z
		.string()
		.trim()
		.min(2, 'Informe o nome do profissional responsável.')
		.max(255)
		.optional(),
	observacao: z
		.string()
		.trim()
		.max(1000)
		.nullish()
		.transform((valor) => valor || null),
	descricaoRelatorio: z
		.string()
		.trim()
		.min(3, 'Descreva o atendimento realizado (mínimo 3 caracteres).')
		.max(2000),
});

export class CriarRelatorioDto extends createZodDto(criarRelatorioSchema) {}

export const relatorioRespostaSchema = z.object({
	id: z.number().int().positive(),
	idAgendamento: z.number().int().positive().nullable(),
	idServico: z.number().int().positive(),
	nomePrestador: z.string(),
	observacao: z.string().nullable(),
	descricaoRelatorio: z.string(),
	criadoEm: z.date(),
});

export class RelatorioRespostaDto extends createZodDto(
	relatorioRespostaSchema,
) {}
