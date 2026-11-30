import logoDarkTheme from '../assets/logomarca/logo-dark-theme.png';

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

/** Logomarca oficial do AgendaJá (`logo-dark-theme.png`), com suporte a fundos escuros e claros. */
export function Logo({
	variante = 'escuro',
	tamanho = 'padrao',
	className = '',
}: PropriedadesLogo) {
	const alturaClasse = ALTURA_POR_TAMANHO[tamanho];
	const envolveFundoEscuro = variante === 'escuro';

	return (
		<span
			className={`inline-flex shrink-0 items-center select-none ${envolveFundoEscuro
				? 'rounded-xl bg-cor-secundaria px-3.5 py-2 shadow-sutil'
				: ''
				} ${className}`}
		>
			<img
				src={logoDarkTheme}
				alt="AgendaJá"
				draggable={false}
				className={`${alturaClasse} w-auto object-contain`}
			/>
		</span>
	);
}
