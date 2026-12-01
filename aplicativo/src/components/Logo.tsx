import logoDarkTheme from '../assets/logomarca/logo-dark-theme.png';
import logoLightThemeSemFundo from '../assets/logomarca/logo-light-theme-sem-fundo.png';

type TamanhoLogo = 'pequeno' | 'padrao' | 'grande' | 'extra';

interface PropriedadesLogo {
	/** `claro` para fundos escuros (menu lateral); `escuro` para fundos claros. */
	variante?: 'claro' | 'escuro';
	tamanho?: TamanhoLogo;
	className?: string;
}

const ALTURA_POR_TAMANHO: Record<TamanhoLogo, string> = {
	pequeno: 'h-9',
	padrao: 'h-11',
	grande: 'h-14',
	extra: 'h-28',
};

/** Logomarca oficial do AgendaJá, com variante para fundos escuros (`claro`) e claros (`escuro`). */
export function Logo({
	variante = 'escuro',
	tamanho = 'padrao',
	className = '',
}: PropriedadesLogo) {
	const alturaClasse = ALTURA_POR_TAMANHO[tamanho];
	const imagem = variante === 'claro' ? logoDarkTheme : logoLightThemeSemFundo;

	return (
		<span
			className={`inline-flex shrink-0 items-center select-none ${className}`}
		>
			<img
				src={imagem}
				alt="AgendaJá"
				draggable={false}
				className={`${alturaClasse} w-auto object-contain`}
			/>
		</span>
	);
}
