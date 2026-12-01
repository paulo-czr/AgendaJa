import { CalendarClock, CheckCircle2, Store } from 'lucide-react';
import ScrollStack, {
	ScrollStackItem,
} from '../../../components/reactbits/ScrollStack';

const PASSOS = [
	{
		numero: '01',
		titulo: 'Escolha o estabelecimento',
		descricao:
			'Navegue pelas empresas parceiras, confira endereço, telefone e os serviços em destaque antes mesmo de fazer login.',
		Icone: Store,
	},
	{
		numero: '02',
		titulo: 'Compare serviços e durações',
		descricao:
			'Veja preços transparentes, categorias organizadas e o tempo estimado de cada atendimento na vitrine pública.',
		Icone: CalendarClock,
	},
	{
		numero: '03',
		titulo: 'Reserve com confirmação rápida',
		descricao:
			'Selecione o melhor horário conforme a disponibilidade real da empresa e acompanhe seus agendamentos.',
		Icone: CheckCircle2,
	},
] as const;

const SOMBRA_CARTAO_TEMA =
	'0 1px 3px rgb(var(--cor-sombra) / 0.08), 0 10px 28px -14px rgb(var(--cor-sombra) / 0.14)';

export function SecaoComoFuncionaScrollStack() {
	return (
		<section
			aria-labelledby="titulo-como-funciona"
			className="mx-auto max-w-6xl px-6 py-10 sm:px-8"
		>
			<div className="mb-6">
				<h2
					id="titulo-como-funciona"
					className="text-xl font-semibold text-cor-fonte-primaria [text-wrap:balance] sm:text-2xl"
				>
					Do catálogo à confirmação em três passos
				</h2>
			</div>

			<ScrollStack
				useWindowScroll
				smoothScroll={false}
				itemDistance={40}
				itemStackDistance={16}
				stackPosition={96}
				holdDistance={100}
				baseScale={0.94}
				itemScale={0.03}
				dimAmount={0.03}
				blurAmount={0}
			>
				{PASSOS.map(({ numero, titulo, descricao, Icone }) => (
					<ScrollStackItem
						key={numero}
						style={{ boxShadow: SOMBRA_CARTAO_TEMA }}
						itemClassName="!h-auto !min-h-[208px] !rounded-2xl border border-cor-borda/80 !bg-cor-superficie !p-6 sm:!p-8 !text-cor-fonte-primaria"
					>
						<div className="flex items-start gap-4">
							<span className="grid size-11 shrink-0 place-items-center rounded-xl bg-cor-primaria-suave text-cor-primaria-escura">
								<Icone
									className="size-5"
									strokeWidth={1.5}
									aria-hidden="true"
								/>
							</span>
							<div className="min-w-0">
								<span className="text-xs font-semibold text-cor-primaria-escura tabular-nums">
									Passo {numero}
								</span>
								<h3 className="mt-1 text-base font-semibold text-cor-fonte-primaria sm:text-lg">
									{titulo}
								</h3>
								<p className="mt-2 max-w-xl text-sm leading-6 text-cor-fonte-secundaria">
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
