import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { icones } from '../../../assets/icones';
import { AvatarIniciais } from '../../../components/AvatarIniciais';
import { Botao } from '../../../components/Botao';
import { DialogoConfirmacao } from '../../../components/DialogoConfirmacao';
import { LayoutPainel } from '../../../components/LayoutPainel';
import { formatarDataHoraRelativa } from '../../../lib/datas';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { apenasDigitos, formatarTelefone } from '../../../lib/telefone';
import { FormularioAgendamento } from '../../agendamentos/componentes/FormularioAgendamento';
import { usarAutenticacao } from '../../autenticacao/hooks/usarAutenticacao';
import { usarOrganizacao } from '../../organizacoes/hooks/usarOrganizacao';
import { FichaCliente } from '../componentes/FichaCliente';
import { FormularioCliente } from '../componentes/FormularioCliente';
import { usarClientes } from '../hooks/usarClientes';
import type { ClienteResumo } from '../servicos/clientesServico';

function normalizar(texto: string): string {
	return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

function corresponde(cliente: ClienteResumo, termo: string): boolean {
	const busca = normalizar(termo.trim());
	if (!busca) return true;
	const digitos = apenasDigitos(termo);
	return (
		normalizar(cliente.nome).includes(busca) ||
		normalizar(cliente.email ?? '').includes(busca) ||
		(digitos.length >= 3 && cliente.telefone.includes(digitos))
	);
}

function Quando({ valor, vazio }: { valor: string | null; vazio: string }) {
	return valor ? (
		<span className="tabular-nums">{formatarDataHoraRelativa(valor)}</span>
	) : (
		<span className="text-cor-fonte-secundaria/70">{vazio}</span>
	);
}

/** Gestão de clientes da empresa (spec 006; Figma: tela "Clientes"). */
export function PaginaClientes() {
	const { sair } = usarAutenticacao();
	const navegar = useNavigate();
	const { organizacao } = usarOrganizacao();
	const { clientes, carregando, erro, recarregar, excluir } = usarClientes(Boolean(organizacao));

	const [busca, definirBusca] = useState('');
	const [formularioAberto, definirFormularioAberto] = useState(false);
	const [clienteEmEdicao, definirClienteEmEdicao] = useState<ClienteResumo | null>(null);
	const [idFicha, definirIdFicha] = useState<number | null>(null);
	const [clienteParaExcluir, definirClienteParaExcluir] = useState<ClienteResumo | null>(null);
	const [agendarPara, definirAgendarPara] = useState<number | null>(null);

	const filtrados = useMemo(
		() => clientes.filter((cliente) => corresponde(cliente, busca)),
		[clientes, busca],
	);

	function abrirCadastro(): void {
		definirClienteEmEdicao(null);
		definirFormularioAberto(true);
	}

	function abrirEdicao(cliente: ClienteResumo): void {
		definirIdFicha(null);
		definirClienteEmEdicao(cliente);
		definirFormularioAberto(true);
	}

	async function confirmarExclusao(): Promise<void> {
		if (!clienteParaExcluir) return;
		try {
			await excluir.mutateAsync(clienteParaExcluir.id);
			notificar.sucesso({
				titulo: 'Cliente excluído',
				mensagem: `${clienteParaExcluir.nome} saiu da sua lista. O histórico de atendimentos foi mantido.`,
			});
			definirClienteParaExcluir(null);
		} catch (falha) {
			notificar.erro(obterMensagemErro(falha));
			definirClienteParaExcluir(null);
		}
	}

	function encerrarSessao(): void {
		sair.mutate(undefined, { onSuccess: () => navegar('/entrar', { replace: true }) });
	}

	const acoes = (cliente: ClienteResumo) => (
		<div className="flex items-center gap-1.5">
			<Botao
				variante="outline"
				tamanho="pequeno"
				iconeEsquerda={Pencil}
				onClick={() => abrirEdicao(cliente)}
				aria-label={`Editar ${cliente.nome}`}
			>
				Editar
			</Botao>
			<button
				type="button"
				onClick={() => definirClienteParaExcluir(cliente)}
				aria-label={`Excluir ${cliente.nome}`}
				className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-cor-perigo-fundo px-3 text-xs font-semibold text-cor-perigo transition-colors hover:bg-cor-perigo/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-perigo"
			>
				<Trash2 className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
				Excluir
			</button>
		</div>
	);

	return (
		<LayoutPainel
			itemAtivo="clientes"
			titulo="Clientes"
			descricao="Contatos e histórico em um só lugar"
			empresa={{
				nome: organizacao?.nomeFantasia ?? 'Sua empresa',
				detalhe: organizacao?.endereco || 'Endereço não informado',
			}}
			acao={
				<Botao variante="primario" iconeEsquerda={Plus} onClick={abrirCadastro} className="h-11 lg:mt-1.5">
					Novo cliente
				</Botao>
			}
			aoSair={encerrarSessao}
			saindo={sair.isPending}
		>
			<div className="relative mb-6 flex items-center rounded-xl bg-cor-superficie shadow-sutil">
				<Search
					className="pointer-events-none absolute left-5 size-4 text-cor-fonte-secundaria"
					strokeWidth={2}
					aria-hidden="true"
				/>
				<input
					type="search"
					value={busca}
					onChange={(evento) => definirBusca(evento.target.value)}
					placeholder="Pesquisar por nome, telefone ou e-mail"
					aria-label="Pesquisar clientes"
					className="h-14 w-full rounded-xl bg-transparent pl-12 pr-24 text-[13px] text-cor-fonte-primaria placeholder:text-cor-fonte-secundaria focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/40 [&::-webkit-search-cancel-button]:hidden"
				/>
				{busca && (
					<button
						type="button"
						onClick={() => definirBusca('')}
						className="absolute right-2.5 h-9 rounded-lg bg-cor-fundo px-3.5 text-xs font-semibold text-cor-fonte-secundaria transition-colors hover:text-cor-fonte-primaria"
					>
						Limpar
					</button>
				)}
			</div>

			<section className="rounded-2xl border border-cor-borda/80 bg-cor-superficie shadow-sutil">
				<header className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
					<div>
						<h2 className="text-lg font-bold text-cor-fonte-primaria">Seus clientes</h2>
						<p className="mt-1 text-xs text-cor-fonte-secundaria" aria-live="polite">
							{carregando
								? 'Carregando...'
								: busca
									? `${filtrados.length} de ${clientes.length} ${clientes.length === 1 ? 'cliente' : 'clientes'}`
									: `${clientes.length} ${clientes.length === 1 ? 'cliente cadastrado' : 'clientes cadastrados'}`}
						</p>
					</div>
					{/* Selo de relacionamento do Figma */}
					<img src={icones.seloClientes} alt="" width={52} height={52} className="shrink-0" />
				</header>

				{erro ? (
					<div className="m-5 rounded-xl bg-cor-perigo-fundo p-5 text-sm text-cor-perigo sm:m-6" role="alert">
						<p className="font-semibold">Não foi possível carregar os clientes</p>
						<p className="mt-1 text-xs">{obterMensagemErro(erro)}</p>
						<Botao variante="outline" tamanho="pequeno" className="mt-3" onClick={() => void recarregar()}>
							Tentar novamente
						</Botao>
					</div>
				) : carregando ? (
					<div className="space-y-3 p-5 sm:p-6" aria-busy="true">
						{[0, 1, 2, 3].map((linha) => (
							<div key={linha} className="flex items-center gap-3">
								<div className="size-9 animate-pulse rounded-full bg-cor-fundo" />
								<div className="h-4 flex-1 animate-pulse rounded bg-cor-fundo" />
							</div>
						))}
					</div>
				) : clientes.length === 0 ? (
					<div className="px-6 pb-10 pt-8 text-center">
						<p className="text-sm font-semibold text-cor-fonte-primaria">Nenhum cliente cadastrado</p>
						<p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-cor-fonte-secundaria">
							Cadastre quem marca por telefone ou no balcão. Clientes que agendam pela sua
							vitrine entram aqui sozinhos.
						</p>
						<Botao variante="primario" iconeEsquerda={Plus} onClick={abrirCadastro} className="mt-5 h-11">
							Cadastrar primeiro cliente
						</Botao>
					</div>
				) : filtrados.length === 0 ? (
					<p className="px-6 pb-10 pt-8 text-center text-xs text-cor-fonte-secundaria">
						Nenhum cliente encontrado para "{busca}".
					</p>
				) : (
					<>
						{/* Telas largas: tabela (Figma) */}
						<div className="mt-4 hidden overflow-x-auto xl:block">
							<table className="w-full text-left">
								<thead>
									<tr className="text-[11px] font-semibold text-cor-fonte-secundaria">
										<th scope="col" className="px-6 pb-3 font-semibold">Nome completo</th>
										<th scope="col" className="px-3 pb-3 font-semibold">Telefone</th>
										<th scope="col" className="px-3 pb-3 font-semibold">E-mail</th>
										<th scope="col" className="px-3 pb-3 font-semibold">Último atendimento</th>
										<th scope="col" className="px-3 pb-3 font-semibold">Próximo horário</th>
										<th scope="col" className="px-6 pb-3 font-semibold">
											<span className="sr-only">Ações</span>
										</th>
									</tr>
								</thead>
								<tbody className="text-xs text-cor-fonte-secundaria">
									{filtrados.map((cliente) => (
										<tr key={cliente.id} className="border-t border-cor-borda">
											<td className="px-6 py-4">
												<button
													type="button"
													onClick={() => definirIdFicha(cliente.id)}
													className="group flex items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
												>
													<AvatarIniciais nome={cliente.nome} />
													<span>
														<span className="block text-[13px] font-semibold text-cor-fonte-primaria group-hover:underline">
															{cliente.nome}
														</span>
														{cliente.possuiConta && (
															<span className="text-[11px] text-cor-primaria-escura">Tem conta no AgendaJá</span>
														)}
													</span>
												</button>
											</td>
											<td className="whitespace-nowrap px-3 py-4 tabular-nums">{formatarTelefone(cliente.telefone)}</td>
											<td className="max-w-[220px] truncate px-3 py-4">
												{cliente.email ?? <span className="text-cor-fonte-secundaria/70">Não informado</span>}
											</td>
											<td className="whitespace-nowrap px-3 py-4">
												<Quando valor={cliente.ultimoAtendimento} vazio="Ainda não veio" />
											</td>
											<td className="whitespace-nowrap px-3 py-4">
												<Quando valor={cliente.proximoAgendamento} vazio="Nenhum" />
											</td>
											<td className="px-6 py-4">{acoes(cliente)}</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>

						{/* Até notebook: lista em cartões */}
						<ul className="mt-4 divide-y divide-cor-borda xl:hidden">
							{filtrados.map((cliente) => (
								<li key={cliente.id} className="px-5 py-4">
									<button
										type="button"
										onClick={() => definirIdFicha(cliente.id)}
										className="flex w-full items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria"
									>
										<AvatarIniciais nome={cliente.nome} />
										<span className="min-w-0 flex-1">
											<span className="block truncate text-[13px] font-semibold text-cor-fonte-primaria">
												{cliente.nome}
											</span>
											<span className="block text-xs text-cor-fonte-secundaria tabular-nums">
												{formatarTelefone(cliente.telefone)}
											</span>
										</span>
									</button>
									<dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
										<div>
											<dt className="text-cor-fonte-secundaria">Último atendimento</dt>
											<dd className="mt-0.5 font-medium text-cor-fonte-primaria">
												<Quando valor={cliente.ultimoAtendimento} vazio="Ainda não veio" />
											</dd>
										</div>
										<div>
											<dt className="text-cor-fonte-secundaria">Próximo horário</dt>
											<dd className="mt-0.5 font-medium text-cor-fonte-primaria">
												<Quando valor={cliente.proximoAgendamento} vazio="Nenhum" />
											</dd>
										</div>
									</dl>
									<div className="mt-3">{acoes(cliente)}</div>
								</li>
							))}
						</ul>
					</>
				)}
			</section>

			{clientes.length > 0 && (
				<p className="mt-4 px-1 text-xs text-cor-fonte-secundaria">
					Toque no nome de um cliente para consultar o histórico de agendamentos.
				</p>
			)}

			<FormularioCliente
				aberto={formularioAberto}
				cliente={clienteEmEdicao}
				aoFechar={() => definirFormularioAberto(false)}
			/>
			<FichaCliente
				idCliente={idFicha}
				aoFechar={() => definirIdFicha(null)}
				aoEditar={abrirEdicao}
				aoAgendar={(cliente) => {
					definirIdFicha(null);
					definirAgendarPara(cliente.id);
				}}
			/>
			<FormularioAgendamento
				aberto={agendarPara !== null}
				idClienteInicial={agendarPara}
				aoFechar={() => definirAgendarPara(null)}
			/>
			<DialogoConfirmacao
				aberto={clienteParaExcluir !== null}
				titulo={`Excluir ${clienteParaExcluir?.nome ?? 'cliente'}?`}
				textoConfirmar="Excluir cliente"
				carregando={excluir.isPending}
				aoConfirmar={() => void confirmarExclusao()}
				aoCancelar={() => definirClienteParaExcluir(null)}
			>
				O cliente sai da sua lista, mas o histórico de atendimentos continua guardado.
				Clientes com horário marcado só podem ser excluídos depois que o agendamento for
				cancelado.
			</DialogoConfirmacao>
		</LayoutPainel>
	);
}
