import type { ReactNode } from 'react';

export interface PropriedadesCard {
	children?: ReactNode;
	className?: string;
	aberto?: boolean;
}

const estiloDestaque = 'border-cor-secundaria/10 shadow-lg';

/**
 * Cartão reutilizável com destaque suave no hover.
 * Com `aberto`, mantém o mesmo estilo do hover de forma fixa.
 */
export function Card({ children, className = '', aberto = false }: PropriedadesCard) {
	return (
		<div
			className={`overflow-hidden rounded-2xl border border-cor-borda/80 bg-cor-superficie shadow-sutil transition-[border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-cor-secundaria/10 hover:shadow-lg motion-reduce:transition-none ${aberto ? estiloDestaque : ''} ${className}`}
		>
			{children}
		</div>
	);
}

export default Card;