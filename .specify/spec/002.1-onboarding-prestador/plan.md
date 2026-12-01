# Plano Técnico 002.1: Onboarding do Prestador e Conversão para Cliente

## 1. Backend (`servidor/src/modules/autenticacao/` ou `usuarios/`)
- **Endpoint:** `PATCH /autenticacao/converter-para-cliente` (protegido por `GuardaAutenticacaoGuard` + `GuardaPapeisGuard('prestador')`).
- **Regra no Service (`converterParaCliente(idUsuario: string)`):**
  1. Consultar na tabela `organizacoes` se existe registro com `id_usuario = idUsuario`. Se existir, lançar `ConflictException('Não é possível converter para cliente pois já existe uma empresa vinculada a esta conta.')`.
  2. Atualizar `usuarios.role = 'cliente'` e `atualizado_em = new Date()`.
  3. Gerar novo par de tokens JWT (`token_acesso` e `token_atualizacao`) refletindo `role: 'cliente'` e gravar nos cookies HTTP-only da resposta.
  4. Retornar os dados públicos atualizados do usuário (`{ id, nome, email, telefone, role: 'cliente' }`).

## 2. Frontend (`aplicativo/src/modules/organizacoes/`)
- **Serviço e Mutation (`TanStack Query`):**
  - Adicionar `converterParaCliente()` em `autenticacao.service.ts` e hook `usarConverterParaCliente()` invalidando `['usuario-atual']`, exibindo feedback via `src/lib/notificacoes.tsx` e navegando para `/`.
- **Componente `FluxoOnboardingPrestador.tsx` (`aplicativo/src/modules/organizacoes/components/`):**
  - Estado controlado por etapa: `'fechado' | 'confirmar-papel' | 'aviso-cadastro-empresa'`.
  - Inicia automaticamente em `'confirmar-papel'` quando `usuario?.role === 'prestador'` e `!organizacao` (após o carregamento inicial da query de organização terminar).
  - Utiliza `Dialog` (`shadcn/ui`) com `onInteractOutside` e `onEscapeKeyDown` bloqueados, tokens `bg-cor-superficie`, `text-cor-fonte-primaria`, `text-cor-fonte-secundaria`, `bg-cor-primaria-suave` e componente `Botao` com `carregando={mutation.isPending}`.
- **Integração em `PaginaConfiguracoes.tsx`:**
  - Renderizar `<FluxoOnboardingPrestador />` e, ao clicar em **"Preencher dados da empresa"** no Modal 2, garantir que a aba **Empresa** esteja ativa e dar foco automático no primeiro input do formulário.

## Skills consultadas
| Skill | O que foi aplicado | Arquivos afetados |
|---|---|---|
| `frontend-design` | Modais sequenciais com hierarquia clara, etapa visível (`Etapa 1 de 2` / `2 de 2`) e ações responsivas em 360px | `FluxoOnboardingPrestador.tsx`, `PaginaConfiguracoes.tsx` |
| `web-design-guidelines` | Modal acessível (`role="dialog"`, `aria-modal`, `aria-labelledby`, `aria-describedby`), bloqueio intencional de `Esc`/clique externo, foco inicial e foco automático no formulário | `FluxoOnboardingPrestador.tsx`, `PaginaConfiguracoes.tsx` |
| `motion-design` | Transições de entrada/saída e troca de etapa com `motion/react` respeitando `prefers-reduced-motion` | `FluxoOnboardingPrestador.tsx` |