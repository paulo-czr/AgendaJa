# Tarefas 005.1: Confirmação de Conclusão de Serviço

## Fase 0: Leitura de Contexto e Alinhamento
- [x] T00: Ler `.specify/memory/constitution.md`, `.specify/memory/design-system.md` (v1.1.0), consultar `@skills` (mesmas skills de UI/design das specs anteriores) e inspecionar schemas/módulos atuais de `agendamentos`, `organizacoes` e `relatorios`.
- [x] T01: Executar `@grill-me` apenas se surgir alguma dúvida pontual de integração com o módulo de relatórios existente.

## Fase 1: Banco de Dados e Backend
- [x] T02: Atualizar schema `agendamentos` (status `'concluido'` + `concluido_em` `timestamp with timezone`) e adicionar `exibir_modal_relatorio_ao_concluir` (default `true`) nas configurações da organização. Gerar e aplicar migration no Supabase.
- [x] T03: Implementar `concluirAgendamento(idAgendamento, idUsuario)` no `AgendamentosService` (validando posse da empresa, permitindo conclusão a qualquer horário para status `pendente`/`confirmado` e bloqueando `cancelado`/`concluido`) e expor `PATCH /agendamentos/:id/concluir`.
- [x] T04: Atualizar DTO e endpoint de configurações da organização para persistir `exibir_modal_relatorio_ao_concluir` e revisar guards de `relatorios` garantindo acesso exclusivo ao `prestador`.

## Fase 2: Testes Unitários Críticos (Jest)
- [x] T05: Atualizar `agendamentos.service.spec.ts` cobrindo: conclusão bem-sucedida com gravação de `concluido_em`, liberação imediata da vaga na capacidade simultânea após conclusão e bloqueio ao tentar concluir agendamento já cancelado ou de outra organização.

## Fase 3: Frontend — Botão Concluir, Modal Condicional e Configuração
- [x] T06: Implementar `usarConcluirAgendamento` com TanStack Query e adicionar ação **"Concluir"** na agenda do prestador (usando `Botao` com `ocultarTextoMobile` e toast via `src/lib/notificacoes.tsx`).
- [x] T07: Criar `ModalConfirmarRelatorioPosConclusao.tsx` seguindo `design-system.md` v1.1.0 e conectá-lo à preferência `exibir_modal_relatorio_ao_concluir` da organização.
- [x] T08: Adicionar o controle de ativação/desativação do modal de relatório na página de Configurações e garantir que o cliente visualize apenas o status **"Concluído"** na sua agenda.

## Fase 4: Validação Final (DoD)
- [x] T09: Preencher a tabela "Skills consultadas" no `plan.md` e validar a DoD (Cláusula 7.8) em `360px` e desktop.