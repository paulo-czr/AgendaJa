# Especificação 006: Auditoria de Segurança e Hardening Pré-Deploy

## 1. Visão Geral
Realizar uma auditoria completa de segurança nos módulos do `servidor/` (NestJS + Drizzle + Supabase) e do `aplicativo/` (React/Vite), corrigir as vulnerabilidades já identificadas em `SECURITY-REVIEW.md` e preparar a aplicação para deploy seguro em produção (**Vercel + Render + Supabase**)[cite: 4].

## 2. Escopo de Auditoria e Correções Obrigatórias
- **RF01 — Proteção contra CSRF, Validação de Origem e Cookies First-Party (Achado 1):**
  - Implementar guard global (`GuardaCsrfGuard`) para operações que alteram estado (`POST`, `PUT`, `PATCH`, `DELETE`), validando estritamente os cabeçalhos `Origin` / `Referer` contra `URL_APLICATIVO`.
  - Implementar proteção CSRF explícita (*Double Submit Cookie* via cookie `csrf_token` + header `X-CSRF-Token` com comparação `timingSafeEqual`, rota `GET /autenticacao/csrf-token` e envio automático pelo interceptor de `clienteHttp.ts` no `aplicativo/`).
  - Ajustar flags dos cookies conforme arquitetura definida no alinhamento (`@grill-me`): proxy rewrite `/api/:path*` na Vercel apontando para o Render, mantendo cookies *first-party* (`httpOnly: true`, `secure: true` em produção, `sameSite: 'lax'` por padrão com suporte configurável via `COOKIE_SAME_SITE` e `path: '/'` compatível com o prefixo `/api` sem bloqueio no Safari/iOS).
- **RF02 — Obrigatoriedade de TLS no Transporte de E-mail (Achado 2):**
  - Revisar `servidor/src/common/servicos/email/email.service.ts` e `servidor/src/config/configuracao.schema.ts`.
  - Exigir `requireTLS: true` (porta 587 / STARTTLS) ou `secure: true` (porta 465 / TLS implícito) com `minVersion: 'TLSv1.2'` no transporte SMTP, e impedir a inicialização da aplicação em `NODE_ENV=production` caso o transporte não esteja configurado com TLS obrigatório.
- **RF03 — Correções dos Novos Achados da Auditoria Módulo a Módulo:**
  - **Vínculo de ficha de cliente (`clientes.service.ts`):** Vincular ficha pré-existente sem conta (`id_usuario IS NULL`) **somente pelo e-mail verificado** (`clientes.email === conta.email`), removendo o vínculo automático por telefone não verificado que permitia assumir ficha e visualizar/cancelar agendamentos de terceiros.
  - **Serialização e sanitização de saída (`app.module.ts`):** Registrar `ZodSerializerInterceptor` globalmente (`APP_INTERCEPTOR`) para efetivar todos os contratos `@ZodSerializerDto(...)`.
  - **Autenticação (`autenticacao.service.ts`):** Mitigar enumeração de e-mail por tempo no login executando `bcrypt.compare` contra hash fictício quando a conta não existir, e validar `emailVerificado` também em `buscarUsuarioAtual` (`GET /autenticacao/eu`).
  - **Validações e Consultas (`criar-servico.dto.ts`, `organizacoes.service.ts`, `health.controller.ts`):** Adicionar limites máximos em `precoCentavos` e `duracaoMinutos` (prevenindo `integer out of range`), escapar curingas `%` e `_` na busca pública `ilike`, e higienizar falhas de health check.
  - **Frontend (`PaginaLogin.tsx`, `FichaCliente.tsx`):** Validar destino de redirecionamento pós-login como rota interna relativa segura (`startsWith('/') && !startsWith('//')`) e adicionar `noopener noreferrer` em links externos.
- **RF04 — Hardening de API, Cabeçalhos e Rate Limiting:**
  - Configurar `helmet` e `trust proxy` (`1`) no `servidor/src/main.ts`.
  - Configurar `@nestjs/throttler` (`ThrottlerModule` + `ThrottlerGuard` global) com limites estritos nas rotas críticas de autenticação (`/autenticacao/entrar`, `/autenticacao/cadastrar`, `/autenticacao/esqueci-senha`, `/autenticacao/reenviar-verificacao`, `/autenticacao/verificar-email`, `/autenticacao/redefinir-senha`).
  - Configurar `aplicativo/vercel.json` com proxy rewrite `/api/:path*` para o Render, fallback SPA e cabeçalhos de segurança de borda (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security`).
- **RF05 — Verificação de Variáveis de Ambiente, TLS no Banco e Checklist de Deploy:**
  - Garantir em `configuracao.schema.ts` e `banco-dados.module.ts` que `NODE_ENV=production` exija `URL_APLICATIVO` com `https://`, segredos JWT distintos (`>= 32` chars) e conexão PostgreSQL/Supabase com TLS ativo (`DATABASE_SSL`), atualizando `SECURITY-REVIEW.md` com o status das correções e checklist final para Vercel, Render e Supabase.

## 3. Governança
- Seguir `.specify/memory/constitution.md` (código 100% em português com sufixos NestJS em inglês, testes unitários Jest atualizados para os novos mecanismos de segurança) e `.specify/memory/design-system.md` (v1.1.0).