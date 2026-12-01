# Plano Técnico 006: Gestão de Clientes da Empresa

## 1. Banco de Dados (Drizzle ORM)

### Nova tabela `clientes` (`servidor/src/database/schemas/clientes.schema.ts`)

- `id`: `serial` (PK)
- `id_organizacao`: `integer` (FK → `organizacoes.id`, notNull, onDelete `cascade`)
- `id_usuario`: `integer` (FK → `usuarios.id`, nullable, onDelete `set null`) — conta vinculada
- `nome`: `varchar(150)` (notNull)
- `telefone`: `varchar(20)` (notNull, somente dígitos)
- `email`: `varchar(255)` (nullable, minúsculas)
- `observacoes`: `text` (nullable)
- `criado_em`, `atualizado_em`: `timestamptz` (defaultNow, notNull)
- `excluido_em`: `timestamptz` (nullable) — exclusão lógica
- Índice em `id_organizacao`; índice único parcial (`id_organizacao`, `id_usuario`) onde `id_usuario` não é nulo.

### Alteração em `agendamentos`

`id_cliente` passa a referenciar `clientes.id` (antes `usuarios.id`). A migration gerada é complementada com SQL de dados que, para cada agendamento existente, cria a ficha (organização do serviço + dados do usuário) e reaponta o `id_cliente` antes da nova FK. `relatorios` não muda.

## 2. API (`servidor/src/modules/clientes/`) — `prestador`

- `GET /clientes` — fichas ativas com `ultimoAtendimento`, `proximoAgendamento`, `totalAgendamentos` e `possuiConta`.
- `GET /clientes/:id` — ficha + métricas (`clienteDesde`, `concluidos`, `cancelados`) + histórico de agendamentos.
- `POST /clientes` — cria (`409` se telefone já existe em ficha ativa).
- `PATCH /clientes/:id` — edita (mesma regra de telefone).
- `DELETE /clientes/:id` — exclusão lógica (`409` se houver agendamento futuro ativo).
- `ClientesServico.obterOuCriarParaUsuario()` — usado pelo módulo de agendamentos para o vínculo automático (RF07).

DTOs `nestjs-zod`: `salvar-cliente.dto.ts` (telefone normalizado para dígitos, 10–11), `respostas.dto.ts`, parâmetro de id.

## 3. Frontend (`aplicativo/src/modules/clientes/`)

- Rota `/clientes` (`RotaProtegida` prestador + `ExigirOrganizacao`); item habilitado no `LayoutPainel`.
- `servicos/clientesServico.ts` e `hooks/usarClientes.ts` (`['clientes']`, `['cliente', id]`), invalidando também `['agendamentos-empresa']`.
- `paginas/PaginaClientes.tsx`: busca, lista (tabela no desktop, cartões no mobile), ações Ver / Editar / Excluir.
- `componentes/FormularioCliente.tsx` (painel lateral do Figma "Cadastrar cliente"), `componentes/FichaCliente.tsx` (painel "Histórico do cliente").
- Componentes compartilhados novos em `aplicativo/src/components/`: `PainelLateral.tsx` (sheet com `motion`, Esc, foco preso, clique fora) e `DialogoConfirmacao.tsx`. Justificativa (Art. 7.3): o projeto não tem os primitivos do shadcn instalados e a Constituição proíbe instalar biblioteca de UI sem emenda; os dois componentes usam apenas `motion` e tokens do tema.
- Máscara/formatação de telefone em `aplicativo/src/lib/telefone.ts`.

## 4. Testes (Jest)

`clientes.service.spec.ts`: telefone duplicado (`409`), exclusão bloqueada por agendamento futuro (`409`), ficha de outra organização (`404`) e vínculo automático (reaproveita ficha por e-mail/telefone).

## 5. Skills consultadas (Art. 7.2.4)

`frontend-design`, `web-design-guidelines` e `motion-design`, além de `.specify/memory/design-system.md`.
