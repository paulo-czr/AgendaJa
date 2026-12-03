# Plano Técnico 006: Hardening de Segurança e Preparação para Deploy

## Decisões Arquiteturais Alinhadas (`@grill-me`)
1. **Topologia Vercel ↔ Render:** Subdomínios separados (`*.vercel.app` e `*.onrender.com`) integrados via proxy rewrite `/api/:path*` no `aplicativo/vercel.json`. Isso mantém os cookies *first-party* (`SameSite=Lax; Secure` em produção, `Path=/`), evitando bloqueio de cookies de terceiros no Safari/iOS e permitindo leitura direta de `csrf_token` na mesma origem (com suporte opcional a `COOKIE_SAME_SITE` e exposição do header `X-CSRF-Token`).
2. **Provisionamento de URLs:** Uso de URL placeholder explícita (`https://SEU-SERVICO-API.onrender.com/:path*`) no `aplicativo/vercel.json`, documentada no checklist de deploy em `SECURITY-REVIEW.md`.
3. **Vínculo de Ficha de Cliente (`clientes.service.ts`):** Ao agendar pela vitrine, vincular ficha existente sem conta (`id_usuario IS NULL`) **exclusivamente pelo e-mail verificado** (`clientes.email === conta.email`), eliminando o vínculo automático por telefone não verificado.

## Fase 1: Auditoria Completa do Repositório (Concluída)
- Inspecionados todos os controllers, guards, DTOs, schemas Drizzle e services de `servidor/src/` e `aplicativo/src/`.
- Verificada ausência de segredos versionados no Git (`.env` ignorado, apenas `.env.example` rastreado) e ausência de `localStorage`/`sessionStorage`/`dangerouslySetInnerHTML` no frontend.
- Confirmado isolamento multi-tenant (`idOrganizacao` resolvido do JWT) em `organizacoes`, `vitrine`, `configuracoes-agenda`, `servicos`, `agendamentos` e `relatorios`, e mapeados os novos achados A3–A8.

## Fase 2: Correção dos Achados de CSRF, Cookies e SMTP TLS
1. **Proteção CSRF + Validação de Origem + Cookies (`Vercel <-> Render`):**
   - Backend: Criar decorador `@IgnorarTokenCsrf()` (para rotas públicas de entrada sem sessão prévia, que continuam exigindo `Origin` válida), endpoint `GET /autenticacao/csrf-token` e `GuardaCsrfGuard` global (`APP_GUARD`) validando `Origin`/`Referer` contra `URL_APLICATIVO` e comparando `x-csrf-token` com o cookie `csrf_token` via `timingSafeEqual` em métodos mutáveis (`POST`, `PATCH`, `PUT`, `DELETE`).
   - Ajustar cookies `token_acesso` (`httpOnly: true`), `token_atualizacao` (`httpOnly: true`, `path: '/'` para compatibilidade com `/api/*`) e `csrf_token` (`httpOnly: false`, `path: '/'`), além de expor o cabeçalho `X-CSRF-Token`.
   - Frontend (`aplicativo/src/lib/clienteHttp.ts`): Interceptor de resposta/requisição que lê `csrf_token` (cookie e header `x-csrf-token`), busca `/autenticacao/csrf-token` sob demanda quando ausente e envia `X-CSRF-Token` automaticamente em todas as mutações.
2. **TLS Obrigatório no SMTP (`email.service.ts` e `configuracao.schema.ts`):**
   - Exigir `secure: true` (porta 465) ou `requireTLS: true` (STARTTLS na porta 587) com `minVersion: 'TLSv1.2'`, lançando erro fatal no bootstrap caso `NODE_ENV === 'production'` esteja sem criptografia obrigatória ou na porta 25.

## Fase 3: Hardening Adicional (Helmet, Rate Limit, Serialização, IDOR/Vínculo e Borda)
- Instalar e configurar `helmet` e `@nestjs/throttler` no `servidor/`, registrando `ThrottlerGuard` e `ZodSerializerInterceptor` globalmente no `AppModule`, com limites estritos em `AutenticacaoControlador`.
- Configurar `aplicacao.getHttpAdapter().getInstance().set('trust proxy', 1)` e limite de body JSON no `main.ts`.
- Corrigir `obterOuCriarParaUsuario` em `clientes.service.ts` (vínculo apenas por e-mail verificado), mitigar timing de login e validar `emailVerificado` em `buscarUsuarioAtual` (`autenticacao.service.ts`), limitar `precoCentavos`/`duracaoMinutos` (`criar-servico.dto.ts`), escapar curingas em `ilike` (`organizacoes.service.ts`), endurecer SSL no `banco-dados.module.ts` e validar redirecionamento interno em `PaginaLogin.tsx` + `noopener noreferrer` em `FichaCliente.tsx`.
- Criar `aplicativo/vercel.json` com headers de segurança HTTP, rewrite `/api/:path*` e fallback SPA (`/* -> /index.html`).

## Fase 4: Testes Unitários e Relatório Pós-Correção
- Criar e atualizar suítes Jest cobrindo: `GuardaCsrfGuard` (bloqueio sem `Origin`, `Origin` inválida, token ausente/divergente e liberação legítima), `EmailServico` + `configuracao.schema.ts` (bloqueio de SMTP sem TLS / HTTP inseguro em produção), `ClientesServico` (não sequestrar ficha alheia apenas por telefone não verificado) e `HealthController`.
- Executar `npm --workspace=servidor run test` e `npm run build` (servidor + aplicativo) garantindo zero erros de compilação e 100% dos testes verdes.
- Atualizar `SECURITY-REVIEW.md` e `tasks.md` registrando todas as correções e o checklist final para Vercel, Render e Supabase.

## Skills consultadas
| Skill | O que foi aplicado | Arquivos afetados |
|---|---|---|
| `grill-me` | Entrevista estruturada passo a passo (`ask_question`) para alinhar topologia Vercel/Render com proxy `/api/*`, provisionamento de URLs e regra de vínculo seguro de fichas de cliente | `aplicativo/vercel.json`, `servidor/src/modules/autenticacao/autenticacao.controller.ts`, `servidor/src/modules/clientes/clientes.service.ts` |
| `deploy-to-vercel` | Boas práticas de configuração de projeto SPA com rewrites `/api/:path*` e headers de borda para deploy na Vercel | `aplicativo/vercel.json`, `SECURITY-REVIEW.md` |
| `vercel-react-best-practices` | Deduplicação de promessa concorrente ao obter token CSRF (`obtencaoCsrfEmAndamento`) no cliente HTTP sem waterfalls desnecessários | `aplicativo/src/lib/clienteHttp.ts` |