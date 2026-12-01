# Especificação 002.1: Fluxo de Onboarding e Confirmação de Papel do Prestador

## 1. Visão Geral
Quando um usuário com papel `prestador` acessa `PaginaConfiguracoes.tsx` sem possuir uma organização cadastrada (estado de primeiro cadastro), o sistema deve guiá-lo por um fluxo sequencial de dois modais para confirmar seu perfil como Prestador de Serviço, orientar a conclusão do cadastro da empresa ou permitir a conversão imediata da conta para `cliente`.

## 2. Requisitos Funcionais
- **RF01 — Gatilho de Primeiro Cadastro (`PaginaConfiguracoes.tsx`):** Detectar automaticamente quando o usuário autenticado possui `role === 'prestador'` e ainda não possui organização vinculada no banco de dados.
- **RF02 — Modal 1 (Confirmação de Tipo de Conta):**
  - Exibir mensagem clara informando que a conta foi cadastrada como **Prestadora de Serviço** e perguntando se essa informação está correta.
  - Ações do Modal 1:
    - Botão **`Sim, continuar`** (variante `primario`): fecha o Modal 1 e abre imediatamente o Modal 2.
    - Botão **`Não, sou cliente`** (variante `outline` ou `ghost`): aciona a conversão da conta para `cliente` (com confirmação ou execução direta) e redireciona para a Home do Cliente (`/`).
- **RF03 — Modal 2 (Obrigatoriedade do Cadastro da Empresa):**
  - Informar que, para prosseguir e utilizar o painel do sistema, é obrigatório concluir o cadastro dos dados da empresa na tela de Configurações.
  - Ações do Modal 2:
    - Botão **`Preencher dados da empresa`** (variante `primario`): fecha o modal e libera/foca o formulário de cadastro da empresa na `PaginaConfiguracoes.tsx`.
    - Botão **`Sou cliente`** (variante `secundario` ou `outline`): converte o cadastro do usuário de `prestador` para `cliente`.
- **RF04 — Conversão Segura de Papel (`prestador` -> `cliente`):**
  - Atualizar `role = 'cliente'` na tabela `usuarios` no PostgreSQL.
  - Bloquear a conversão com HTTP `409 Conflict` caso o usuário já possua uma organização cadastrada.
  - Reemitir os cookies HTTP-only (`token_acesso` e `token_atualizacao`) com a `role` atualizada, invalidar o cache `['usuario-atual']` no TanStack Query, exibir toast via `src/lib/notificacoes.tsx` e redirecionar para `/`.

## 3. Critérios de Aceite e Governança
- Os modais devem utilizar o primitivo `Dialog` (shadcn/ui), o componente `Botao.tsx`, ícones `lucide-react` e estritamente os tokens do `.specify/memory/design-system.md` (v1.1.0).
- Os modais não devem fechar por clique externo ou tecla `Esc` enquanto a decisão estiver pendente.
- Seguir `.specify/memory/constitution.md` (código em português, sufixos NestJS em inglês, `@skills` e `@grill-me` antes de codificar).