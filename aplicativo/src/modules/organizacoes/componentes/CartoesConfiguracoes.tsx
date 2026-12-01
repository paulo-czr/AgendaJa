import { icones } from '../../../assets/icones';
import {
	calcularResumoExpediente,
	DIAS_SEMANA,
	DURACOES_PADRAO,
	formatarDocumento,
	formatarTelefone,
	type ErrosFormularioConfiguracoes,
	type FormularioConfiguracoes,
} from '../formulario';
import { CampoConfiguracao, CartaoConfiguracao } from './CartaoConfiguracao';

export type AlterarCampo = <Campo extends keyof FormularioConfiguracoes>(
	campo: Campo,
	valor: FormularioConfiguracoes[Campo],
) => void;

interface PropriedadesCartao {
	formulario: FormularioConfiguracoes;
	alterar: AlterarCampo;
	erros?: ErrosFormularioConfiguracoes;
}

const ATALHOS_DIAS = [
	{ rotulo: 'Seg a Sex', dias: [1, 2, 3, 4, 5] },
	{ rotulo: 'Seg a Sáb', dias: [1, 2, 3, 4, 5, 6] },
	{ rotulo: 'Todos', dias: [1, 2, 3, 4, 5, 6, 0] },
] as const;

function conjuntosIguais(a: readonly number[], b: readonly number[]): boolean {
	if (a.length !== b.length) {
		return false;
	}
	return a.every((item) => b.includes(item));
}

export function CartaoDadosEmpresa({
	formulario,
	alterar,
	cadastrando,
	erros,
}: PropriedadesCartao & { cadastrando: boolean }) {
	return (
		<CartaoConfiguracao
			compacto
			className="min-w-0"
			titulo="Sua empresa"
			descricao="Informações exibidas nos agendamentos"
		>
			<div className="space-y-3.5">
				<CampoConfiguracao
					compacto
					className="min-w-0"
					id="nome-empresa"
					rotulo="Nome da empresa"
					value={formulario.nomeFantasia}
					onChange={(evento) => alterar('nomeFantasia', evento.target.value)}
					placeholder="Ex.: Barbearia Central…"
					autoComplete="organization"
					maxLength={255}
					erro={erros?.nomeFantasia}
					required
				/>
				<div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
					<CampoConfiguracao
						compacto
						className="min-w-0"
						id="documento-empresa"
						rotulo="CPF ou CNPJ"
						complementoRotulo={
							!cadastrando ? (
								<span className="rounded bg-cor-superficie-neutra px-2 py-0.5 text-[10px] font-medium text-cor-fonte-secundaria">
									Registrado
								</span>
							) : undefined
						}
						value={formulario.documento}
						onChange={(evento) =>
							alterar('documento', formatarDocumento(evento.target.value))
						}
						placeholder="000.000.000-00"
						inputMode="numeric"
						maxLength={18}
						readOnly={!cadastrando}
						required={cadastrando}
						tabular
						erro={erros?.documento}
						ajuda={
							cadastrando
								? 'Não poderá ser alterado depois.'
								: 'Vinculado à conta.'
						}
					/>
					<CampoConfiguracao
						compacto
						id="telefone-empresa"
						rotulo="Telefone ou WhatsApp"
						type="tel"
						inputMode="tel"
						value={formulario.telefone}
						onChange={(evento) =>
							alterar('telefone', formatarTelefone(evento.target.value))
						}
						placeholder="Ex.: (81) 99999-9999…"
						autoComplete="tel"
						maxLength={15}
						tabular
						erro={erros?.telefone}
						required
					/>
				</div>
				<CampoConfiguracao
					compacto
					id="endereco-empresa"
					rotulo="Endereço (opcional)"
					value={formulario.endereco}
					onChange={(evento) => alterar('endereco', evento.target.value)}
					placeholder="Ex.: Av. Conselheiro Aguiar, 1200 — Boa Viagem…"
					autoComplete="street-address"
					maxLength={500}
					erro={erros?.endereco}
				/>
			</div>
		</CartaoConfiguracao>
	);
}

/**
 * Prévia de identidade pública da empresa exibida ao lado dos dados cadastrais
 * para balancear o layout da aba de empresa e dar contexto de como o cliente enxerga.
 */
