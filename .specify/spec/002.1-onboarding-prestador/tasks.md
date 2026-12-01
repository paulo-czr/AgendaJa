# Tarefas 002.1: Onboarding do Prestador e Conversão para Cliente

## Fase 0: Leitura de Contexto e Alinhamento
- [x] T00: Ler `.specify/memory/constitution.md`, `.specify/memory/design-system.md` (v1.1.0), consultar `@skills` e inspecionar `PaginaConfiguracoes.tsx` e o módulo de autenticação no `servidor/`.
- [x] T01: Executar `@grill-me` se houver qualquer dúvida pontual de UX ou fluxo antes de editar os arquivos.

## Fase 1: Backend — Conversão de Papel e Reemissão de Cookies
- [x] T02: Implementar `converterParaCliente(idUsuario: string)` no service de autenticação/usuários validando ausência de organização vinculada e atualizando `role = 'cliente'`.
- [x] T03: Expor `PATCH /autenticacao/converter-para-cliente` no controller reemitindo os cookies HTTP-only com o novo payload JWT.
- [x] T04: Atualizar a suíte de testes unitários (`autenticacao.service.spec.ts`) cobrindo: conversão bem-sucedida para cliente e bloqueio (`409`) quando já existir organização cadastrada.

## Fase 2: Frontend — Modais Sequenciais na `PaginaConfiguracoes.tsx`
- [x] T05: Criar mutation `usarConverterParaCliente` com TanStack Query, toast via `src/lib/notificacoes.tsx` e redirecionamento para `/`.
- [x] T06: Criar `FluxoOnboardingPrestador.tsx` implementando o Modal 1 (confirmação de Prestadora de Serviço) e o Modal 2 (obrigatoriedade de concluir cadastro da empresa + botão "Sou cliente") seguindo o `design-system.md` (mobile-first `360px` + desktop).
- [x] T07: Integrar `FluxoOnboardingPrestador.tsx` em `PaginaConfiguracoes.tsx` garantindo foco automático no formulário da empresa ao fechar o Modal 2.

## Fase 3: Validação Final (DoD)
- [x] T08: Preencher a tabela "Skills consultadas" no `plan.md` e validar a DoD (Cláusula 7.8) em `360px` e desktop.