import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as dotenv from 'dotenv';
import * as path from 'path';
import * as schema from './schemas/index';

dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

/**
 * Povoa o banco de dados com registros essenciais para desenvolvimento e validação manual.
 * Insere usuários de teste (cliente e prestador), organização, grade semanal, serviços,
 * fichas de clientes, agendamento e relatório técnico.
 */
async function semear() {
	const connectionString = process.env.DATABASE_URL;

	if (!connectionString) {
		throw new Error('A variável DATABASE_URL precisa estar configurada.');
	}

	const pool = new Pool({ connectionString });
	const db = drizzle(pool, { schema });

	console.log('Iniciando povoamento (seed) do banco de dados...');

	try {
		const [prestador] = await db
			.insert(schema.usuarios)
			.values({
				nome: 'Carlos Prestador',
				email: 'carlos@agendaja.com',
				senhaHash: '$2b$10$exemploHashSenhaSegura123456',
				telefone: '11999998888',
				role: 'prestador',
				emailVerificado: true,
			})
			.returning();

		const [cliente] = await db
			.insert(schema.usuarios)
			.values({
				nome: 'Mariana Cliente',
				email: 'mariana@agendaja.com',
				senhaHash: '$2b$10$exemploHashSenhaSegura654321',
				telefone: '11988887777',
				role: 'cliente',
				emailVerificado: true,
			})
			.returning();

		console.log(
			`Usuários criados: ${prestador.nome} (Prestador) e ${cliente.nome} (Cliente)`,
		);

		const [organizacao] = await db
			.insert(schema.organizacoes)
			.values({
				idUsuario: prestador.id,
				nomeFantasia: 'Serviços Gerais Modelo',
				documento: '12345678000199',
				endereco: 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP',
				capacidadeSimultanea: 2, // Suporta até 2 atendimentos simultâneos (Artigo 5.2)
			})
			.returning();

		console.log(`Organização criada: ${organizacao.nomeFantasia}`);

		// Grade padrão: Segunda (1) a Sábado (6), 08:00 às 18:00
		for (let dia = 1; dia <= 6; dia++) {
			await db.insert(schema.configuracoesAgenda).values({
				idOrganizacao: organizacao.id,
				diaSemana: dia,
				horarioAbertura: '08:00',
				horarioFechamento: '18:00',
				ativo: true,
			});
		}

		console.log('Configurações de agenda semanal criadas (Segunda a Sábado).');

		const [categoriaPadrao] = await db
			.insert(schema.categoriasServicos)
			.values({
				idOrganizacao: organizacao.id,
				nome: 'Manutenção Preventiva',
			})
			.returning();

		const [servicoPreventivo] = await db
			.insert(schema.servicos)
			.values({
				idOrganizacao: organizacao.id,
				idCategoria: categoriaPadrao.id,
				nomeServico: 'Manutenção Preventiva',
				descricaoServico:
					'Verificação geral, inspeção de rotina e ajustes preventivos.',
				precoCentavos: 8000,
				duracaoMinutos: 60,
				ativo: true,
			})
			.returning();

		const [servicoEspecializado] = await db
			.insert(schema.servicos)
			.values({
				idOrganizacao: organizacao.id,
				idCategoria: categoriaPadrao.id,
				nomeServico: 'Atendimento Técnico Especializado',
				descricaoServico:
					'Diagnóstico detalhado e execução de serviço técnico sob medida.',
				precoCentavos: 25000,
				duracaoMinutos: 180,
				ativo: true,
			})
			.returning();

		console.log(
			`Serviços cadastrados: ${servicoPreventivo.nomeServico}, ${servicoEspecializado.nomeServico}`,
		);

		// Ficha da cliente na organização (vinculada à conta) e uma ficha de
		// balcão, cadastrada pela empresa sem conta no sistema.
		const [fichaCliente] = await db
			.insert(schema.clientes)
			.values({
				idOrganizacao: organizacao.id,
				idUsuario: cliente.id,
				nome: cliente.nome,
				telefone: cliente.telefone,
				email: cliente.email,
			})
			.returning();

		await db.insert(schema.clientes).values({
			idOrganizacao: organizacao.id,
			nome: 'Rafael Almeida',
			telefone: '81999345678',
			observacoes: 'Prefere ser atendido pela manhã.',
		});

		const agora = new Date();
		const inicioAgendamento = new Date(agora.getTime() + 24 * 60 * 60 * 1000);
		inicioAgendamento.setHours(10, 0, 0, 0);

		const fimAgendamento = new Date(inicioAgendamento.getTime() + 60 * 60 * 1000);

		const [agendamento] = await db
			.insert(schema.agendamentos)
			.values({
				idCliente: fichaCliente.id,
				idServico: servicoPreventivo.id,
				dataHoraInicio: inicioAgendamento,
				dataHoraFim: fimAgendamento,
				status: 'confirmado',
				observacoes: 'Solicitação de revisão agendada pelo cliente.',
			})
			.returning();

		console.log(
			`Agendamento de exemplo criado para ${cliente.nome} no dia ${inicioAgendamento.toLocaleDateString()}`,
		);

		await db.insert(schema.relatorios).values({
			idCliente: cliente.id,
			idServico: servicoPreventivo.id,
			idUsuario: prestador.id,
			idAgendamento: agendamento.id,
			nomePrestador: prestador.nome,
			observacao: 'Atendimento realizado dentro do prazo previsto.',
			descricaoRelatorio:
				'Serviço executado com sucesso: inspeção completa e ajustes preventivos concluídos.',
		});

		console.log('Relatório pós-atendimento de exemplo criado.');
		console.log('Seed finalizado com sucesso!');
	} catch (erro) {
		console.error('Erro ao executar seed:', erro);
	} finally {
		await pool.end();
	}
}

semear();
