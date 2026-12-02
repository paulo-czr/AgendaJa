# Especificação 006: Auditoria de Segurança e Hardening Pré-Deploy

## 1. Visão Geral
Realizar uma auditoria completa de segurança nos módulos do `servidor/` (NestJS + Drizzle + Supabase) e do `aplicativo/` (React/Vite), corrigir as vulnerabilidades já identificadas em `SECURITY-REVIEW.md` e preparar a aplicação para deploy seguro em produção (**Vercel + Render + Supabase**)[cite: 4].

## 2. Escopo de Auditoria e Correções Obrigatórias
- **RF01 — Proteção contra CSRF e Validação de Origem (Achado 1):**
  - Implementar middleware/guard global para operações que alteram estado (`POST`, `PUT`, `PATCH`, `DELETE`), validando estritamente os cabeçalhos `Origin` / `Referer` contra `URL_APLICATIVO`[cite: 4].
  - Implementar proteção CSRF explícita (ex: padrão *Double Submit Cookie* via cookie legível `csrf_token` + header `X-CSRF-Token` enviado automaticamente pelo interceptor do `clienteHttp.ts` no `aplicativo/`)[cite: 4].
  - Ajustar flags dos cookies de autenticação conforme ambiente: em `NODE_ENV=production`, aplicar `httpOnly: true`, `secure: true` e `sameSite: 'none'` (necessário para comunicação cross-domain Vercel <-> Render); em desenvolvimento, manter `sameSite: 'lax'`.
- **RF02 — Obrigatoriedade de TLS no Transporte de E-mail (Achado 2):**
  - Revisar `servidor/src/common/servicos/email/email.service.ts` e `servidor/src/config/configuracao.schema.ts`[cite: 4].
  - Exigir `requireTLS: true` (porta 587) ou `secure: true` (porta 465) quando o transporte SMTP for utilizado, e impedir a inicialização da aplicação em `NODE_ENV=production` caso o transporte não esteja configurado com TLS obrigatório[cite: 4].
- **RF03 — Auditoria Módulo a Módulo (IDOR, Autorização e Vazamento de Dados):**
  - Auditar todos os controllers e services (`autenticacao`, `usuarios`, `organizacoes`, `servicos`, `agendamentos`, `relatorios`, `vitrine`):
    - Verificar isolamento estrito de tenant (`id_organizacao` / `id_cliente`) em todas as rotas parametrizadas (`:id`) para impedir IDOR.
    - Garantir que nenhum endpoint público (`/vitrine`, `/organizacoes/publicas`) exponha campos sensíveis (`senha_hash`, e-mails pessoais internos, documentos fiscais restritos ou relatórios).
    - Verificar validação Zod (`nestjs-zod`) em 100% dos `Body`, `Query` e `Params`.
- **RF04 — Hardening de API, Cabeçalhos e Rate Limiting:**
  - Configurar `helmet` no `servidor/src/main.ts` para cabeçalhos HTTP de segurança.
  - Configurar `@nestjs/throttler` (Rate Limiting) com limites mais rígidos nas rotas críticas de autenticação (`/autenticacao/entrar`, `/autenticacao/cadastrar`, `/autenticacao/esqueci-senha`, `/autenticacao/reenviar-verificacao`) contra força bruta e spam de e-mails.
  - Configurar `vercel.json` na raiz de `aplicativo/` com cabeçalhos de segurança de borda (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`)[cite: 4].
- **RF05 — Verificação de Variáveis de Ambiente e Checklist de Deploy:**
  - Garantir que `configuracao.schema.ts` valide segredos fortes e URLs válidas em produção, e gerar um relatório final atualizado (`SECURITY-REVIEW-FINAL.md`) com o checklist de configuração para Vercel, Render e Supabase[cite: 4].

## 3. Governança
- Seguir `.specify/memory/constitution.md` (código 100% em português com sufixos NestJS em inglês, testes unitários Jest atualizados para os novos mecanismos de segurança) e `.specify/memory/design-system.md` (v1.1.0).