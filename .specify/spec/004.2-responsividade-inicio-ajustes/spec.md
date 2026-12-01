# Especificação 004.2: Auditoria de Responsividade (Início e Ajustes) e Botões Compactos

## 1. Visão Geral
Corrigir quebras de layout horizontal (`overflow-x`) e implementar a abordagem **mobile-first** (`320px`–`360px` até desktop) nas páginas de **Início** (Home do Cliente e Home da Empresa) e na tela de **Ajustes/Configurações** (com foco especial na sub-aba de Dados da Empresa), reduzindo poluição visual no mobile por meio de botões somente-ícone.

## 2. Requisitos Funcionais
- **RF01 — Evolução do Componente `Botao` (`aplicativo/src/components/ui/Botao.tsx`):**
  - Adicionar prop `apenasIcone?: boolean` (renderiza botão quadrado/compacto apenas com ícone em todas as resoluções) e `ocultarTextoMobile?: boolean` (exibe apenas o ícone em telas `< sm` (`640px`) e mantém ícone + texto em `>= sm`).
  - Garantir acessibilidade obrigatória (Cláusula 7.7): quando o texto estiver oculto no mobile ou ausente, o botão deve possuir `aria-label` (e `title` ou Tooltip) descrevendo a ação, além de área mínima de toque confortável (`h-9 w-9` ou `h-10 w-10`).
  - Aplicar `ocultarTextoMobile` nos botões secundários/ações que já possuem ícones nas telas de Início, Ajustes e cabeçalhos para eliminar estouro lateral.
- **RF02 — Correção Mobile-First nas Telas de Início (Cliente e Empresa):**
  - Eliminar qualquer estouro lateral (`overflow-x`) em `320px` e `360px` tanto na Home do Cliente (`/`) quanto na Home da Empresa (`/empresa`).
  - Ajustar cabeçalhos com múltiplos botões, barras de busca, cards de KPIs e cards de atalho/vitrine para empilharem ou se adaptarem fluidamente sem cortar bordas ou textos.
- **RF03 — Navegação por Abas em Ajustes:**
  - Converter a navbar interna de Ajustes em uma **barra de abas com scroll horizontal suave e barra de rolagem oculta** (`overflow-x-auto scroll-smooth`), garantindo que nenhum item da navegação estoure a largura do container no mobile (`whitespace-nowrap shrink-0`).
- **RF04 — Refatoração Responsiva da Sub-aba "Empresa" em Ajustes:**
  - Reestruturar o formulário e os blocos de visualização da aba **Empresa** dentro de Ajustes (atualmente mal formatados e estourando nas laterais) para seguir o grid mobile-first (`grid-cols-1` no mobile, expandindo no desktop), inputs com `w-full min-w-0` e botões adaptados.
  - Nas demais sub-abas de Ajustes (Agenda/Horários, Categorias), aplicar os botões compactos com ícone no mobile mantendo o texto no desktop.

## 3. Restrições e Governança (Imutáveis)
- **Zero Alteração de Regra de Negócio:** É estritamente proibido alterar lógica de domínio, schemas Zod, endpoints, contratos de API ou chaves/mutações do TanStack Query. O escopo é 100% estrutural, visual e de acessibilidade.
- **Skills Obrigatórias:** O agente deve consultar `.specify/memory/constitution.md`, `.specify/memory/design-system.md` (v1.1.0), analisar a pasta de skills (`@skills` / `.agents/`) selecionando as mesmas skills da especificação `003.3`, executar `@grill-me` caso reste alguma dúvida pontual de UI e preencher a seção **"Skills consultadas"** no `plan.md`.