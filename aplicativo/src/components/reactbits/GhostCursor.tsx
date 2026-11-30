'use client';

import { useEffect, useRef } from 'react';

export interface GhostCursorProps {
	/** Cor principal da trilha luminosa (hex). */
	color?: string;
	/** Diâmetro base do efeito em pixels. */
	size?: number;
	/** Quantidade máxima de nós na trilha. */
	trailLength?: number;
	/** Inércia do seguimento do cursor (0 a 0.99). */
	inertia?: number;
	/** Intensidade da turbulência/ondulação da fumaça (0 a 2). */
	turbulence?: number;
	/** Velocidade vertical de deriva (negativo sobe, positivo desce). */
	driftSpeed?: number;
	/** Intensidade do brilho difuso (0 a 1). */
	glow?: number;
	/** Suavização nas bordas do contêiner (0 a 1). */
	edgeFade?: number;
	/** Tempo (ms) após parar o cursor antes de iniciar o fade. */
	fadeDelay?: number;
	/** Duração (ms) da transição de fade. */
	fadeDuration?: number;
	className?: string;
}

interface PontoRastro {
	x: number;
	y: number;
	vx: number;
	vy: number;
	idade: number;
	vidaMaxima: number;
	raio: number;
	semente: number;
}

function hexParaRgb(hex: string): [number, number, number] {
	const limpo = hex.replace('#', '').trim();
	if (limpo.length === 3) {
		const r = parseInt(limpo[0] + limpo[0], 16);
		const g = parseInt(limpo[1] + limpo[1], 16);
		const b = parseInt(limpo[2] + limpo[2], 16);
		return [r || 32, g || 201, b || 174];
	}
	if (limpo.length >= 6) {
		const r = parseInt(limpo.slice(0, 2), 16);
		const g = parseInt(limpo.slice(2, 4), 16);
		const b = parseInt(limpo.slice(4, 6), 16);
		return [
			Number.isNaN(r) ? 32 : r,
			Number.isNaN(g) ? 201 : g,
			Number.isNaN(b) ? 174 : b,
		];
	}
	return [32, 201, 174];
}

/**
 * Efeito interativo GhostCursor (ReactBits):
 * rastro fluido luminoso que segue o ponteiro com inércia, turbulência e fade suave.
 */