export function CartaoIdentidadePublica({
	formulario,
}: {
	formulario: FormularioConfiguracoes;
}) {
	const nome = formulario.nomeFantasia.trim() || 'Sua Empresa';
	const documento = formulario.documento.trim() || 'Documento pendente';
	const telefone = formulario.telefone.trim() || 'Telefone não informado';
	const endereco = formulario.endereco.trim() || 'Endereço não informado';

	return (
		<section
			aria-label="Prévia da empresa para os clientes"
			className="min-w-0 rounded-2xl border border-cor-borda/80 bg-cor-superficie p-4 shadow-sutil sm:p-5"
		>
			<div className="flex items-center justify-between gap-3">
				<span className="inline-flex items-center gap-2 text-xs font-medium text-cor-primaria-escura">
					<span
						aria-hidden="true"
						className="size-2 rounded-full bg-cor-primaria"
					/>
					Visualização do cliente
				</span>
				<span className="rounded-md bg-cor-primaria-suave px-2.5 py-1 text-[11px] font-semibold text-cor-primaria-escura">
					Comprovantes e avisos
				</span>
			</div>

			<h2 className="mt-2.5 text-base font-semibold text-cor-fonte-primaria">
				Identidade nos agendamentos
			</h2>
			<p className="mt-0.5 text-xs leading-4 text-cor-fonte-secundaria">
				Como seus clientes visualizam a empresa no WhatsApp e no resumo do agendamento.
			</p>

			<div className="mt-4 rounded-xl border border-cor-borda/80 bg-cor-fundo p-4">
				<div className="flex items-center gap-3">
					<div className="grid size-10 shrink-0 place-items-center rounded-xl bg-cor-secundaria font-bold text-cor-fonte-invertida shadow-sm">
						{nome.charAt(0).toUpperCase()}
					</div>
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-bold text-cor-fonte-primaria">{nome}</p>
						<p className="truncate text-xs tabular-nums text-cor-fonte-secundaria">
							{documento}
						</p>
					</div>
				</div>

				<div className="mt-3.5 space-y-2 border-t border-cor-borda/70 pt-3 text-xs">
					<div className="flex items-center justify-between gap-2">
						<span className="shrink-0 text-cor-fonte-secundaria">Contato</span>
						<span className="min-w-0 truncate font-medium tabular-nums text-cor-fonte-primaria">{telefone}</span>
					</div>
					<div className="flex items-start justify-between gap-4">
						<span className="shrink-0 text-cor-fonte-secundaria">Endereço</span>
						<span className="min-w-0 truncate text-right font-medium text-cor-fonte-primaria">
							{endereco}
						</span>
					</div>
				</div>
			</div>

			<p className="mt-3.5 text-xs leading-4 text-cor-fonte-secundaria">
				Manter o telefone e o endereço atualizados garante que os lembretes automáticos orientem o cliente corretamente.
			</p>
		</section>
	);
}

/**
 * Cartão unificado de funcionamento, pausa, duração padrão e capacidade simultânea
 * projetado para manter todas as regras de atendimento visíveis sem scroll no desktop.
 */
