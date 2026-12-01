/** Só os dígitos do telefone. */
export function apenasDigitos(valor: string): string {
	return valor.replace(/\D/g, '');
}

/** Máscara brasileira: (81) 99912-3456 ou (81) 3333-4444. */
export function formatarTelefone(valor: string): string {
	const digitos = apenasDigitos(valor).slice(0, 11);

	if (digitos.length <= 2) return digitos ? `(${digitos}` : '';
	if (digitos.length <= 6) return `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
	if (digitos.length <= 10) {
		return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 6)}-${digitos.slice(6)}`;
	}
	return `(${digitos.slice(0, 2)}) ${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

export function telefoneValido(valor: string): boolean {
	const total = apenasDigitos(valor).length;
	return total === 10 || total === 11;
}

/** Link do WhatsApp com DDI do Brasil. */
export function linkWhatsapp(telefone: string): string {
	return `https://wa.me/55${apenasDigitos(telefone)}`;
}
