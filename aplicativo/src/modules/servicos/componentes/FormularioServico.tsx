import { useEffect, useState, type FormEvent } from 'react';
import { Save } from 'lucide-react';
import { Botao } from '../../../components/Botao';
import { PainelLateral } from '../../../components/PainelLateral';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { CampoConfiguracao } from '../../organizacoes/componentes/CartaoConfiguracao';
import {
	formatarCentavosParaInput,
	parsearPrecoParaCentavos,
} from '../formatadores';
import { usarCategorias } from '../hooks/usarCategorias';
import { usarServicos } from '../hooks/usarServicos';
import type { Servico } from '../servicos/servicosServico';
import { ModalCriarCategoria } from './ModalCriarCategoria';

interface PropriedadesFormularioServico {
	aberto: boolean;
	/** Serviço em edição; `null` para um cadastro novo. */
	servico: Servico | null;
	duracaoPadrao: number;
	aoFechar: () => void;
}

interface Campos {
	nomeServico: string;
	idCategoria: string;
	precoReais: string;
	duracaoMinutos: string;
	descricaoServico: string;
	ativo: boolean;
}

type Erros = Partial<
	Record<'nomeServico' | 'precoReais' | 'duracaoMinutos', string>
>;

const ID_FORMULARIO = 'formulario-servico';

function camposIniciais(servico: Servico | null, duracaoPadrao: number): Campos {
	return {
		nomeServico: servico?.nomeServico ?? '',
		idCategoria: servico?.idCategoria ? String(servico.idCategoria) : '',
		precoReais: servico
			? formatarCentavosParaInput(servico.precoCentavos)
			: '',
		duracaoMinutos: String(servico?.duracaoMinutos ?? duracaoPadrao),
		descricaoServico: servico?.descricaoServico ?? '',
		ativo: servico?.ativo ?? true,
	};
}

function validar(campos: Campos): Erros {
	const erros: Erros = {};
	if (campos.nomeServico.trim().length < 2) {
		erros.nomeServico = 'Informe um nome com pelo menos 2 caracteres.';
	}
	if (parsearPrecoParaCentavos(campos.precoReais) === null) {
		erros.precoReais = 'Informe um preço válido (ex.: 50,00).';
	}
	const duracao = Number(campos.duracaoMinutos);
	if (!Number.isInteger(duracao) || duracao < 1) {
		erros.duracaoMinutos =
			'Informe uma duração inteira em minutos maior que zero.';
	}
	return erros;
}

