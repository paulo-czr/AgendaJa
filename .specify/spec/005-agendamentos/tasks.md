# Tarefas 005: Agendamentos

## Fase 1: Banco de Dados

- [x] T01: Adicionar índices em `agendamentos` e gerar a migration (junto com a 006).

## Fase 2: Backend

- [x] T02: Criar `disponibilidade.ts` com as regras puras de horários, capacidade e transições.
- [x] T03: Criar DTOs em `servidor/src/modules/agendamentos/dtos/`.
- [x] T04: Implementar `AgendamentosServico`, `AgendamentosControlador` e `AgendamentosModule`; registrar no `app.module.ts`.
- [x] T05: Criar `disponibilidade.spec.ts` e `agendamentos.service.spec.ts`.

## Fase 3: Frontend — Empresa

- [x] T06: Serviço, hooks e `lib/datas.ts`.
- [x] T07: `PaginaAgendaEmpresa` e `FormularioAgendamento`; rota `/agendamentos` e item do menu habilitado.

## Fase 4: Frontend — Cliente

- [x] T08: `PaginaAgendarServico` (`/vitrine/:idOrganizacao/agendar/:idServico`) e ajuste do botão "Agendar" da vitrine.
- [x] T09: `PaginaMeusAgendamentos` (`/meus-agendamentos`) com cancelamento e link na navegação do cliente.
- [x] T10: Validar o fluxo completo (cliente agenda → empresa confirma/conclui) em 360px e desktop contra um banco PostgreSQL real.
