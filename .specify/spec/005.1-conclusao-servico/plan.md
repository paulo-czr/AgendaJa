# Plano Técnico 005.1: Confirmação de Conclusão de Serviço

## 1. Banco de Dados (Drizzle ORM + Supabase)
- **Tabela `agendamentos` (`servidor/src/database/schemas/agendamentos.ts`):**
  - Garantir que o enum `status_agendamento` inclua `'concluido'`.
  - Adicionar coluna `concluido_em`: `timestamp('concluido_em', { withTimezone: true })` (nullable).
- **Tabela de Configurações da Agenda / Organização:**
  - Adicionar coluna `exibir_modal_relatorio_ao_concluir`: `boolean('exibir_modal_relatorio_ao_concluir').notNull().default(true)`.
- Gerar e aplicar migration via `drizzle-kit`.

## 2. Backend (`servidor/src/modules/`)
- **Módulo `agendamentos` (`agendamentos.service.ts` & `agendamentos.controller.ts`):**
  - Endpoint `PATCH /agendamentos/:id/concluir` protegido por `GuardaAutenticacaoGuard` + `GuardaPapeisGuard('prestador')`.
  - Validar que o agendamento pertence à organização do prestador autenticado e que seu status atual é `'pendente'` ou `'confirmado'`.
  - Atualizar `status = 'concluido'`, `concluido_em = new Date()` e `atualizado_em = new Date()`.
  - Garantir que `calcularDisponibilidade()` filtre estritamente `inArray(agendamentos.status, ['pendente', 'confirmado'])` para liberar imediatamente a vaga.
- **Módulo `organizacoes` (Configurações):**
  - Expor e aceitar atualização do campo booleano `exibir_modal_relatorio_ao_concluir` no DTO (`nestjs-zod`) e endpoint de configurações da organização.
- **Módulo `relatorios`:**
  - Garantir que todos os endpoints possuam `GuardaPapeisGuard('prestador')` e bloqueiem qualquer acesso de usuários com `role === 'cliente'`.

## 3. Frontend (`aplicativo/src/modules/`)
- **Agenda do Prestador (`aplicativo/src/modules/agendamentos/`):**
  - Adicionar botão **"Concluir"** (`Botao` com `ocultarTextoMobile` e ícone `CheckCircle2` do `lucide-react`) nos cards/linhas de agendamentos `pendente` ou `confirmado`.
  - Mutation `usarConcluirAgendamento()` (TanStack Query) invalidando `['agendamentos-empresa']` e `['resumo-empresa']`, exibindo toast via `src/lib/notificacoes.tsx`.
  - Criar `ModalConfirmarRelatorioPosConclusao.tsx` (`Dialog` shadcn/ui, responsivo a partir de `320px`/`360px`, tokens do `design-system.md` v1.1.0), aberto condicionalmente quando `configuracao?.exibir_modal_relatorio_ao_concluir !== false`.
- **Configurações (`aplicativo/src/modules/organizacoes/`):**
  - Adicionar opção com `Switch` (shadcn/ui) na aba de configurações da agenda para habilitar/desabilitar o modal de relatório após conclusão.
- **Visão do Cliente:**
  - Atualizar componente de badge de status do agendamento para exibir **"Concluído"** com os tokens `bg-cor-primaria-suave text-cor-primaria-escura` (ou `text-cor-sucesso`), sem exibir botões ou links de relatório.

## Skills consultadas
| Skill | O que foi aplicado | Arquivos afetados |
|---|---|---|
| `grill-me` | Alinhamento sobre criação do endpoint `POST /relatorios` e formulário integrado ao modal pós-conclusão | `relatorios.*`, `ModalConfirmarRelatorioPosConclusao.tsx` |
| `frontend-design` | Hierarquia clara do convite pós-conclusão, badge de status Concluído e switch semântico em Configurações | `ModalConfirmarRelatorioPosConclusao.tsx`, `EtiquetaStatus.tsx`, `CartoesConfiguracoes.tsx` |
| `web-design-guidelines` | Botão `Concluir` com `ocultarTextoMobile`, `role="dialog"` / `role="switch"` acessíveis, erros inline e layout responsivo 360px | `PaginaAgendaEmpresa.tsx`, `ModalConfirmarRelatorioPosConclusao.tsx`, `CartoesConfiguracoes.tsx` |
| `motion-design` | Transições suaves no modal pós-conclusão respeitando `prefers-reduced-motion` | `ModalConfirmarRelatorioPosConclusao.tsx` |