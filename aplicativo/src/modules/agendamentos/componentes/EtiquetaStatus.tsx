import type { StatusAgendamento } from '../servicos/agendamentosServico';

export const ROTULOS_STATUS: Record<StatusAgendamento, string> = {
	pendente: 'Aguardando confirmação',
	confirmado: 'Confirmado',
	concluido: 'Concluído',
	cancelado: 'Cancelado',
};

const ESTILOS: Record<StatusAgendamento, { fundo: string; ponto: string }> = {
	pendente: { fundo: 'bg-cor-alerta-fundo text-cor-alerta', ponto: 'bg-cor-alerta' },
	confirmado: {
		fundo: 'bg-cor-primaria-suave text-cor-primaria-escura',
		ponto: 'bg-cor-primaria',
	},
	concluido: {
		fundo: 'bg-cor-superficie-neutra text-cor-fonte-primaria',
		ponto: 'bg-cor-fonte-secundaria',
	},
	cancelado: { fundo: 'bg-cor-perigo-fundo text-cor-perigo', ponto: 'bg-cor-perigo' },
};

export function EtiquetaStatus({ status }: { status: StatusAgendamento }) {
	const estilo = ESTILOS[status];
	return (
		<span
			className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${estilo.fundo}`}
		>
			<span className={`size-1.5 rounded-full ${estilo.ponto}`} aria-hidden="true" />
			{ROTULOS_STATUS[status]}
		</span>
	);
}
