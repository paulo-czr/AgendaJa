import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

/** Aceita o telefone com ou sem máscara e guarda só os dígitos (DDD + número). */
export const telefoneClienteSchema = z
	.string()
	.trim()
	.transform((telefone) => telefone.replace(/\D/g, ''))
	.refine((digitos) => digitos.length === 10 || digitos.length === 11, {
		message: 'Informe o telefone com DDD (10 ou 11 dígitos).',
	});

const emailOpcionalSchema = z
	.string()
	.trim()
	.max(255)
	.nullish()
	.transform((email) => (email ? email.toLowerCase() : null))
	.refine((email) => email === null || z.string().email().safeParse(email).success, {
		message: 'Informe um e-mail válido ou deixe o campo vazio.',
	});

const observacoesSchema = z
	.string()
	.trim()
	.max(2000, 'As observações podem ter no máximo 2.000 caracteres.')
	.nullish()
	.transform((texto) => texto || null);

export const salvarClienteSchema = z.object({
	nome: z
		.string()
		.trim()
		.min(2, 'Informe o nome do cliente.')
		.max(150, 'O nome pode ter no máximo 150 caracteres.'),
	telefone: telefoneClienteSchema,
	email: emailOpcionalSchema,
	observacoes: observacoesSchema,
});

export class SalvarClienteDto extends createZodDto(salvarClienteSchema) {}

export const atualizarClienteSchema = salvarClienteSchema
	.partial()
	.strict()
	.refine((dados) => Object.keys(dados).length > 0, {
		message: 'Informe ao menos um campo para atualizar.',
	});

export class AtualizarClienteDto extends createZodDto(atualizarClienteSchema) {}

export const parametroIdClienteSchema = z.object({
	id: z.coerce.number().int().positive(),
});

export class ParametroIdClienteDto extends createZodDto(parametroIdClienteSchema) {}
