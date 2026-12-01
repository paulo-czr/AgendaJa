import { CalendarCheck, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Botao } from '../../../components/Botao';
import { Logo } from '../../../components/Logo';
import type { UsuarioPublico } from '../../autenticacao/servicos/autenticacaoServico';

interface PropriedadesNavegacaoPublicaCliente {
	usuario: UsuarioPublico | null;
	saindo: boolean;
	aoSair: () => void;
	hrefAgendamentos?: string;
}

export function NavegacaoPublicaCliente({
	usuario,
	saindo,
	aoSair,
	hrefAgendamentos = '/meus-agendamentos',
}: PropriedadesNavegacaoPublicaCliente) {
	return (
		<nav
			aria-label="Navegação principal"
			className="flex items-center justify-between gap-2 sm:gap-4"
		>
			<Link to="/" aria-label="AgendaJá — página inicial" className="shrink-0">
				<Logo variante="claro" tamanho="pequeno" />
			</Link>

			{usuario ? (
				<div className="flex items-center gap-2 sm:gap-3">
					<Link
						to={hrefAgendamentos}
						className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-cor-secundaria-borda bg-cor-secundaria-suave px-3 text-xs font-medium text-cor-fonte-invertida transition-colors hover:bg-cor-secundaria-borda/60"
					>
						<CalendarCheck className="size-3.5 text-cor-primaria" />
						Agendamentos
					</Link>
					<Botao
						variante="secundario"
						tamanho="pequeno"
						iconeEsquerda={LogOut}
						ocultarTextoMobile
						onClick={aoSair}
						disabled={saindo}
						className="text-cor-fonte-invertida-suave hover:bg-cor-secundaria-suave hover:text-cor-fonte-invertida"
					>
						Sair
					</Botao>
				</div>
			) : (
				<div className="flex items-center gap-2.5">
					<Link
						to="/entrar"
						className="inline-flex h-9 items-center rounded-lg px-3.5 text-xs font-medium text-cor-fonte-invertida-suave transition-colors hover:text-cor-fonte-invertida"
					>
						Entrar
					</Link>
					<Link to="/cadastro">
						<Botao variante="primario" tamanho="pequeno">
							Cadastrar
						</Botao>
					</Link>
				</div>
			)}
		</nav>
	);
}