export function CartaoRegrasAtendimento({
	formulario,
	alterar,
	erros,
}: PropriedadesCartao) {
	const possuiPausa = Boolean(formulario.inicioPausa || formulario.fimPausa);

	function alternarDia(numero: number): void {
		const ativo = formulario.diasAtivos.includes(numero);
		alterar(
			'diasAtivos',
			ativo
				? formulario.diasAtivos.filter((dia) => dia !== numero)
				: [...formulario.diasAtivos, numero],
		);
	}

	function alternarPausa(): void {
		if (possuiPausa) {
			alterar('inicioPausa', '');
			alterar('fimPausa', '');
		} else {
			alterar('inicioPausa', '12:00');
			alterar('fimPausa', '13:00');
		}
	}

	return (
		<CartaoConfiguracao
			compacto
			titulo="Funcionamento e regras da agenda"
			descricao="Dias ativos, horários de atendimento, pausa e capacidade"
			acaoCabecalho={
				<div
					className="flex flex-wrap items-center gap-1.5"
					aria-label="Atalhos de seleção de dias"
				>
					{ATALHOS_DIAS.map((atalho) => {
						const selecionado = conjuntosIguais(
							formulario.diasAtivos,
							atalho.dias,
						);
						return (
							<button
								key={atalho.rotulo}
								type="button"
								onClick={() => alterar('diasAtivos', [...atalho.dias])}
								aria-pressed={selecionado}
								className={`h-7 rounded-md px-2.5 text-[11px] font-medium transition-colors [touch-action:manipulation] ${selecionado
									? 'bg-cor-primaria-suave text-cor-primaria-escura'
									: 'bg-cor-fundo text-cor-fonte-secundaria hover:bg-cor-superficie-neutra hover:text-cor-fonte-primaria'
									}`}
							>
								{atalho.rotulo}
							</button>
						);
					})}
				</div>
			}
		>
			{/* Dias de atendimento */}
			<div
				id="grupo-dias-atendimento"
				tabIndex={-1}
				className="grid grid-cols-7 gap-1.5 sm:gap-2"
				role="group"
				aria-label="Dias de atendimento"
			>
				{DIAS_SEMANA.map((dia) => {
					const ativo = formulario.diasAtivos.includes(dia.numero);

					return (
						<button
							key={dia.numero}
							type="button"
							onClick={() => alternarDia(dia.numero)}
							aria-pressed={ativo}
							aria-label={dia.nome}
							className={`flex h-12 flex-col items-center justify-center gap-0.5 rounded-lg border text-xs transition-colors [touch-action:manipulation] active:scale-[0.98] sm:h-[52px] sm:text-[13px] ${ativo
								? 'border-cor-primaria/40 bg-cor-primaria-suave font-semibold text-cor-primaria-escura'
								: 'border-transparent bg-cor-fundo font-medium text-cor-fonte-secundaria hover:bg-cor-superficie-neutra hover:text-cor-fonte-primaria'
								}`}
						>
							<span>{dia.sigla}</span>
							<span
								aria-hidden="true"
								className={`grid size-3.5 place-items-center rounded-full ${ativo ? 'bg-cor-primaria/20' : ''
									}`}
							>
								{ativo ? (
									<img
										src={icones.arredondado.confirmar}
										alt=""
										aria-hidden="true"
										width={10}
										height={10}
									/>
								) : (
									<span className="size-1.5 rounded-full bg-cor-fonte-secundaria/30" />
								)}
							</span>
						</button>
					);
				})}
			</div>

			{erros?.diasAtivos && (
				<p
					role="alert"
					className="mt-1.5 text-[11px] font-medium text-cor-perigo"
				>
					{erros.diasAtivos}
				</p>
			)}

			{/* Expediente e intervalo intrajornada */}
			<div className="mt-4 border-t border-cor-borda/70 pt-3.5">
				<div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
					<span className="text-xs font-semibold text-cor-fonte-primaria">
						Expediente e pausa
					</span>
					<button
						type="button"
						onClick={alternarPausa}
						aria-pressed={possuiPausa}
						className={`h-6 rounded-md px-2 text-[11px] font-medium transition-colors [touch-action:manipulation] ${possuiPausa
							? 'bg-cor-fundo text-cor-fonte-secundaria hover:bg-cor-perigo-fundo hover:text-cor-perigo'
							: 'bg-cor-primaria-suave text-cor-primaria-escura hover:bg-cor-primaria/20'
							}`}
					>
						{possuiPausa ? 'Remover pausa' : 'Definir pausa (12:00–13:00)'}
					</button>
				</div>

				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<CampoConfiguracao
						compacto
						id="horario-abertura"
						rotulo="Abertura"
						type="time"
						value={formulario.horarioAbertura}
						onChange={(evento) => alterar('horarioAbertura', evento.target.value)}
						tabular
						erro={erros?.horarioAbertura}
						required
					/>
					<CampoConfiguracao
						compacto
						id="horario-encerramento"
						rotulo="Encerramento"
						type="time"
						value={formulario.horarioFechamento}
						onChange={(evento) =>
							alterar('horarioFechamento', evento.target.value)
						}
						tabular
						erro={erros?.horarioFechamento}
						required
					/>
					<CampoConfiguracao
						compacto
						id="inicio-pausa"
						rotulo="Início pausa"
						type="time"
						value={formulario.inicioPausa}
						onChange={(evento) => alterar('inicioPausa', evento.target.value)}
						tabular
						erro={erros?.inicioPausa}
					/>
					<CampoConfiguracao
						compacto
						id="fim-pausa"
						rotulo="Fim pausa"
						type="time"
						value={formulario.fimPausa}
						onChange={(evento) => alterar('fimPausa', evento.target.value)}
						tabular
						erro={erros?.fimPausa}
					/>
				</div>
			</div>

			{/* Tempo e capacidade */}
			<div className="mt-4 border-t border-cor-borda/70 pt-3.5">
				<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
					<div>
						<label
							htmlFor="duracao-padrao"
							className="block text-xs font-medium text-cor-fonte-primaria"
						>
							Duração padrão do atendimento
						</label>
						<div className="relative mt-1.5">
							<select
								id="duracao-padrao"
								name="duracao-padrao"
								aria-describedby="duracao-padrao-ajuda"
								value={formulario.duracaoPadraoMinutos}
								onChange={(evento) =>
									alterar('duracaoPadraoMinutos', Number(evento.target.value))
								}
								className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-cor-borda bg-cor-fundo pl-3.5 pr-10 text-[13px] font-medium tabular-nums text-cor-fonte-primaria transition-colors focus-visible:border-cor-primaria focus-visible:bg-cor-superficie focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria/25"
							>
								{DURACOES_PADRAO.map((duracao) => (
									<option
										key={duracao}
										value={duracao}
										className="bg-cor-superficie text-cor-fonte-primaria"
									>
										{duracao} minutos
									</option>
								))}
							</select>
							<img
								src={icones.arredondado.expandir}
								alt=""
								aria-hidden="true"
								width={16}
								height={16}
								className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2"
							/>
						</div>
						<p
							id="duracao-padrao-ajuda"
							className="mt-1 text-[11px] leading-4 text-cor-fonte-secundaria"
						>
							Usada quando o serviço não define duração própria.
						</p>
					</div>

					<CampoConfiguracao
						compacto
						id="capacidade-empresa"
						rotulo="Atendimentos simultâneos"
						type="number"
						inputMode="numeric"
						min={1}
						max={100}
						step={1}
						value={formulario.capacidadeSimultanea}
						onChange={(evento) =>
							alterar('capacidadeSimultanea', evento.target.value)
						}
						tabular
						erro={erros?.capacidadeSimultanea}
						ajuda="Vagas disponíveis em cada horário."
						required
					/>
				</div>
			</div>

			{/* Preferência de relatório pós-conclusão */}
			<div className="mt-4 flex items-center justify-between gap-4 border-t border-cor-borda/70 pt-3.5">
				<div className="min-w-0">
					<p className="text-xs font-medium text-cor-fonte-primaria">
						Perguntar se deseja preencher relatório ao concluir um serviço
					</p>
					<p className="mt-0.5 text-[11px] text-cor-fonte-secundaria">
						Exibe um modal após concluir o atendimento para registrar observações técnicas.
					</p>
				</div>
				<button
					id="exibir-modal-relatorio"
					type="button"
					role="switch"
					aria-checked={formulario.exibirModalRelatorioAoConcluir}
					aria-label="Perguntar se deseja preencher relatório ao concluir um serviço"
					onClick={() =>
						alterar(
							'exibirModalRelatorioAoConcluir',
							!formulario.exibirModalRelatorioAoConcluir,
						)
					}
					className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria [touch-action:manipulation] ${
						formulario.exibirModalRelatorioAoConcluir
							? 'bg-cor-primaria'
							: 'bg-cor-borda'
					}`}
				>
					<span
						aria-hidden="true"
						className={`pointer-events-none inline-block size-5 rounded-full bg-cor-superficie shadow-sm transition-transform ${
							formulario.exibirModalRelatorioAoConcluir
								? 'translate-x-5'
								: 'translate-x-0'
						}`}
					/>
				</button>
			</div>
		</CartaoConfiguracao>
	);
}

/**
 * Momento Visual (Unslop Direction):
 * Régua Viva do Expediente que traduz em tempo real as escolhas de horário,
 * pausa, duração e capacidade simultânea em uma linha do tempo gráfica e números tabulares.
 */
export function CartaoSobreDisponibilidade({
	formulario,
	capacidade,
}: {
	formulario?: FormularioConfiguracoes;
	capacidade?: number;
}) {
	const estadoPadrao: FormularioConfiguracoes = formulario ?? {
		nomeFantasia: '',
		documento: '',
		telefone: '',
		endereco: '',
		capacidadeSimultanea: String(capacidade ?? 1),
		duracaoPadraoMinutos: 30,
		exibirModalRelatorioAoConcluir: true,
		diasAtivos: [1, 2, 3, 4, 5],
		horarioAbertura: '08:00',
		horarioFechamento: '18:00',
		inicioPausa: '12:00',
		fimPausa: '13:00',
	};

	const resumo = calcularResumoExpediente(estadoPadrao);
	const capacidadeAtual = Math.max(
		1,
		Number(estadoPadrao.capacidadeSimultanea) || 1,
	);
	const possuiPausaValida = resumo.minutosPausa > 0;

	return (
		<section
			aria-label="Resumo da disponibilidade configurada"
			className="flex flex-col justify-between rounded-2xl bg-cor-secundaria p-4 text-cor-fonte-invertida sm:p-5"
		>
			<div>
				<div className="flex items-center justify-between gap-3">
					<span className="inline-flex items-center gap-2 text-xs font-medium text-cor-primaria">
						<span
							aria-hidden="true"
							className="size-2 rounded-full bg-cor-primaria"
						/>
						Simulação do expediente
					</span>
					<span className="rounded-md bg-cor-secundaria-suave px-2.5 py-1 text-[11px] font-medium tabular-nums text-cor-fonte-invertida-suave">
						{resumo.rotuloDias}
					</span>
				</div>

				<h2 className="mt-2.5 text-lg font-semibold leading-snug text-cor-fonte-invertida text-balance">
					Sua agenda em funcionamento
				</h2>
				<p className="mt-1 text-xs leading-4 text-cor-fonte-invertida-suave">
					Veja como cada dia ativo é dividido a partir das regras ao lado.
				</p>

				{/* Régua Gráfica do Dia */}
				<div className="mt-4 rounded-xl bg-cor-secundaria-suave p-3.5">
					<div className="flex items-center justify-between text-[11px] font-medium tabular-nums text-cor-fonte-invertida-suave">
						<span>{estadoPadrao.horarioAbertura || '--:--'}</span>
						{possuiPausaValida && (
							<span className="text-cor-fonte-invertida-mutada">
								Pausa {estadoPadrao.inicioPausa}–{estadoPadrao.fimPausa}
							</span>
						)}
						<span>{estadoPadrao.horarioFechamento || '--:--'}</span>
					</div>

					<div
						className="mt-2 flex h-3 w-full gap-1 overflow-hidden rounded-md bg-cor-secundaria-borda p-0.5"
						aria-hidden="true"
					>
						{resumo.valido ? (
							<>
								<div
									style={{ width: `${resumo.percentualAntesPausa}%` }}
									className="h-full rounded-sm bg-cor-primaria transition-[width] duration-200"
								/>
								{possuiPausaValida && (
									<div
										style={{ width: `${resumo.percentualPausa}%` }}
										className="h-full rounded-sm border border-dashed border-cor-fonte-invertida-mutada/50 bg-cor-secundaria-borda/90 transition-[width] duration-200"
									/>
								)}
								{resumo.percentualDepoisPausa > 0 && (
									<div
										style={{ width: `${resumo.percentualDepoisPausa}%` }}
										className="h-full rounded-sm bg-cor-primaria transition-[width] duration-200"
									/>
								)}
							</>
						) : (
							<div className="h-full w-full rounded-sm bg-cor-perigo/60" />
						)}
					</div>

					<div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-cor-fonte-invertida-media">
						<span className="inline-flex items-center gap-1.5">

							Expediente:{' '}
							<strong className="font-semibold tabular-nums text-cor-fonte-invertida">
								{resumo.horasFormatadas}
							</strong>
						</span>
					</div>
				</div>

				{/* Métricas Tabulares */}
				<dl className="mt-3 grid grid-cols-2 gap-3">
					<div className="rounded-xl bg-cor-secundaria-suave/80 px-3.5 py-2.5">
						<dt className="text-[11px] text-cor-fonte-invertida-media">Horários por dia</dt>
						<dd className="mt-0.5 text-lg font-semibold tabular-nums text-cor-fonte-invertida">
							{resumo.horariosPorDia}
						</dd>
					</div>
					<div className="rounded-xl bg-cor-secundaria-suave/80 px-3.5 py-2.5">
						<dt className="text-[11px] text-cor-fonte-invertida-media">Capacidade diária</dt>
						<dd className="mt-0.5 text-lg font-semibold tabular-nums text-cor-primaria">
							{resumo.atendimentosPorDia}{' '}
							<span className="text-xs font-normal text-cor-fonte-invertida-suave">
								{resumo.atendimentosPorDia === 1 ? 'vaga' : 'vagas'}
							</span>
						</dd>
					</div>
				</dl>
			</div>

			<p className="mt-3 text-xs leading-4 text-cor-fonte-invertida-suave">
				{capacidadeAtual > 1
					? `Até ${capacidadeAtual} clientes podem reservar o mesmo horário simultaneamente.`
					: 'Um atendimento por horário, sem sobreposição de clientes.'}
			</p>
		</section>
	);
}
