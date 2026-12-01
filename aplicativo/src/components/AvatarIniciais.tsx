interface PropriedadesAvatarIniciais {
	nome: string;
	tamanho?: 'medio' | 'grande';
}

const TONS = [
	'bg-cor-secundaria text-cor-primaria-suave',
	'bg-cor-primaria-suave text-cor-primaria-escura',
	'bg-cor-primaria-escura text-cor-primaria-suave',
] as const;

export function iniciais(nome: string): string {
	// Considera só palavras com letras: "João (balcão)" vira "JB", não "J(".
	const palavras = nome
		.split(/\s+/)
		.map((palavra) => palavra.replace(/[^\p{L}]/gu, ''))
		.filter(Boolean);
	const primeira = palavras[0]?.[0] ?? '?';
	const ultima = palavras.length > 1 ? palavras[palavras.length - 1][0] : '';
	return `${primeira}${ultima}`.toUpperCase();
}

/** Avatar com iniciais, nas três combinações de cor do Figma (tela Clientes). */
export function AvatarIniciais({ nome, tamanho = 'medio' }: PropriedadesAvatarIniciais) {
	const soma = [...nome].reduce((total, letra) => total + letra.charCodeAt(0), 0);
	const tom = TONS[soma % TONS.length];

	return (
		<span
			aria-hidden="true"
			className={`grid shrink-0 place-items-center rounded-full font-semibold ${tom} ${
				tamanho === 'grande' ? 'size-12 text-sm' : 'size-9 text-[11px]'
			}`}
		>
			{iniciais(nome)}
		</span>
	);
}