/** Cadastro e edição de serviço em menu lateral (spec 003.3). */
export function FormularioServico({
	aberto,
	servico,
	duracaoPadrao,
	aoFechar,
}: PropriedadesFormularioServico) {
	const { categorias } = usarCategorias(aberto);
	const { criar, atualizar } = usarServicos(false);
	const [campos, definirCampos] = useState<Campos>(() =>
		camposIniciais(servico, duracaoPadrao),
	);
	const [erros, definirErros] = useState<Erros>({});
	const [modalCategoriaAberto, definirModalCategoriaAberto] = useState(false);
	const salvando = criar.isPending || atualizar.isPending;

	useEffect(() => {
		if (aberto) {
			definirCampos(camposIniciais(servico, duracaoPadrao));
			definirErros({});
		}
	}, [aberto, servico, duracaoPadrao]);

	function alterar<K extends keyof Campos>(campo: K, valor: Campos[K]): void {
		definirCampos((atual) => ({ ...atual, [campo]: valor }));
		if (campo in erros) {
			definirErros((atual) => ({ ...atual, [campo]: undefined }));
		}
	}

	async function salvar(evento: FormEvent<HTMLFormElement>): Promise<void> {
		evento.preventDefault();
		if (salvando) return;

		const encontrados = validar(campos);
		definirErros(encontrados);
		if (Object.keys(encontrados).length > 0) return;

		const precoCentavos = parsearPrecoParaCentavos(campos.precoReais);
		if (precoCentavos === null) return;

		const carga = {
			nomeServico: campos.nomeServico.trim(),
			descricaoServico: campos.descricaoServico.trim() || null,
			idCategoria: campos.idCategoria ? Number(campos.idCategoria) : null,
			precoCentavos,
			duracaoMinutos: Number(campos.duracaoMinutos),
		};

		try {
			if (servico) {
				await atualizar.mutateAsync({
					id: servico.id,
					dados: { ...carga, ativo: campos.ativo },
				});
				notificar.sucesso('Serviço atualizado');
			} else {
				await criar.mutateAsync(carga);
				notificar.sucesso('Serviço cadastrado');
			}
			aoFechar();
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
		}
	}

	return (
		<PainelLateral
			aberto={aberto}
			aoFechar={aoFechar}
			contexto="Serviços"
			titulo={servico ? 'Editar serviço' : 'Cadastrar serviço'}
			descricao="Informe os dados exibidos para os clientes na vitrine."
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
						{salvando ? 'Salvando...' : 'Salvar serviço'}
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
					id="nome-servico"
					data-foco-inicial
					rotulo="Nome do serviço"
					value={campos.nomeServico}
					onChange={(evento) => alterar('nomeServico', evento.target.value)}
					placeholder="Ex.: Manutenção preventiva"
					maxLength={120}
					erro={erros.nomeServico}
					required
				/>

				<div>
					<div className="flex items-center justify-between gap-2">
						<label
							htmlFor="categoria-servico"
							className="block text-xs font-medium text-cor-fonte-primaria"
						>
							Categoria
						</label>
						<button
							type="button"
							onClick={() => definirModalCategoriaAberto(true)}
							className="rounded text-xs font-medium text-cor-primaria-escura transition-colors hover:text-cor-primaria-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria [touch-action:manipulation]"
						>
							Criar categoria
						</button>
					</div>
					<select
						id="categoria-servico"
						value={campos.idCategoria}
						onChange={(evento) => alterar('idCategoria', evento.target.value)}
						className="mt-2 h-11 w-full rounded-lg border border-cor-borda bg-cor-fundo px-3 text-[13px] text-cor-fonte-primaria transition-colors focus:border-cor-primaria focus:bg-cor-superficie focus:outline-none focus:ring-2 focus:ring-cor-primaria/20"
					>
						<option value="">Sem categoria</option>
						{categorias.map((categoria) => (
							<option key={categoria.id} value={String(categoria.id)}>
								{categoria.nome}
							</option>
						))}
					</select>
				</div>

				<div className="grid gap-4 sm:grid-cols-2">
					<CampoConfiguracao
						id="preco-servico"
						rotulo="Preço (R$)"
						inputMode="decimal"
						tabular
						value={campos.precoReais}
						onChange={(evento) => alterar('precoReais', evento.target.value)}
						placeholder="Ex.: 80,00"
						erro={erros.precoReais}
						required
					/>
					<CampoConfiguracao
						id="duracao-servico"
						rotulo="Duração (minutos)"
						type="number"
						min={1}
						step={1}
						tabular
						value={campos.duracaoMinutos}
						onChange={(evento) =>
							alterar('duracaoMinutos', evento.target.value)
						}
						ajuda={`Padrão da empresa: ${duracaoPadrao} min`}
						erro={erros.duracaoMinutos}
						required
					/>
				</div>

				<div>
					<label
						htmlFor="descricao-servico"
						className="block text-xs font-medium text-cor-fonte-primaria"
					>
						Descrição (opcional)
					</label>
					<textarea
						id="descricao-servico"
						rows={3}
						maxLength={500}
						value={campos.descricaoServico}
						onChange={(evento) =>
							alterar('descricaoServico', evento.target.value)
						}
						placeholder="Descreva o que está incluso no atendimento"
						className="mt-2 w-full rounded-lg border border-cor-borda bg-cor-fundo p-3 text-[13px] text-cor-fonte-primaria transition-colors placeholder:text-cor-fonte-secundaria focus:border-cor-primaria focus:bg-cor-superficie focus:outline-none focus:ring-2 focus:ring-cor-primaria/20"
					/>
				</div>

				{servico && (
					<div className="flex items-center justify-between gap-4 rounded-xl border border-cor-borda bg-cor-fundo/70 px-4 py-3">
						<div className="min-w-0">
							<p className="text-xs font-medium text-cor-fonte-primaria">
								Serviço ativo na vitrine
							</p>
							<p className="mt-0.5 text-[11px] text-cor-fonte-secundaria">
								{campos.ativo
									? 'Visível para agendamento dos clientes.'
									: 'Ocultado da vitrine pública.'}
							</p>
						</div>
						<button
							type="button"
							role="switch"
							aria-checked={campos.ativo}
							aria-label="Serviço ativo na vitrine"
							onClick={() => alterar('ativo', !campos.ativo)}
							className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria [touch-action:manipulation] ${
								campos.ativo ? 'bg-cor-primaria' : 'bg-cor-borda'
							}`}
						>
							<span
								aria-hidden="true"
								className={`pointer-events-none inline-block size-5 rounded-full bg-cor-superficie shadow-sm transition-transform ${
									campos.ativo ? 'translate-x-5' : 'translate-x-0'
								}`}
							/>
						</button>
					</div>
				)}
			</form>
			<ModalCriarCategoria
				aberto={modalCategoriaAberto}
				aoFechar={() => definirModalCategoriaAberto(false)}
				aoCriar={(categoria) => alterar('idCategoria', String(categoria.id))}
			/>
		</PainelLateral>
	);
}
