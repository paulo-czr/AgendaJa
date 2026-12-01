# Tarefas 004.2: Auditoria de Responsividade e Botões Compactos

## Fase 0: Leitura de Contexto e Análise
- [x] T00: Ler `.specify/memory/constitution.md`, `.specify/memory/design-system.md` (v1.1.0), consultar `@skills` (mesmas skills da spec `003.3`) e inspecionar os arquivos atuais das duas telas de Início e de todas as abas de Ajustes.
- [x] T01: Rodar `@grill-me` apenas se houver ambiguidade visual específica após ler os arquivos atuais; caso contrário, seguir direto para a execução.

## Fase 1: Evolução do Componente `Botao` e Utilitários CSS
- [x] T02: Adicionar `apenasIcone` e `ocultarTextoMobile` (com fallback automático de `aria-label` e proporção quadrada no mobile) em `aplicativo/src/components/ui/Botao.tsx`.
- [x] T03: Adicionar a classe utilitária `.sem-barra-rolagem` em `aplicativo/src/app/estilos.css` respeitando o `design-system.md`.

## Fase 2: Correção Mobile-First das Telas de Início
- [x] T04: Corrigir estouros horizontais, cabeçalhos e grids na **Home do Cliente** (`/`) para `320px`–`360px` e aplicar `ocultarTextoMobile` nos botões aplicáveis.
- [x] T05: Corrigir estouros horizontais, cabeçalhos, botões de ação (ex: copiar link) e cards na **Home da Empresa** (`/empresa`) mantendo integridade total dos dados do TanStack Query.

## Fase 3: Refatoração Responsiva da Tela de Ajustes
- [x] T06: Transformar a navbar interna de Ajustes em uma barra de abas com scroll horizontal suave e barra de rolagem oculta.
- [x] T07: Refatorar a sub-aba **Empresa** dentro de Ajustes eliminando quebras de grid/largura no mobile, e aplicar `ocultarTextoMobile` nos botões com ícone das demais sub-abas.

## Fase 4: Validação Final (DoD)
- [x] T08: Preencher a tabela "Skills consultadas" no `plan.md` e validar a DoD (Cláusula 7.8) em `360px` e desktop, garantindo que nenhuma regra de negócio ou chamada de API foi alterada.