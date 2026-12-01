# Tarefas 006: Gestão de Clientes da Empresa

## Fase 1: Banco de Dados

- [x] T01: Criar `clientes.schema.ts`, exportar no `index.ts` e adicionar relações em `relacoes.ts`.
- [x] T02: Apontar `agendamentos.id_cliente` para `clientes.id`, gerar a migration e complementá-la com o SQL de migração dos dados existentes.
- [x] T03: Atualizar `seeds.ts` (fichas e agendamentos de exemplo).

## Fase 2: Backend

- [x] T04: Criar DTOs em `servidor/src/modules/clientes/dtos/`.
- [x] T05: Implementar `ClientesServico`, `ClientesControlador` e `ClientesModule` (CRUD, ficha com histórico e `obterOuCriarParaUsuario`); registrar no `app.module.ts`.
- [x] T06: Criar `clientes.service.spec.ts`.

## Fase 3: Frontend

- [x] T07: Criar `PainelLateral.tsx` e `DialogoConfirmacao.tsx` em `aplicativo/src/components/` e `lib/telefone.ts`.
- [x] T08: Implementar serviço e hooks de clientes.
- [x] T09: Criar `PaginaClientes`, `FormularioCliente` e `FichaCliente` com todos os estados do Art. 7.6.
- [x] T10: Registrar a rota `/clientes` e habilitar o item no `LayoutPainel`.
- [x] T11: Validar em 360px e desktop contra um banco PostgreSQL real.