export function GhostCursor({
	color = '#20c9ae',
	size = 96,
	trailLength = 42,
	inertia = 0.55,
	turbulence = 0.55,
	driftSpeed = -0.35,
	glow = 0.65,
	edgeFade = 0.25,
	fadeDelay = 900,
	fadeDuration = 1200,
	className = '',
}: GhostCursorProps) {
	const canvasRef = useRef<HTMLCanvasElement>(null);

	useEffect(() => {
		const canvas = canvasRef.current;
		const container = canvas?.parentElement;
		if (!canvas || !container) return;

		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
			return;
		}

		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		const [r, g, b] = hexParaRgb(color);
		const pontos: PontoRastro[] = [];

		let largura = container.clientWidth;
		let altura = container.clientHeight;
		let dpr = Math.min(window.devicePixelRatio || 1, 2);

		function redimensionar(): void {
			if (!canvas || !container) return;
			largura = container.clientWidth;
			altura = container.clientHeight;
			dpr = Math.min(window.devicePixelRatio || 1, 2);
			canvas.width = Math.max(1, Math.floor(largura * dpr));
			canvas.height = Math.max(1, Math.floor(altura * dpr));
		}

		redimensionar();
		const observador = new ResizeObserver(redimensionar);
		observador.observe(container);

		const ponteiro = {
			alvoX: largura * 0.5,
			alvoY: altura * 0.5,
			atualX: largura * 0.5,
			atualY: altura * 0.5,
			ativo: false,
			ultimoMovimento: 0,
		};

		function adicionarPonto(x: number, y: number, escala = 1): void {
			pontos.push({
				x,
				y,
				vx: (Math.random() - 0.5) * 0.6 * turbulence,
				vy: driftSpeed + (Math.random() - 0.5) * 0.4 * turbulence,
				idade: 0,
				vidaMaxima: Math.max(24, Math.min(90, trailLength * 1.4)),
				raio: size * (0.45 + Math.random() * 0.35) * escala,
				semente: Math.random() * Math.PI * 2,
			});

			while (pontos.length > Math.max(10, trailLength)) {
				pontos.shift();
			}
		}

		function aoMover(evento: PointerEvent): void {
			if (!container) return;
			const rect = container.getBoundingClientRect();
			const x = evento.clientX - rect.left;
			const y = evento.clientY - rect.top;

			if (!ponteiro.ativo) {
				ponteiro.atualX = x;
				ponteiro.atualY = y;
			}
			ponteiro.alvoX = x;
			ponteiro.alvoY = y;
			ponteiro.ativo = true;
			ponteiro.ultimoMovimento = performance.now();
		}

		function aoClicar(evento: PointerEvent): void {
			if (!container) return;
			const rect = container.getBoundingClientRect();
			const x = evento.clientX - rect.left;
			const y = evento.clientY - rect.top;
			ponteiro.ultimoMovimento = performance.now();
			for (let i = 0; i < 6; i++) {
				adicionarPonto(
					x + (Math.random() - 0.5) * 18,
					y + (Math.random() - 0.5) * 18,
					1.25,
				);
			}
		}

		function aoSair(): void {
			ponteiro.ativo = false;
		}

		container.addEventListener('pointermove', aoMover, { passive: true });
		container.addEventListener('pointerdown', aoClicar, { passive: true });
		container.addEventListener('pointerleave', aoSair, { passive: true });

		let frameId = 0;
		const suavizacao = Math.max(0.05, Math.min(0.45, 1 - inertia * 0.85));

		function renderizar(agora: number): void {
			if (!ctx) return;

			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, largura, altura);

			const tempoInativo = agora - ponteiro.ultimoMovimento;
			let fatorVisibilidade = 1;
			if (!ponteiro.ativo || tempoInativo > fadeDelay) {
				const progressoFade = Math.min(
					1,
					Math.max(0, (tempoInativo - fadeDelay) / Math.max(1, fadeDuration)),
				);
				fatorVisibilidade = 1 - progressoFade;
			}

			if (ponteiro.ativo && fatorVisibilidade > 0.02) {
				const dx = ponteiro.alvoX - ponteiro.atualX;
				const dy = ponteiro.alvoY - ponteiro.atualY;
				ponteiro.atualX += dx * suavizacao;
				ponteiro.atualY += dy * suavizacao;

				const distancia = Math.hypot(dx, dy);
				if (distancia > 1.5 || pontos.length === 0) {
					adicionarPonto(ponteiro.atualX, ponteiro.atualY);
				}
			}

			ctx.save();
			ctx.globalCompositeOperation = 'screen';

			for (let i = pontos.length - 1; i >= 0; i--) {
				const ponto = pontos[i];
				ponto.idade += 1;

				if (ponto.idade >= ponto.vidaMaxima) {
					pontos.splice(i, 1);
					continue;
				}

				const progresso = ponto.idade / ponto.vidaMaxima;
				const onda = Math.sin(ponto.idade * 0.08 + ponto.semente) * 0.35 * turbulence;
				ponto.x += ponto.vx + onda;
				ponto.y += ponto.vy;

				// Atenuação suave nas bordas do contêiner
				let fatorBorda = 1;
				if (edgeFade > 0 && largura > 0 && altura > 0) {
					const margemX = largura * edgeFade * 0.5;
					const margemY = altura * edgeFade * 0.5;
					const distBordaX = Math.min(ponto.x, largura - ponto.x);
					const distBordaY = Math.min(ponto.y, altura - ponto.y);
					fatorBorda = Math.min(
						margemX > 0 ? Math.min(1, Math.max(0, distBordaX / margemX)) : 1,
						margemY > 0 ? Math.min(1, Math.max(0, distBordaY / margemY)) : 1,
					);
				}

				const opacidade =
					(1 - progresso) *
					(1 - progresso) *
					0.24 *
					glow *
					fatorVisibilidade *
					fatorBorda;

				if (opacidade <= 0.003) continue;

				const raioAtual = ponto.raio * (0.7 + progresso * 0.75);
				const gradiente = ctx.createRadialGradient(
					ponto.x,
					ponto.y,
					0,
					ponto.x,
					ponto.y,
					raioAtual,
				);
				gradiente.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${opacidade})`);
				gradiente.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${opacidade * 0.45})`);
				gradiente.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

				ctx.fillStyle = gradiente;
				ctx.beginPath();
				ctx.arc(ponto.x, ponto.y, raioAtual, 0, Math.PI * 2);
				ctx.fill();
			}

			ctx.restore();
			frameId = window.requestAnimationFrame(renderizar);
		}

		frameId = window.requestAnimationFrame(renderizar);

		return () => {
			window.cancelAnimationFrame(frameId);
			observador.disconnect();
			container.removeEventListener('pointermove', aoMover);
			container.removeEventListener('pointerdown', aoClicar);
			container.removeEventListener('pointerleave', aoSair);
		};
	}, [
		color,
		size,
		trailLength,
		inertia,
		turbulence,
		driftSpeed,
		glow,
		edgeFade,
		fadeDelay,
		fadeDuration,
	]);

	return (
		<canvas
			ref={canvasRef}
			aria-hidden="true"
			className={`pointer-events-none absolute inset-0 h-full w-full select-none ${className}`}
		/>
	);
}

export default GhostCursor;
