# Tarefas 003.3: Cadastro de Serviços em Menu Lateral

## Fase 0: Descoberta e Alinhamento (`@grill-me`)
- [x] T00: Ler `constitution.md`, `design-system.md` (v1.1.0), analisar a pasta `@skills` e inspecionar o código do menu lateral implementado no módulo de clientes.
- [x] T01: Rodar a skill `@grill-me` com o usuário para alinhar detalhes de comportamento e reutilização de componentes antes de alterar arquivos.

## Fase 1: Refatoração e Reutilização de Componentes
- [x] T02: Extrair ou reutilizar o componente base de menu lateral usado em clientes (caso ainda esteja acoplado dentro do módulo de clientes, promovê-lo para `aplicativo/src/components/` se fizer sentido).
- [x] T03: Implementar o formulário de criação e edição de serviços dentro do menu lateral utilizando `react-hook-form`, `zod`, `Botao`, `usarCategorias()` e tokens do `design-system.md`.

## Fase 2: Integração na Listagem e Validação DoD
- [x] T04: Conectar o menu lateral na listagem de serviços (botão "+ Novo Serviço" e ação "Editar" nos cards/linhas), com feedback via `src/lib/notificacoes.tsx` e invalidação de cache no TanStack Query.
- [x] T05: Preencher a tabela "Skills consultadas" no `plan.md` e validar a DoD (Cláusula 7.8) em `360px` e desktop.