# Especificação 005: Agendamentos

## 1. Visão Geral

Permitir que clientes agendem serviços pela vitrine pública e que a empresa gerencie a sua agenda: ver os atendimentos do dia, criar agendamentos para clientes cadastrados (telefone/balcão), confirmar, concluir e cancelar. A disponibilidade respeita a grade semanal, a pausa, os bloqueios e a capacidade simultânea definidos em `002-organizacoes-config` (Constituição, Art. 5.1 a 5.3).

Os agendamentos pertencem a uma **ficha de cliente** da organização (ver `006-gestao-clientes`).

## 2. Requisitos Funcionais

- **RF01 — Horários disponíveis:** para um serviço ativo e uma data, o sistema lista os horários livres. Um horário `[início, início + duração do serviço]` é livre quando:
  - o dia está ativo na grade e o intervalo cabe entre a abertura e o encerramento;
  - não cruza a pausa nem nenhum bloqueio pontual;
  - o número máximo de agendamentos ativos (`pendente`/`confirmado`) acontecendo ao mesmo tempo dentro do intervalo é menor que a `capacidade_simultanea`;
  - está no futuro (para o cliente, com pelo menos **2 horas** de antecedência).
  Os horários de início são gerados em passos iguais à **duração padrão** da organização, a partir da abertura.
- **RF02 — Agendar (cliente):** o cliente logado escolhe serviço, data e horário na vitrine e confirma, com observação opcional. O agendamento nasce **pendente**.
- **RF03 — Meus agendamentos (cliente):** o cliente vê seus próximos agendamentos e o histórico (empresa, serviço, data/hora, status) e pode **cancelar** um agendamento pendente ou confirmado com pelo menos 2 horas de antecedência.
- **RF04 — Agenda da empresa:** o prestador vê os agendamentos de um dia (navegação por dia anterior, hoje, próximo dia e seletor de data), com horário, cliente, serviço, status e observações, e contadores do dia.
- **RF05 — Agendar pela empresa:** o prestador cria um agendamento escolhendo um cliente cadastrado (ou cadastrando um novo na hora), o serviço, a data e um horário livre. Nasce **confirmado**. A regra das 2 horas não se aplica à empresa, mas o horário precisa estar no futuro e livre.
- **RF06 — Mudança de status (empresa):** `pendente → confirmado | cancelado`; `confirmado → concluído | cancelado`. "Concluído" só depois do horário de início. `concluído` e `cancelado` são finais.

## 3. Critérios de Aceite

- Horário indisponível no momento de confirmar retorna `409` (outro cliente pode ter reservado antes); a criação usa trava por organização na transação para impedir duas reservas simultâneas além da capacidade.
- Cliente agendando ou cancelando com menos de 2 horas de antecedência recebe `422` (Art. 5.1).
- Agendamento em dia inativo, fora do expediente, na pausa ou em bloqueio é recusado no backend (Art. 5.3).
- Serviço inativo, de outra organização ou inexistente retorna `404`.
- Cliente só vê e cancela os próprios agendamentos; empresa só vê e altera agendamentos dos seus serviços.
- Transição de status inválida retorna `422`.
- Validação com `nestjs-zod`; migrations apenas geradas.
- Interface conforme Constituição (Art. VII), funcional em 360px.

## 4. Decisões

1. **Fuso horário único `America/Sao_Paulo` (UTC−3):** os horários da grade (`HH:MM`) são horários locais da empresa. Como o modelo ainda não guarda fuso por organização e o Brasil não usa horário de verão desde 2019, todas as contas usam UTC−3. Datas trafegam em ISO 8601 com fuso.
2. **Passo dos horários = duração padrão da empresa** (15 a 120 min, configurada em Configurações).
3. **Agendamento do cliente nasce pendente** e ocupa a vaga imediatamente, para a empresa confirmar; o da empresa já nasce confirmado.
4. **Remarcar** fica fora desta versão: cancela-se e agenda-se de novo.
5. **Capacidade calculada pelo pico de simultaneidade** dentro do intervalo, e não pela simples contagem de sobreposições, para não bloquear horários que na prática estão livres.
