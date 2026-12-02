# Tarefas 006: Hardening de Segurança Pré-Deploy

## Fase 1: Auditoria de Código Módulo a Módulo
- [ ] T00: Ler `.specify/memory/constitution.md`, `SECURITY-REVIEW.md` e consultar `@skills` (incluindo `@grill-me` se alguma decisão de arquitetura de domínio/deploy precisar de confirmação).
- [ ] T01: Auditar todos os controllers, guards, DTOs e services de `servidor/src/` verificando IDOR (isolamento multi-tenant), exposição de dados sensíveis, validação Zod e configuração de CORS/Cookies.

## Fase 2: Correção dos Achados do `SECURITY-REVIEW.md`
- [ ] T02: Implementar proteção CSRF (validação estrita de `Origin` + Double Submit Cookie `X-CSRF-Token`) e configurar cookies HTTP-only (`sameSite: 'none'`, `secure: true` em produção) no `servidor/`.
- [ ] T03: Atualizar `aplicativo/src/lib/clienteHttp.ts` para enviar automaticamente o header `X-CSRF-Token` nas requisições mutáveis.
- [ ] T04: Corrigir `email.service.ts` e `configuracao.schema.ts` para exigir TLS/STARTTLS obrigatório em produção e bloquear boot inseguro.

## Fase 3: Hardening de Infraestrutura, Rate Limit e Borda
- [ ] T05: Configurar `helmet`, `trust proxy` e `@nestjs/throttler` (com limites rigorosos nas rotas de autenticação) no `servidor/`.
- [ ] T06: Aplicar correções de eventuais vulnerabilidades (IDOR / vazamento de campos) encontradas na auditoria T01.
- [ ] T07: Criar `aplicativo/vercel.json` com headers de segurança HTTP e fallback de rotas SPA.

## Fase 4: Testes Unitários (Jest) e Documentação Final
- [ ] T08: Criar/atualizar testes unitários no Jest validando o `GuardaCsrfGuard` (bloqueio sem token/origem inválida) e a validação de TLS obrigatório no `EmailService`.
- [ ] T09: Atualizar `SECURITY-REVIEW.md` com o status de todas as correções aplicadas e o checklist final de variáveis de ambiente para Render, Vercel e Supabase.