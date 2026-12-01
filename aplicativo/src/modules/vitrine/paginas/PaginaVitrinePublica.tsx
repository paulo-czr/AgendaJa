import { useMemo, useState } from 'react';
import { ArrowRight, Clock, MapPin, Phone } from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { Link, useParams } from 'react-router-dom';
import { CabecalhoPublico } from '../../../components/CabecalhoPublico';
import BlurText from '../../../components/reactbits/BlurText';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { notificar } from '../../../lib/notificacoes';
import { usarAutenticacao } from '../../autenticacao/hooks/usarAutenticacao';
import { DIAS_SEMANA } from '../../organizacoes/formulario';
import {
	formatarDuracao,
	formatarPrecoCentavos,
} from '../../servicos/formatadores';
import { usarVitrinePublica } from '../../servicos/hooks/usarServicos';
import type { ServicoVitrine } from '../../servicos/servicos/servicosServico';

const CURVA_PADRAO = [0.22, 1, 0.36, 1] as const;

function agruparPorCategoria(
	servicos: ServicoVitrine[],
): Array<[string, ServicoVitrine[]]> {
	const grupos = new Map<string, ServicoVitrine[]>();

	for (const servico of servicos) {
		const chave = servico.categoria?.nome || 'Serviços';
		const lista = grupos.get(chave) ?? [];
		lista.push(servico);
		grupos.set(chave, lista);
	}

	return Array.from(grupos.entries());
}

/**
 * Espelha a estrutura da vitrine pública durante o carregamento inicial.
 */
function EsqueletoVitrine() {
	return (
		<div
			className="min-h-screen bg-cor-fundo"
			aria-busy="true"
			aria-label="Carregando vitrine"
		>
			<div className="border-b border-cor-secundaria-borda bg-cor-secundaria">
				<div className="mx-auto max-w-6xl px-6 py-4 sm:px-8">
					<div className="flex items-center justify-between gap-4">
						<div className="h-8 w-28 animate-pulse rounded-lg bg-cor-secundaria-suave motion-reduce:animate-none" />
						<div className="flex items-center gap-2.5">
							<div className="h-8 w-20 animate-pulse rounded-lg bg-cor-secundaria-suave motion-reduce:animate-none" />
							<div className="h-8 w-24 animate-pulse rounded-lg bg-cor-secundaria-suave motion-reduce:animate-none" />
						</div>
					</div>

					<div className="mt-10 max-w-3xl pb-6">
						<div className="h-3 w-24 animate-pulse rounded bg-cor-secundaria-suave motion-reduce:animate-none" />
						<div className="mt-3 h-9 w-72 max-w-full animate-pulse rounded-lg bg-cor-secundaria-suave motion-reduce:animate-none" />
						<div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-cor-secundaria-suave motion-reduce:animate-none" />
					</div>
				</div>
			</div>

			<main className="mx-auto max-w-6xl px-6 pb-16 pt-8 sm:px-8">
				<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
					<div className="space-y-6">
						<div className="h-64 animate-pulse rounded-2xl border border-cor-borda/80 bg-cor-superficie motion-reduce:animate-none" />
						<div className="h-48 animate-pulse rounded-2xl border border-cor-borda/80 bg-cor-superficie motion-reduce:animate-none" />
					</div>
					<div className="h-64 animate-pulse rounded-2xl border border-cor-borda/80 bg-cor-superficie motion-reduce:animate-none" />
				</div>
			</main>
		</div>
	);
}

