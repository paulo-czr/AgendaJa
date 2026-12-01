# Especificação 005.1: Confirmação de Conclusão de Serviço pelo Prestador

## 1. Visão Geral
Permitir que o prestador autenticado marque um agendamento da sua organização como **concluído** a qualquer momento, liberando imediatamente a vaga na capacidade simultânea da agenda, notificando visualmente o cliente sobre o status concluído e acionando (conforme preferência configurada pela empresa) um modal de convite ao preenchimento do relatório técnico interno.

## 2. Requisitos Funcionais
- **RF01 — Confirmação de Conclusão (`PATCH /agendamentos/:id/concluir`):**
  - Permitida exclusivamente para usuários `prestador` proprietários da organização vinculada ao agendamento.
  - Pode ser executada **a qualquer momento** (independente de o horário atual ser anterior ou posterior ao `data_hora_inicio`), desde que o agendamento esteja ativo (`pendente` ou `confirmado`).
  - Bloquear com HTTP `422 Unprocessable Entity` ou `400 Bad Request` caso o agendamento já esteja `cancelado` ou `concluido`.
  - Atualiza `status = 'concluido'` e preenche `concluido_em` com `timestamp with timezone` (`new Date()`).
- **RF02 — Liberação Imediata de Capacidade:**
  - Como apenas agendamentos `pendente` e `confirmado` consomem vagas simultâneas (Artigo V, 5.2), a transição para `concluido` libera automaticamente a vaga para o horário correspondente.
- **RF03 — Modal Condicional de Relatório Pós-Atendimento:**
  - Após concluir o serviço com sucesso no painel do prestador, verificar a preferência `exibir_modal_relatorio_ao_concluir` da organização.
  - Se `true` (padrão), abrir um modal (`Dialog` shadcn/ui) perguntando se o prestador deseja registrar o relatório técnico do atendimento agora (**"Preencher relatório"** -> abre formulário/menu lateral de relatório vinculado ao agendamento/cliente/serviço; **"Agora não"** -> fecha o modal).
  - Se `false`, apenas exibir o toast de sucesso via `src/lib/notificacoes.tsx` sem abrir o modal.
- **RF04 — Configuração de Exibição do Modal:**
  - Adicionar um controle (`Switch` shadcn/ui) na página de **Configurações** (aba Agenda/Preferências) permitindo ativar ou desativar o comportamento *"Perguntar se deseja preencher relatório ao concluir um serviço"*.
- **RF05 — Visibilidade e Privacidade entre Papéis:**
  - **Cliente:** Visualiza apenas o badge/status **"Concluído"** na sua listagem de agendamentos.
  - **Prestador:** Acesso exclusivo aos relatórios técnicos (criação, leitura e histórico), protegidos por `GuardaPapeisGuard('prestador')` e validação de organização.

## 3. Critérios de Aceite e Governança
- Respeitar `.specify/memory/constitution.md` (código 100% em português com sufixos NestJS em inglês, `nestjs-zod`, TanStack Query e testes unitários focados no Jest).
- Respeitar `.specify/memory/design-system.md` (v1.1.0), consultar `@skills` e preencher a seção **"Skills consultadas"** no `plan.md` antes de marcar a DoD como concluída.