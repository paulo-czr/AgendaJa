# Plano Técnico 005: Agendamentos

## 1. Banco de Dados

Tabela `agendamentos` já existe. Alterações (migration gerada junto com a 006):

- `id_cliente` → FK para `clientes.id` (ver plano 006).
- Índices: (`id_servico`, `data_hora_inicio`) e (`id_cliente`).

## 2. Regras de disponibilidade (`servidor/src/modules/agendamentos/disponibilidade.ts`)

Funções puras, sem banco, para serem testadas isoladamente:

- `FUSO_HORARIO_OFFSET = '-03:00'`; `dataHoraLocal(data, 'HH:MM')` → `Date`; `diaSemanaDe(data)`.
- `gerarHorariosLivres({ data, duracaoServico, passo, dia, bloqueios, agendamentos, capacidade, inicioMinimo })` → lista de `Date`.
- `picoSimultaneo(intervalo, agendamentos)` → maior número de agendamentos ativos ao mesmo tempo dentro do intervalo.
- `transicaoPermitida(atual, nova)`.

## 3. API (`servidor/src/modules/agendamentos/`)

Público:
- `GET /agendamentos/disponibilidade?idServico=&data=YYYY-MM-DD` — horários livres pelas regras do cliente (2 h).

Cliente (`@Papeis('cliente')`):
- `POST /agendamentos/meus` — `{ idServico, dataHoraInicio, observacoes? }` → `pendente`.
- `GET /agendamentos/meus` — agendamentos de todas as fichas vinculadas ao usuário.
- `PATCH /agendamentos/meus/:id/cancelar` — regra das 2 h (`422`).

Prestador (`@Papeis('prestador')`):
- `GET /agendamentos?data=YYYY-MM-DD` — agenda do dia (cliente, serviço, status).
- `GET /agendamentos/horarios-livres?idServico=&data=` — horários livres sem a regra das 2 h.
- `POST /agendamentos` — `{ idCliente, idServico, dataHoraInicio, observacoes? }` → `confirmado`.
- `PATCH /agendamentos/:id/status` — `{ status }` com validação de transição.

Criação em transação com `pg_advisory_xact_lock(id_organizacao)` e revalidação da disponibilidade dentro da trava.

## 4. Frontend

- Empresa (`aplicativo/src/modules/agendamentos/`): rota `/agendamentos` com `PaginaAgendaEmpresa` (navegação de dias, contadores, lista com ações de status) e `FormularioAgendamento` em `PainelLateral` (cliente, serviço, data, horários livres, observações). Botão "Agendar" também na ficha do cliente.
- Cliente: rota `/vitrine/:idOrganizacao/agendar/:idServico` (`PaginaAgendarServico`: próximos 14 dias, horários livres, observação, confirmação) e `/meus-agendamentos` (`PaginaMeusAgendamentos`, com cancelamento). O botão "Agendar" da vitrine e o link "Meus Agendamentos" da navegação do cliente passam a apontar para essas rotas.
- Datas formatadas em pt-BR com `Intl.DateTimeFormat` no fuso `America/Sao_Paulo` (`aplicativo/src/lib/datas.ts`).

## 5. Testes (Jest)

`disponibilidade.spec.ts` (pausa, bloqueio, fora do expediente, dia inativo, capacidade por pico, antecedência de 2 h) e `agendamentos.service.spec.ts` (`422` ao cancelar com menos de 2 h, transições inválidas, cliente não cancela agendamento de outro).

## 6. Skills consultadas (Art. 7.2.4)

`frontend-design`, `web-design-guidelines` e `motion-design`, além de `.specify/memory/design-system.md`.
