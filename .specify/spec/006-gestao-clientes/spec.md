# Especificação 006: Gestão de Clientes da Empresa

## 1. Visão Geral

Permitir que o **prestador** mantenha a carteira de clientes da sua organização: cadastrar, consultar, pesquisar, editar e excluir clientes, e ver o histórico de atendimentos de cada um. Não é um CRM: é uma lista de contatos bem feita, ligada à agenda.

Figma: página "agendamento geral", frames `Clientes`, `Cadastro e edição de cliente` e `Histórico de agendamentos` (desktop e mobile).

### 1.1 Modelo: ficha do cliente

- Cada organização tem as suas **fichas de cliente** (tabela `clientes`). A ficha pertence à empresa: nome, telefone, e-mail (opcional) e observações internas.
- Uma ficha pode estar **vinculada a uma conta** de usuário (`id_usuario`), quando o próprio cliente agenda pelo sistema. A conta continua sendo do cliente: a empresa edita apenas a ficha dela, nunca o login, e-mail ou senha da conta.
- Isso permite que a empresa cadastre quem agenda por telefone ou presencialmente (como no Figma, só com nome e telefone) e que clientes com conta apareçam automaticamente na lista ao agendar.

## 2. Requisitos Funcionais

- **RF01 — Cadastrar cliente:** nome (obrigatório), telefone (obrigatório) e e-mail (opcional), além de observações internas (opcional). Não pode haver duas fichas ativas com o mesmo telefone na mesma empresa.
- **RF02 — Listar clientes:** lista das fichas ativas com nome, telefone, e-mail, último atendimento e próximo agendamento, e indicação de quando o cliente tem conta no AgendaJá.
- **RF03 — Pesquisar:** por nome, telefone ou e-mail, com botão "Limpar".
- **RF04 — Editar cliente:** alterar nome, telefone, e-mail e observações da ficha.
- **RF05 — Excluir cliente:** com diálogo de confirmação. A exclusão é **lógica** (`excluido_em`), preservando o histórico de agendamentos. Clientes com agendamentos futuros ativos (`pendente`/`confirmado`) não podem ser excluídos até que esses agendamentos sejam cancelados.
- **RF06 — Ficha do cliente:** painel com contato (atalhos de ligar, WhatsApp e e-mail), "cliente desde", total de atendimentos concluídos, cancelamentos, próximo agendamento, observações e histórico de agendamentos com a empresa. A partir da ficha é possível **agendar** para o cliente.
- **RF07 — Vínculo automático:** quando um cliente com conta agenda pela vitrine, o sistema usa a ficha já vinculada a ele; se não houver, procura uma ficha sem vínculo com o mesmo e-mail (verificado) ou telefone e a vincula; se não encontrar, cria uma ficha nova. Uma ficha excluída é reativada nesse momento.
- **RF08 — Navegação:** o item **Clientes** do menu (hoje "Em breve") leva à rota `/clientes`.

## 3. Critérios de Aceite

- Somente `prestador` autenticado acessa os endpoints de clientes; `cliente` recebe `403`, sem sessão `401`.
- A organização é sempre resolvida pelo usuário logado; ficha de outra organização (ou excluída) responde `404`.
- Telefone armazenado só com dígitos (10 ou 11), exibido com máscara; e-mail validado e salvo em minúsculas.
- Telefone duplicado em ficha ativa da mesma empresa retorna `409`.
- Excluir cliente com agendamento futuro ativo retorna `409` com mensagem clara.
- Validação com `nestjs-zod`; migrations apenas geradas.
- Interface conforme Constituição (Art. VII): Skeleton, vazio com ação, erro com "Tentar novamente", toasts de sucesso, confirmação antes de excluir, funcional em 360px.

## 4. Decisões

1. **Ficha por empresa + vínculo opcional com conta** (seção 1.1), alinhando o Figma (cadastro só com nome e telefone) com a regra de que o cliente usa a própria conta para acessar o sistema.
2. **Exclusão lógica**, no mesmo padrão dos serviços, para não quebrar o histórico.
3. **Sem vínculo automático no cadastro feito pela empresa:** digitar um e-mail não liga a ficha a uma conta. O vínculo só acontece quando o próprio cliente, logado, agenda (RF07). Isso evita que um e-mail digitado errado exponha agendamentos a outra pessoa.
4. **Busca no próprio navegador** sobre a lista carregada (mesmo padrão da tela de Serviços), adequada ao porte de uma carteira de pequeno negócio.
