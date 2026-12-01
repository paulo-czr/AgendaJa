# Especificação 003.3: Cadastro e Edição de Serviços em Menu Lateral

## 1. Visão Geral
Refatorar a interface de criação e edição de serviços no painel da empresa para utilizar o mesmo padrão de **Menu Lateral (Sheet/Drawer)** implementado no módulo de clientes, garantindo consistência visual, reutilização máxima de componentes existentes e aderência total ao `design-system.md` v1.1.0.

## 2. Requisitos Funcionais
- **RF01 — Padronização com o Módulo de Clientes:** Substituir o formulário em página separada ou modal antigo de serviços pelo mesmo componente/padrão de menu lateral utilizado no cadastro de clientes.
- **RF02 — Criação e Edição Unificadas:** O menu lateral deve suportar tanto o modo **Criar Serviço** (acionado pelo botão principal da listagem) quanto o modo **Editar Serviço** (acionado ao clicar em editar em um item da lista, preenchendo os campos automaticamente).
- **RF03 — Campos e Validação:** Manter todos os campos previstos no catálogo de serviços (`nome_servico`, `id_categoria` via `<select>` populado pelo TanStack Query, `descricao_servico`, `preco_centavos` com máscara monetária `R$`, `duracao_minutos` inteiro >= 1 e status `ativo` na edição), validados com `react-hook-form` + `zod`.
- **RF04 — Reutilização de Componentes:** Reaproveitar ao máximo os componentes de UI já criados no módulo de clientes e em `aplicativo/src/components/` (cabeçalho do painel lateral, estrutura de campos, rodapé fixo com `Botao` nas variantes `outline` para Cancelar e `primario` com estado `carregando` para Salvar).
- **RF05 — Feedback e Sincronização:** Ao salvar com sucesso, fechar o menu lateral automaticamente, invalidar a query `['meus-servicos']` no TanStack Query e exibir toast via `src/lib/notificacoes.tsx`.

## 3. Governança e Skills Obrigatórias
- Antes de escrever código, o agente deve:
  1. Consultar `.specify/memory/constitution.md` e `.specify/memory/design-system.md`;
  2. Analisar as skills disponíveis na pasta de skills (`@skills` / `.agents/`) e selecionar as mais adequadas;
  3. Executar a skill **`@grill-me`** para validar dúvidas ou decisões de interface com o usuário antes da implementação;
  4. Preencher a tabela **"Skills consultadas"** no `plan.md` (Cláusula 7.2.4).