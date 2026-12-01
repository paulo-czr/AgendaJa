import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DialogoConfirmacao } from '../../../components/DialogoConfirmacao';
import { notificar } from '../../../lib/notificacoes';
import { obterMensagemErro } from '../../../lib/obter-mensagem-erro';
import { AcaoFormulario } from '../componentes/AcaoFormulario';
import { CampoTexto } from '../componentes/CampoTexto';
import { CartaoAutenticacao } from '../componentes/CartaoAutenticacao';
import { usarAutenticacao } from '../hooks/usarAutenticacao';
import type { PapelUsuario } from '../servicos/autenticacaoServico';

export function PaginaCadastro() {
	const [nome, definirNome] = useState('');
	const [email, definirEmail] = useState('');
	const [senha, definirSenha] = useState('');
	const [telefone, definirTelefone] = useState('');
	const [role, definirRole] = useState<PapelUsuario>('cliente');
	const [confirmandoCliente, definirConfirmandoCliente] = useState(false);
	const autenticacao = usarAutenticacao();
	const navegar = useNavigate();

	function executarCadastro(): void {
		autenticacao.cadastrar.mutate(
			{ nome, email, senha, telefone, role },
			{
				onSuccess: (resposta) => {
					definirConfirmandoCliente(false);
					notificar.sucesso(resposta.mensagem);
					navegar('/verificar-email', { replace: true });
				},
				onError: (falha) => {
					definirConfirmandoCliente(false);
					notificar.erro(obterMensagemErro(falha));
				},
			},
		);
	}

	function enviarFormulario(evento: FormEvent<HTMLFormElement>): void {
		evento.preventDefault();
		if (role === 'cliente') {
			definirConfirmandoCliente(true);
			return;
		}
		executarCadastro();
	}

	return (
		<CartaoAutenticacao
			titulo="Crie sua conta"
			descricao="Preencha seus dados. Enviaremos um link para confirmar seu e-mail."
		>
			<form className="space-y-4" onSubmit={enviarFormulario}>
				<CampoTexto
					id="nome"
					rotulo="Nome completo"
					autoComplete="name"
					value={nome}
					onChange={(evento) => definirNome(evento.target.value)}
					maxLength={150}
					required
				/>
				<CampoTexto
					id="email"
					rotulo="E-mail"
					type="email"
					placeholder="exemplo@estudante.ifto.edu.br"
					autoComplete="email"
					value={email}
					onChange={(evento) => definirEmail(evento.target.value)}
					required
				/>
				<CampoTexto
					id="telefone"
					rotulo="Telefone"
					type="tel"
					autoComplete="tel"
					value={telefone}
					onChange={(evento) => definirTelefone(evento.target.value)}
					maxLength={20}
					required
				/>
				<CampoTexto
					id="senha"
					rotulo="Senha (mínimo de 8 caracteres)"
					type="password"
					autoComplete="new-password"
					value={senha}
					onChange={(evento) => definirSenha(evento.target.value)}
					minLength={8}
					maxLength={72}
					required
				/>
				<label
					className="block space-y-2 text-xs font-medium text-cor-fonte-primaria"
					htmlFor="role"
				>
					Tipo de conta
					<select
						id="role"
						className="h-11 w-full rounded-lg border border-cor-borda bg-cor-fundo px-3 text-[13px] text-cor-fonte-primaria transition-colors focus:border-cor-primaria focus:bg-cor-superficie focus:outline-none focus:ring-2 focus:ring-cor-primaria/20"
						value={role}
						onChange={(evento) => {
							if (
								evento.target.value === 'cliente' ||
								evento.target.value === 'prestador'
							) {
								definirRole(evento.target.value);
							}
						}}
					>
						<option value="cliente">Cliente</option>
						<option value="prestador">Prestador</option>
					</select>
				</label>
				<AcaoFormulario
					type="submit"
					carregando={autenticacao.cadastrar.isPending}
				>
					Criar conta
				</AcaoFormulario>
			</form>
			<p className="mt-6 text-center text-[13px] text-cor-fonte-secundaria">
				Já tem uma conta?{' '}
				<Link
					className="font-semibold text-cor-primaria-escura hover:underline"
					to="/entrar"
				>
					Entrar
				</Link>
			</p>
			<DialogoConfirmacao
				aberto={confirmandoCliente}
				titulo="Deseja prosseguir como cliente?"
				textoConfirmar="Sim, criar como cliente"
				textoCancelar="Alterar tipo de conta"
				variante="primario"
				carregando={autenticacao.cadastrar.isPending}
				aoConfirmar={executarCadastro}
				aoCancelar={() => {
					definirConfirmandoCliente(false);
					window.setTimeout(() => document.getElementById('role')?.focus(), 50);
				}}
			>
				Contas de{' '}
				<strong className="font-semibold text-cor-fonte-primaria">cliente</strong>{' '}
				são usadas para buscar empresas e agendar horários. Se você deseja
				cadastrar um estabelecimento para oferecer serviços, selecione{' '}
				<strong className="font-semibold text-cor-fonte-primaria">
					Prestador
				</strong>
				.
			</DialogoConfirmacao>
		</CartaoAutenticacao>
	);
}
