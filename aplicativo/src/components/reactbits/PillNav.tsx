'use client';

import { motion, useReducedMotion } from 'motion/react';
import {
	useId,
	useRef,
	useState,
	type KeyboardEvent,
	type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';

export interface PillNavItem<Id extends string = string> {
	id: Id;
	label: ReactNode;
	href?: string;
	badge?: ReactNode;
	ariaLabel?: string;
	disabled?: boolean;
}

export interface PillNavProps<Id extends string = string> {
	items: readonly PillNavItem<Id>[];
	activeId: Id;
	onSelect?: (id: Id) => void;
	logo?: ReactNode;
	variant?: 'escuro' | 'claro';
	size?: 'sm' | 'md';
	ariaLabel?: string;
	idPrefix?: string;
	panelIdPrefix?: string;
	className?: string;
}

const CONTAINER_POR_VARIANTE = {
	escuro:
		'bg-cor-secundaria border border-cor-secundaria-borda/80 text-cor-fonte-invertida-suave shadow-sutil',
	claro:
		'bg-cor-fundo border border-cor-borda text-cor-fonte-secundaria',
} as const;

const PILL_ATIVA_POR_VARIANTE = {
	escuro: 'bg-cor-superficie shadow-sutil',
	claro: 'bg-cor-secundaria shadow-sutil',
} as const;

const TEXTO_ATIVO_POR_VARIANTE = {
	escuro: 'text-cor-fonte-primaria',
	claro: 'text-cor-fonte-invertida',
} as const;

const HOVER_FILL_POR_VARIANTE = {
	escuro: 'bg-cor-secundaria-suave',
	claro: 'bg-cor-superficie',
} as const;

const TEXTO_HOVER_POR_VARIANTE = {
	escuro: 'text-cor-fonte-invertida',
	claro: 'text-cor-fonte-primaria',
} as const;

const TAMANHO_ITEM = {
	sm: 'px-3.5 py-1.5 text-xs',
	md: 'px-4 py-2 text-xs sm:text-[13px]',
} as const;

/**
 * Navegação em pílula inspirada no PillNav do ReactBits:
 * indicador ativo deslizante (layoutId) + preenchimento ascendente no hover.
 */
export function PillNav<Id extends string = string>({
	items,
	activeId,
	onSelect,
	logo,
	variant = 'escuro',
	size = 'md',
	ariaLabel = 'Navegação',
	idPrefix,
	panelIdPrefix,
	className = '',
}: PillNavProps<Id>) {
	const instanceId = useId();
	const prefersReducedMotion = useReducedMotion();
	const [hoveredId, setHoveredId] = useState<Id | null>(null);
	const itemRefs = useRef<Map<Id, HTMLElement>>(new Map());

	function handleKeyDown(
		evento: KeyboardEvent<HTMLElement>,
		indiceAtual: number,
	): void {
		const habilitados = items.filter((item) => !item.disabled);
		if (habilitados.length === 0) return;

		const indiceHabilitado = habilitados.findIndex(
			(item) => item.id === items[indiceAtual].id,
		);
		let proximoIndice: number | null = null;

		switch (evento.key) {
			case 'ArrowRight':
				proximoIndice = (indiceHabilitado + 1) % habilitados.length;
				break;
			case 'ArrowLeft':
				proximoIndice =
					(indiceHabilitado - 1 + habilitados.length) % habilitados.length;
				break;
			case 'Home':
				proximoIndice = 0;
				break;
			case 'End':
				proximoIndice = habilitados.length - 1;
				break;
			default:
				return;
		}

		evento.preventDefault();
		const proximoItem = habilitados[proximoIndice];
		onSelect?.(proximoItem.id);
		itemRefs.current.get(proximoItem.id)?.focus();
	}

	return (
		<nav
			aria-label={ariaLabel}
			className={`inline-flex max-w-full items-center gap-1.5 overflow-x-auto scroll-smooth sem-barra-rolagem rounded-full p-1.5 [touch-action:pan-x] ${CONTAINER_POR_VARIANTE[variant]} ${className}`}
		>
			{logo && (
				<div className="flex shrink-0 items-center pl-2 pr-1">{logo}</div>
			)}

			<div
				role="tablist"
				aria-label={ariaLabel}
				className="flex items-center gap-1"
			>
				{items.map((item, indice) => {
					const isActive = item.id === activeId;
					const isHovered = hoveredId === item.id && !isActive && !item.disabled;

					const textoClasse = isActive
						? TEXTO_ATIVO_POR_VARIANTE[variant]
						: isHovered
							? TEXTO_HOVER_POR_VARIANTE[variant]
							: '';

					const classesBase = `relative inline-flex shrink-0 items-center justify-center gap-2 overflow-hidden rounded-full font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cor-primaria ${TAMANHO_ITEM[size]} ${textoClasse} ${item.disabled ? 'cursor-not-allowed opacity-45' : 'cursor-pointer'
						}`;

					const conteudo = (
						<>
							{/* Preenchimento ascendente no hover (estilo PillNav ReactBits) */}
							{!isActive && (
								<motion.span
									aria-hidden="true"
									initial={false}
									animate={{
										y: isHovered ? '0%' : '105%',
										opacity: isHovered ? 1 : 0,
									}}
									transition={
										prefersReducedMotion
											? { duration: 0 }
											: { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
									}
									className={`pointer-events-none absolute inset-0 rounded-full ${HOVER_FILL_POR_VARIANTE[variant]}`}
								/>
							)}

							{/* Pílula ativa deslizante */}
							{isActive && (
								<motion.span
									layoutId={`pill-nav-active-${instanceId}`}
									aria-hidden="true"
									transition={
										prefersReducedMotion
											? { duration: 0 }
											: { type: 'spring', stiffness: 420, damping: 34 }
									}
									className={`pointer-events-none absolute inset-0 rounded-full ${PILL_ATIVA_POR_VARIANTE[variant]}`}
								/>
							)}

							{/* Conteúdo do item */}
							<span className="relative z-10 inline-flex items-center gap-1.5 tabular-nums">
								<span>{item.label}</span>
								{item.badge}
							</span>
						</>
					);

					const commonProps = {
						id: idPrefix ? `${idPrefix}-${item.id}` : undefined,
						role: 'tab' as const,
						'aria-selected': isActive,
						'aria-controls': panelIdPrefix
							? `${panelIdPrefix}-${item.id}`
							: undefined,
						'aria-label': item.ariaLabel,
						tabIndex: isActive ? 0 : -1,
						onMouseEnter: () => setHoveredId(item.id),
						onMouseLeave: () =>
							setHoveredId((atual) => (atual === item.id ? null : atual)),
						onKeyDown: (evento: KeyboardEvent<HTMLElement>) =>
							handleKeyDown(evento, indice),
						className: classesBase,
					};

					if (item.href && !onSelect) {
						return (
							<Link
								key={item.id}
								to={item.href}
								ref={(el) => {
									if (el) itemRefs.current.set(item.id, el);
									else itemRefs.current.delete(item.id);
								}}
								{...commonProps}
							>
								{conteudo}
							</Link>
						);
					}

					return (
						<button
							key={item.id}
							type="button"
							disabled={item.disabled}
							ref={(el) => {
								if (el) itemRefs.current.set(item.id, el);
								else itemRefs.current.delete(item.id);
							}}
							onClick={() => {
								if (!item.disabled) onSelect?.(item.id);
							}}
							{...commonProps}
						>
							{conteudo}
						</button>
					);
				})}
			</div>
		</nav>
	);
}

export default PillNav;
