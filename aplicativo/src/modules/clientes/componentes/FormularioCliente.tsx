import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { Botao } from '../../../components/Botao';
import { PainelLateral } from '../../../components/PainelLateral';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { apenasDigitos, formatarTelefone, telefoneValido } from '../../../lib/telefone';
import { CampoConfiguracao } from '../../organizacoes/componentes/CartaoConfiguracao';
import { usarClientes } from '../hooks/usarClientes';
import type { ClienteResumo } from '../servicos/clientesServico';

interface PropriedadesFormularioCliente {
	aberto: boolean;
	/** Cliente em edição; `null` para um cadastro novo. */
	cliente: ClienteResumo | null;
	aoFechar: () => void;
	aoSalvar?: (cliente: ClienteResumo) => void;
}

interface Campos {
	nome: string;
	telefone: string;
	email: string;
	observacoes: string;
}

type Erros = Partial<Record<keyof Campos, string>>;

const ID_FORMULARIO = 'formulario-cliente';

function camposIniciais(cliente: ClienteResumo | null): Campos {
	return {
		nome: cliente?.nome ?? '',
		telefone: cliente ? formatarTelefone(cliente.telefone) : '',
		email: cliente?.email ?? '',
		observacoes: cliente?.observacoes ?? '',
	};
}

function validar(campos: Campos): Erros {
	const erros: Erros = {};
	if (campos.nome.trim().length < 2) erros.nome = 'Informe o nome do cliente.';
	if (!telefoneValido(campos.telefone)) {
		erros.telefone = 'Informe o telefone com DDD, ex.: (81) 99912-3456.';
	}
	const email = campos.email.trim();
	if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
		erros.email = 'Informe um e-mail válido ou deixe em branco.';
	}
	return erros;
}

/** Cadastro e edição de cliente (Figma: "Cadastro e edição de cliente"). */
export function FormularioCliente({
	aberto,
	cliente,
	aoFechar,
	aoSalvar,
}: PropriedadesFormularioCliente) {
	const { criar, atualizar } = usarClientes(false);
	const [campos, definirCampos] = useState<Campos>(() => camposIniciais(cliente));
	const [erros, definirErros] = useState<Erros>({});
	const salvando = criar.isPending || atualizar.isPending;

	useEffect(() => {
		if (aberto) {
			definirCampos(camposIniciais(cliente));
			definirErros({});
		}
	}, [aberto, cliente]);

	function alterar(campo: keyof Campos, valor: string): void {
		definirCampos((atual) => ({ ...atual, [campo]: valor }));
		if (erros[campo]) {
			definirErros((atual) => ({ ...atual, [campo]: undefined }));
		}
	}

	async function salvar(evento: FormEvent<HTMLFormElement>): Promise<void> {
		evento.preventDefault();
		if (salvando) return;

		const encontrados = validar(campos);
		definirErros(encontrados);
		if (Object.keys(encontrados).length > 0) return;

		const dados = {
			nome: campos.nome.trim(),
			telefone: apenasDigitos(campos.telefone),
			email: campos.email.trim() || null,
			observacoes: campos.observacoes.trim() || null,
		};

		try {
			const salvo = cliente
				? await atualizar.mutateAsync({ id: cliente.id, dados })
				: await criar.mutateAsync(dados);
			notificar.sucesso(cliente ? 'Cliente atualizado' : 'Cliente cadastrado');
			aoSalvar?.(salvo);
			aoFechar();
		} catch (falha) {
			const mensagem = obterMensagemErro(falha);
			if (/telefone/i.test(mensagem)) {
				definirErros({ telefone: mensagem });
			} else {
				notificar.erro(mensagem);
			}
		}
	}

	return (
		<PainelLateral
			aberto={aberto}
			aoFechar={aoFechar}
			contexto="Clientes"
			titulo={cliente ? 'Editar cliente' : 'Cadastrar cliente'}
			descricao="Informações simples para manter contato."
			rodape={
				<>
					<Botao variante="outline" onClick={aoFechar} disabled={salvando}>
						Voltar
					</Botao>
					<Botao
						type="submit"
						form={ID_FORMULARIO}
						variante="primario"
						iconeEsquerda={Save}
						carregando={salvando}
						className="flex-1"
					>
						{salvando ? 'Salvando...' : 'Salvar cliente'}
					</Botao>
				</>
			}
		>
			<form
				id={ID_FORMULARIO}
				onSubmit={(evento) => void salvar(evento)}
				noValidate
				className="space-y-5"
			>
				<CampoConfiguracao
					id="cliente-nome"
					rotulo="Nome completo"
					value={campos.nome}
					onChange={(evento) => alterar('nome', evento.target.value)}
					erro={erros.nome}
					autoComplete="off"
					maxLength={150}
					placeholder="Ex.: Lucas Ferreira"
					data-foco-inicial
				/>
				<CampoConfiguracao
					id="cliente-telefone"
					rotulo="Telefone"
					type="tel"
					inputMode="tel"
					tabular
					value={campos.telefone}
					onChange={(evento) => alterar('telefone', formatarTelefone(evento.target.value))}
					erro={erros.telefone}
					placeholder="(81) 99945-6789"
					autoComplete="off"
				/>
				<CampoConfiguracao
					id="cliente-email"
					rotulo="E-mail (opcional)"
					type="email"
					value={campos.email}
					onChange={(evento) => alterar('email', evento.target.value)}
					erro={erros.email}
					placeholder="cliente@email.com"
					autoComplete="off"
					spellCheck={false}
				/>
				<div>
					<label
						htmlFor="cliente-observacoes"
						className="block text-xs font-medium text-cor-fonte-primaria"
					>
						Observações internas (opcional)
					</label>
					<textarea
						id="cliente-observacoes"
						rows={3}
						maxLength={2000}
						value={campos.observacoes}
						onChange={(evento) => alterar('observacoes', evento.target.value)}
						placeholder="Ex.: prefere horários pela manhã"
						className="mt-2 w-full rounded-lg border border-cor-borda bg-cor-fundo p-3 text-[13px] text-cor-fonte-primaria transition-colors placeholder:text-cor-fonte-secundaria focus-visible:border-cor-primaria focus-visible:bg-cor-superficie focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/25"
					/>
					<p className="mt-1.5 text-[11px] text-cor-fonte-secundaria">
						Só a sua empresa vê estas anotações.
					</p>
				</div>

				{cliente?.possuiConta ? (
					<div className="rounded-xl bg-cor-fundo px-5 py-4">
						<p className="text-[13px] font-semibold text-cor-fonte-primaria">
							Este cliente tem conta no AgendaJá
						</p>
						<p className="mt-1 text-xs leading-5 text-cor-fonte-secundaria">
							Você altera apenas a ficha da sua empresa. Os dados de acesso da
							conta continuam sendo do cliente.
						</p>
					</div>
				) : (
					<div className="rounded-xl bg-cor-primaria-suave px-5 py-4">
						<p className="text-[15px] font-semibold text-cor-primaria-escura">
							Só o essencial.
						</p>
						<p className="mt-1 text-xs text-cor-fonte-secundaria">
							Nome e telefone são suficientes para começar.
						</p>
					</div>
				)}
			</form>
		</PainelLateral>
	);
}