export function PaginaVitrinePublica() {
	const { idOrganizacao } = useParams();
	const idNumero = Number(idOrganizacao);
	const { data, isPending, error } = usarVitrinePublica(idNumero);
	const { usuario, sair } = usarAutenticacao();
	const [categoriaSelecionada, definirCategoriaSelecionada] =
		useState<string>('todas');

	function encerrarSessao(): void {
		sair.mutate(undefined, {
			onSuccess: () => notificar.sucesso('Sessão encerrada'),
			onError: () =>
				notificar.erro('Não foi possível encerrar sua sessão. Tente novamente.'),
		});
	}

	const grupos = useMemo(
		() => (data ? agruparPorCategoria(data.servicos) : []),
		[data],
	);

	const gruposVisiveis = useMemo(() => {
		if (categoriaSelecionada === 'todas') {
			return grupos;
		}
		return grupos.filter(([nome]) => nome === categoriaSelecionada);
	}, [grupos, categoriaSelecionada]);

	if (!Number.isInteger(idNumero) || idNumero <= 0) {
		return (
			<main className="flex min-h-screen items-center justify-center bg-cor-fundo p-6">
				<section className="max-w-md rounded-2xl border border-cor-borda/80 bg-cor-superficie p-8 text-center shadow-sutil">
					<h1 className="text-lg font-semibold text-cor-fonte-primaria">
						Vitrine inválida
					</h1>
					<p className="mt-2 text-sm text-cor-fonte-secundaria">
						O endereço informado não corresponde a uma empresa válida.
					</p>
				</section>
			</main>
		);
	}

	if (isPending) {
		return <EsqueletoVitrine />;
	}

	if (error || !data) {
		return (
			<main className="flex min-h-screen items-center justify-center bg-cor-fundo p-6">
				<section className="max-w-md rounded-2xl border border-cor-borda/80 bg-cor-superficie p-8 text-center shadow-sutil">
					<h1 className="text-lg font-semibold text-cor-fonte-primaria">
						Vitrine não encontrada
					</h1>
					<p className="mt-2 text-sm text-cor-fonte-secundaria" role="alert">
						{obterMensagemErro(error)}
					</p>
				</section>
			</main>
		);
	}

	const { organizacao, servicos } = data;
	const horariosAtivos = organizacao.horarios.filter((horario) => horario.ativo);

	return (
		<MotionConfig reducedMotion="user">
			<div className="min-h-screen bg-cor-fundo">
				<CabecalhoPublico
					usuario={usuario}
					saindo={sair.isPending}
					aoSair={encerrarSessao}
				>
					<div className="max-w-3xl">
						<p className="text-xs font-medium text-cor-primaria">
							Vitrine pública
						</p>
						<h1 className="mt-2 break-words text-3xl font-semibold tracking-tight [text-wrap:balance] sm:text-4xl">
							<BlurText
								text={organizacao.nomeFantasia}
								delay={80}
								animateBy="words"
								direction="top"
								trigger="load"
							/>
						</h1>
						<p className="mt-3 max-w-2xl text-sm leading-6 text-cor-fonte-invertida-suave">
							Confira os serviços, valores e horários e escolha o melhor momento
							para seu atendimento.
						</p>

						{(organizacao.endereco || organizacao.telefone) && (
							<div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-cor-fonte-invertida-suave">
								{organizacao.endereco && (
									<span className="inline-flex min-w-0 items-center gap-1.5 break-words">
										<MapPin
											className="size-3.5 shrink-0"
											strokeWidth={1.5}
											aria-hidden="true"
										/>
										{organizacao.endereco}
									</span>
								)}
								{organizacao.telefone && (
									<span className="inline-flex items-center gap-1.5 tabular-nums">
										<Phone
											className="size-3.5 shrink-0"
											strokeWidth={1.5}
											aria-hidden="true"
										/>
										{organizacao.telefone}
									</span>
								)}
							</div>
						)}
					</div>
				</CabecalhoPublico>

				<main
					id="conteudo-principal"
					className="mx-auto max-w-6xl scroll-mt-20 px-6 pb-16 pt-8 sm:px-8"
				>
					<div className="mb-6 flex flex-wrap items-end justify-between gap-3">
						<div>
							<p className="text-xs font-medium text-cor-primaria-escura">
								Catálogo da empresa
							</p>
							<h2 className="mt-1 text-xl font-semibold text-cor-fonte-primaria [text-wrap:balance] sm:text-2xl">
								Serviços disponíveis
							</h2>
						</div>
						<span className="rounded-lg border border-cor-borda bg-cor-superficie px-3 py-1.5 text-xs font-medium text-cor-fonte-secundaria tabular-nums">
							{servicos.length}{' '}
							{servicos.length === 1 ? 'serviço disponível' : 'serviços disponíveis'}
						</span>
					</div>

					<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start">
						<div className="min-w-0 space-y-6">
							{grupos.length > 1 && (
								<nav
									aria-label="Filtrar por categoria"
									className="flex flex-wrap gap-2"
								>
									<button
										type="button"
										aria-pressed={categoriaSelecionada === 'todas'}
										onClick={() => definirCategoriaSelecionada('todas')}
										className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors ${categoriaSelecionada === 'todas'
											? 'bg-cor-secundaria text-cor-fonte-invertida'
											: 'border border-cor-borda bg-cor-superficie text-cor-fonte-secundaria hover:text-cor-fonte-primaria'
											}`}
									>
										Todas ({servicos.length})
									</button>
									{grupos.map(([nome, itens]) => (
										<button
											key={nome}
											type="button"
											aria-pressed={categoriaSelecionada === nome}
											onClick={() => definirCategoriaSelecionada(nome)}
											className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors tabular-nums ${categoriaSelecionada === nome
												? 'bg-cor-secundaria text-cor-fonte-invertida'
												: 'border border-cor-borda bg-cor-superficie text-cor-fonte-secundaria hover:text-cor-fonte-primaria'
												}`}
										>
											{nome} ({itens.length})
										</button>
									))}
								</nav>
							)}

							{servicos.length === 0 ? (
								<section className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-8 text-center shadow-sutil">
									<h2 className="text-base font-semibold text-cor-fonte-primaria">
										Nenhum serviço disponível no momento
									</h2>
									<p className="mt-2 text-xs text-cor-fonte-secundaria">
										Esta empresa ainda está organizando seu catálogo. Volte em
										breve.
									</p>
								</section>
							) : (
								<div className="space-y-6">
									{gruposVisiveis.map(([categoria, itens]) => (
										<motion.section
											key={categoria}
											initial={{ opacity: 0, y: 8 }}
											animate={{ opacity: 1, y: 0 }}
											transition={{ duration: 0.2, ease: CURVA_PADRAO }}
											className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-5 shadow-sutil"
										>
											<div className="flex items-center justify-between gap-3 border-b border-cor-borda/70 pb-4">
												<h2 className="text-sm font-semibold text-cor-fonte-primaria">
													{categoria}
												</h2>
												<span className="text-xs text-cor-fonte-secundaria tabular-nums">
													{itens.length}{' '}
													{itens.length === 1 ? 'serviço' : 'serviços'}
												</span>
											</div>

											<ul className="divide-y divide-cor-borda/70">
												{itens.map((servico) => (
													<li
														key={servico.id}
														className="flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between"
													>
														<div className="min-w-0 flex-1">
															<h3 className="text-sm font-semibold text-cor-fonte-primaria">
																{servico.nomeServico}
															</h3>
															{servico.descricaoServico && (
																<p className="mt-1 text-xs leading-5 text-cor-fonte-secundaria">
																	{servico.descricaoServico}
																</p>
															)}
															<p className="mt-2 inline-flex items-center gap-1.5 text-xs text-cor-fonte-secundaria tabular-nums">
																<Clock
																	className="size-3.5"
																	strokeWidth={1.5}
																	aria-hidden="true"
																/>
																{formatarDuracao(servico.duracaoMinutos)}
															</p>
														</div>

														<div className="flex items-center justify-between gap-4 sm:justify-end">
															<span className="text-sm font-semibold text-cor-fonte-primaria tabular-nums">
																{formatarPrecoCentavos(servico.precoCentavos)}
															</span>
															<Link
																to={`/vitrine/${organizacao.id}/agendar/${servico.id}`}
																className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-cor-primaria px-4 text-xs font-semibold text-cor-secundaria transition-colors hover:bg-cor-primaria-hover"
															>
																Agendar
																<ArrowRight
																	className="size-3.5"
																	strokeWidth={1.75}
																	aria-hidden="true"
																/>
															</Link>
														</div>
													</li>
												))}
											</ul>
										</motion.section>
									))}
								</div>
							)}
						</div>

						{horariosAtivos.length > 0 && (
							<section className="rounded-2xl border border-cor-borda/80 bg-cor-superficie p-5 shadow-sutil lg:sticky lg:top-24">
								<h2 className="text-sm font-semibold text-cor-fonte-primaria">
									Horários de atendimento
								</h2>
								<ul className="mt-4 divide-y divide-cor-borda/60 text-xs">
									{DIAS_SEMANA.map((dia) => {
										const config = horariosAtivos.find(
											(item) => item.diaSemana === dia.numero,
										);

										return (
											<li
												key={dia.numero}
												className="flex items-center justify-between gap-3 py-2"
											>
												<span className="font-medium text-cor-fonte-primaria">
													{dia.nome}
												</span>
												{config ? (
													<span className="text-right text-cor-fonte-secundaria tabular-nums">
														{config.horarioAbertura} – {config.horarioFechamento}
													</span>
												) : (
													<span className="text-cor-fonte-secundaria/70">
														Fechado
													</span>
												)}
											</li>
										);
									})}
								</ul>
							</section>
						)}
					</div>
				</main>
			</div>
		</MotionConfig>
	);
}
