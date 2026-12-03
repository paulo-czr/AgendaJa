# Tarefas 006: Hardening de Segurança Pré-Deploy

## Fase 1: Auditoria de Código Módulo a Módulo
- [x] T00: Ler `.specify/memory/constituicao.md`, `SECURITY-REVIEW.md` e consultar `@skills` (incluindo `@grill-me` para alinhar domínios de produção e regras de segurança).
- [x] T01: Auditar todos os controllers, guards, DTOs e services de `servidor/src/` e `aplicativo/src/` verificando IDOR (isolamento multi-tenant), exposição de dados sensíveis, validação Zod e configuração de CORS/Cookies.

## Fase 2: Correção dos Achados do `SECURITY-REVIEW.md`
- [x] T02: Implementar proteção CSRF (validação estrita de `Origin`/`Referer` + Double Submit Cookie `X-CSRF-Token` via `GuardaCsrfGuard`) e configurar cookies HTTP-Only compatíveis com proxy first-party `/api/*` da Vercel no `servidor/`.
- [x] T03: Atualizar `aplicativo/src/lib/clienteHttp.ts` para obter e enviar automaticamente o header `X-CSRF-Token` nas requisições mutáveis.
- [x] T04: Corrigir `email.service.ts` e `configuracao.schema.ts` para exigir TLS/STARTTLS obrigatório em produção e bloquear boot inseguro.

## Fase 3: Hardening de Infraestrutura, Rate Limit e Borda
- [x] T05: Configurar `helmet`, `trust proxy`, limite de payload, `ZodSerializerInterceptor` e `@nestjs/throttler` (com limites rigorosos nas rotas de autenticação) no `servidor/`.
- [x] T06: Aplicar correções das vulnerabilidades encontradas na auditoria T01 (vínculo de ficha apenas por e-mail verificado em `clientes.service.ts`, mitigação de timing no login, validação de `emailVerificado` em `/autenticacao/eu`, limites máximos em `criar-servico.dto.ts`, escape `ILIKE`, SSL no PostgreSQL, sanitização de `/health` e validação de redirecionamento interno em `PaginaLogin.tsx`).
- [x] T07: Criar `aplicativo/vercel.json` com headers de segurança HTTP, proxy rewrite `/api/:path*` para o Render e fallback de rotas SPA.

## Fase 4: Testes Unitários (Jest) e Documentação Final
- [x] T08: Criar/atualizar testes unitários no Jest validando o `GuardaCsrfGuard`, TLS obrigatório no `EmailServico`/`configuracao.schema.ts`, prevenção de tomada de ficha em `ClientesServico`, timing/verificação em `AutenticacaoServico`, limites em `ServicosServico` e sanitização no `HealthController`.
- [x] T09: Atualizar `SECURITY-REVIEW.md` com o status de todas as correções aplicadas e o checklist final de variáveis de ambiente para Render, Vercel e Supabase.
