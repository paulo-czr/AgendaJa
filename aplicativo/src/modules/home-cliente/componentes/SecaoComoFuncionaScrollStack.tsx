import ScrollStack, {
	ScrollStackItem,
} from '../../../components/reactbits/ScrollStack';

const PASSOS = [
	{
		numero: '01',
		etiqueta: 'Catálogo',
		titulo: 'Escolha o estabelecimento',
		descricao:
			'Explore as empresas parceiras e consulte endereço, contato e serviços em destaque, sem necessidade de login.',
	},
	{
		numero: '02',
		etiqueta: 'Serviços',
		titulo: 'Compare serviços e durações',
		descricao:
			'Visualize preços claros, categorias organizadas e o tempo estimado de cada atendimento antes de decidir.',
	},
	{
		numero: '03',
		etiqueta: 'Agendamento',
		titulo: 'Reserve com confirmação imediata',
		descricao:
			'Escolha o horário disponível em tempo real e acompanhe todos os seus agendamentos em um só lugar.',
	},
] as const;

const SOMBRA_CARTAO_TEMA =
	'0 1px 2px rgb(var(--cor-sombra) / 0.06), 0 18px 40px -20px rgb(var(--cor-sombra) / 0.18)';

export function SecaoComoFuncionaScrollStack() {
	return (
		<section
			aria-labelledby="titulo-como-funciona"
			className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8"
		>
			<header className="mb-6 max-w-2xl sm:mb-8">
				<p className="text-xs font-semibold uppercase tracking-[0.18em] text-cor-primaria-escura">
					Como funciona
				</p>
				<h2
					id="titulo-como-funciona"
					className="mt-1.5 text-xl font-semibold tracking-tight text-cor-fonte-primaria [text-wrap:balance] sm:mt-2 sm:text-3xl"
				>
					Do catálogo à confirmação em três etapas
				</h2>
			</header>

			<ScrollStack
				useWindowScroll
				smoothScroll={false}
				itemDistance={32}
				itemStackDistance={12}
				stackPosition="12%"
				holdDistance={120}
				baseScale={0.94}
				itemScale={0.03}
				dimAmount={0.03}
				blurAmount={0}
			>
				{PASSOS.map(({ numero, etiqueta, titulo, descricao }) => (
					<ScrollStackItem
						key={numero}
						style={{ boxShadow: SOMBRA_CARTAO_TEMA }}
						itemClassName="!h-auto !min-h-[176px] sm:!min-h-[212px] !rounded-2xl border border-cor-borda/80 !bg-cor-superficie !p-5 sm:!p-8 !text-cor-fonte-primaria overflow-hidden relative"
					>
						<span
							aria-hidden="true"
							className="pointer-events-none absolute -right-1 -top-3 select-none text-[4.5rem] font-bold leading-none tracking-tighter text-cor-primaria-suave tabular-nums sm:-right-2 sm:-top-6 sm:text-[8.5rem]"
						>
							{numero}
						</span>

						<div className="relative flex h-full flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
							<div className="min-w-0 max-w-xl pr-10 sm:pr-0">
								<p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-cor-fonte-secundaria">
									{etiqueta}
								</p>
								<h3 className="mt-1 text-base font-semibold tracking-tight text-cor-fonte-primaria sm:mt-1.5 sm:text-xl">
									{titulo}
								</h3>
								<p className="mt-1.5 text-[13px] leading-5 text-cor-fonte-secundaria sm:mt-2 sm:text-sm sm:leading-6">
									{descricao}
								</p>
							</div>
						</div>
					</ScrollStackItem>
				))}
			</ScrollStack>
		</section>
	);
}