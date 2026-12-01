import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const statusSchema = z.enum(['pendente', 'confirmado', 'cancelado', 'concluido']);

export const horariosLivresSchema = z.object({
	data: z.string(),
	horarios: z.array(z.date()),
});

export class HorariosLivresDto extends createZodDto(horariosLivresSchema) {}

export const agendamentoEmpresaSchema = z.object({
	id: z.number().int().positive(),
	dataHoraInicio: z.date(),
	dataHoraFim: z.date(),
	status: statusSchema,
	observacoes: z.string().nullable(),
	cliente: z.object({
		id: z.number().int().positive(),
		nome: z.string(),
		telefone: z.string(),
		possuiConta: z.boolean(),
	}),
	servico: z.object({
		id: z.number().int().positive(),
		nome: z.string(),
		precoCentavos: z.number().int(),
	}),
});

export class AgendamentoEmpresaDto extends createZodDto(agendamentoEmpresaSchema) {}

export class ListaAgendamentosEmpresaDto extends createZodDto(
	z.array(agendamentoEmpresaSchema),
) {}

export const agendamentoClienteSchema = z.object({
	id: z.number().int().positive(),
	dataHoraInicio: z.date(),
	dataHoraFim: z.date(),
	status: statusSchema,
	observacoes: z.string().nullable(),
	podeCancelar: z.boolean(),
	organizacao: z.object({
		id: z.number().int().positive(),
		nomeFantasia: z.string(),
		telefone: z.string().nullable(),
		endereco: z.string().nullable(),
	}),
	servico: z.object({
		id: z.number().int().positive(),
		nome: z.string(),
		precoCentavos: z.number().int(),
		duracaoMinutos: z.number().int(),
	}),
});

export class AgendamentoClienteDto extends createZodDto(agendamentoClienteSchema) {}

export class ListaAgendamentosClienteDto extends createZodDto(
	z.array(agendamentoClienteSchema),
) {}
