import type { FormEvent } from 'react';
import { Search } from 'lucide-react';
import { Botao } from '../../../components/Botao';
import { CabecalhoPublico } from '../../../components/CabecalhoPublico';
import BlurText from '../../../components/reactbits/BlurText';
import type { UsuarioPublico } from '../../autenticacao/servicos/autenticacaoServico';

interface PropriedadesHeroCliente {
	usuario: UsuarioPublico | null;
	saindo: boolean;
	aoSair: () => void;
	busca: string;
	aoAlterarBusca: (valor: string) => void;
	aoBuscar: (evento: FormEvent<HTMLFormElement>) => void;
}

export function HeroCliente({
	usuario,
	saindo,
	aoSair,
	busca,
	aoAlterarBusca,
	aoBuscar,
}: PropriedadesHeroCliente) {
	return (
		<CabecalhoPublico
			usuario={usuario}
			saindo={saindo}
			aoSair={aoSair}
			idConteudoPrincipal="estabelecimentos"
		>
			<div className="max-w-3xl">
				<p className="text-xs font-medium text-cor-primaria">
					Agendamento direto, sem complicação
				</p>
				<h1 className="mt-2 text-2xl font-semibold tracking-tight text-cor-fonte-invertida [text-wrap:balance] sm:text-4xl">
					<BlurText
						text="Encontre serviços e reserve seu horário em minutos"
						delay={60}
						animateBy="words"
						direction="top"
						trigger="load"
					/>
				</h1>
				<p className="mt-2.5 max-w-2xl text-[13px] leading-5 text-cor-fonte-invertida-suave sm:mt-3 sm:text-sm sm:leading-6">
					Explore estabelecimentos parceiros, compare serviços disponíveis e
					acesse a vitrine pública de cada empresa em tempo real.
				</p>

				<form
					onSubmit={aoBuscar}
					className="mt-5 flex items-center gap-2 sm:mt-6 sm:gap-2.5"
				>
					<div className="relative min-w-0 flex-1">
						<Search
							className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-cor-fonte-secundaria"
							strokeWidth={1.5}
							aria-hidden="true"
						/>
						<input
							type="search"
							value={busca}
							onChange={(evento) => aoAlterarBusca(evento.target.value)}
							placeholder="Buscar estabelecimento ou serviço"
							aria-label="Buscar estabelecimentos ou serviços"
							className="h-12 w-full min-w-0 rounded-xl border border-cor-secundaria-borda bg-cor-superficie pl-10 pr-4 text-sm text-cor-fonte-primaria placeholder:text-cor-fonte-secundaria focus:border-cor-primaria focus:outline-none focus:ring-2 focus:ring-cor-primaria/30"
						/>
					</div>
					<Botao
						type="submit"
						variante="primario"
						tamanho="grande"
						iconeEsquerda={Search}
						ocultarTextoMobile
						className="shrink-0"
					>
						Buscar
					</Botao>
				</form>
			</div>
		</CabecalhoPublico>
	);
}
