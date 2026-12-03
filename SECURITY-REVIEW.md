# Relatório de Segurança Pré-Deploy (Pós-Hardening)

**Escopo:** aplicação React/Vite na Vercel (`aplicativo/`), API NestJS no Render (`servidor/`) e PostgreSQL/Supabase.  
**Status Geral:** **Aprovado para deploy** (todos os achados originais e novos achados da auditoria completa foram corrigidos no código e cobertos por testes unitários).

---

## 1. Status dos Achados Originais e Novos Achados da Auditoria

### 1.1. Risco de CSRF e configuração de cookies em sessão HTTP-Only — **CORRIGIDO**
- **Severidade original:** Média
- **Arquivos alterados:** `servidor/src/common/guardas/guarda-csrf.guard.ts`, `servidor/src/common/decoradores/ignorar-csrf.decorator.ts`, `servidor/src/modules/autenticacao/autenticacao.controller.ts`, `servidor/src/app.module.ts`, `aplicativo/src/lib/clienteHttp.ts`
- **Correção aplicada:**
  - Implementado `GuardaCsrfGuard` global (`APP_GUARD`) validando estritamente `Origin` (com fallback para `Referer`) contra `URL_APLICATIVO` em todos os métodos mutáveis (`POST`, `PUT`, `PATCH`, `DELETE`).
  - Implementado *Double Submit Cookie* (`csrf_token` + header `X-CSRF-Token` validado em tempo constante via `timingSafeEqual`), endpoint `GET /autenticacao/csrf-token` e interceptores automáticos em `clienteHttp.ts`.
  - Unificado `path: '/'` nos cookies `token_acesso`, `token_atualizacao` e `csrf_token`, com `secure: true` em produção e `sameSite: 'lax'` por padrão para operar como *first-party* sob o proxy rewrite `/api/:path*` da Vercel (sem bloqueio no Safari/iOS).

### 1.2. SMTP sem TLS/STARTTLS obrigatório — **CORRIGIDO**
- **Severidade original:** Média
- **Arquivos alterados:** `servidor/src/common/servicos/email/email.service.ts`, `servidor/src/config/configuracao.schema.ts`
- **Correção aplicada:**
  - Configurado `requireTLS: true` por padrão quando `SMTP_SEGURO=false` (STARTTLS na porta 587) e `tls: { minVersion: 'TLSv1.2' }`.
  - Bloqueada a inicialização tanto em `validarConfiguracao` quanto no construtor do `EmailServico` caso `NODE_ENV=production` tente desativar TLS (`SMTP_SEGURO=false` e `SMTP_EXIGIR_TLS=false`) ou utilizar a porta `25`.

### 1.3. Sequestro de ficha de cliente via telefone não verificado — **CORRIGIDO**
- **Severidade original:** Alta / Média (Novo achado da auditoria)
- **Arquivos alterados:** `servidor/src/modules/clientes/clientes.service.ts`
- **Descrição e correção:** `obterOuCriarParaUsuario` vinculava fichas presenciais sem conta (`id_usuario IS NULL`) caso o `telefone` coincidisse. Como o telefone informado no cadastro de conta não é verificado, um terceiro podia assumir a ficha de outra pessoa, visualizar seu histórico e cancelar agendamentos futuros. O vínculo automático agora ocorre **exclusivamente pelo e-mail verificado** (`clientes.email === conta.email`).

### 1.4. `ZodSerializerInterceptor` ausente globalmente — **CORRIGIDO**
- **Severidade original:** Média (Novo achado da auditoria)
- **Arquivos alterados:** `servidor/src/app.module.ts`
- **Descrição e correção:** Os controllers declaravam `@ZodSerializerDto(...)`, mas o interceptor não estava registrado globalmente. Registrado `ZodSerializerInterceptor` via `APP_INTERCEPTOR`, garantindo sanitização estrita de contratos de saída em todas as rotas.

### 1.5. Ausência de Rate Limiting, `helmet`, `trust proxy` e limite de payload — **CORRIGIDO**
- **Severidade original:** Média (Novo achado da auditoria)
- **Arquivos alterados:** `servidor/src/main.ts`, `servidor/src/app.module.ts`, `servidor/src/modules/autenticacao/autenticacao.controller.ts`, `servidor/src/health/health.controller.ts`
- **Correção aplicada:**
  - Ativados `helmet()`, `trust proxy` (`1` para IP real atrás do balanceador do Render) e limite explícito de `100kb` para JSON/URL-encoded.
  - Configurado `@nestjs/throttler` global (`120 req/min`) com limites estritos nas rotas críticas: `entrar` (`5/min`), `cadastrar` (`5/min`), `redefinir-senha` (`5/min`), `esqueci-senha` (`3/min`), `reenviar-verificacao` (`3/min`), `verificar-email` (`10/min`).

### 1.6. Enumeração por tempo no login e validação de e-mail em `/autenticacao/eu` — **CORRIGIDO**
- **Severidade original:** Baixa / Média (Novo achado da auditoria)
- **Arquivos alterados:** `servidor/src/modules/autenticacao/autenticacao.service.ts`
- **Correção aplicada:** `entrar()` agora executa `bcrypt.compare` contra um hash fictício de custo 12 quando o e-mail não existe, e `buscarUsuarioAtual()` valida `usuario.emailVerificado`.

### 1.7. Limites de DTO, escape `ILIKE`, sanitização de `/health` e SSL no PostgreSQL — **CORRIGIDO**
- **Severidade original:** Baixa (Novo achado da auditoria)
- **Arquivos alterados:** `servidor/src/modules/servicos/dtos/criar-servico.dto.ts`, `servidor/src/modules/organizacoes/organizacoes.service.ts`, `servidor/src/health/health.controller.ts`, `servidor/src/database/banco-dados.module.ts`, `servidor/src/config/configuracao.schema.ts`
- **Correção aplicada:**
  - Tetos máximos adicionados em `precoCentavos` (`100_000_000`) e `duracaoMinutos` (`1440`) para evitar estouro de inteiro 32-bit no PostgreSQL.
  - Caracteres curinga (`%`, `_`, `\`) escapados em `listarPublicas`.
  - `/health` encapsula falhas de banco sem expor mensagens internas ou `DATABASE_URL`.
  - `NODE_ENV=production` exige `URL_APLICATIVO` com `https://`, segredos JWT distintos e conexão PostgreSQL com TLS ativo (`DATABASE_SSL`).

### 1.8. Prevenção de Open Redirect, `noopener` e borda Vercel (`vercel.json`) — **CORRIGIDO**
- **Severidade original:** Baixa (Novo achado da auditoria)
- **Arquivos alterados:** `aplicativo/src/modules/autenticacao/paginas/PaginaLogin.tsx`, `aplicativo/src/modules/clientes/componentes/FichaCliente.tsx`, `aplicativo/vercel.json`
- **Correção aplicada:** Validado redirecionamento pós-login como caminho interno (`startsWith('/') && !startsWith('//')`), adicionado `rel="noopener noreferrer"` em link externo e criado `aplicativo/vercel.json` com headers HTTP de segurança e rewrite `/api/:path*`.

### 1.9. Conflito de dependências `@nestjs/common@12` ESM no lockfile do monorepo — **CORRIGIDO**
- **Severidade original:** Alta para disponibilidade de deploy
- **Arquivos alterados:** `package.json`, `package-lock.json`
- **Correção aplicada:** Adicionado `overrides` para `@nestjs/common` e `@nestjs/core` (`~10.4.22`) e reconciliado o `package-lock.json`, eliminando falha de compilação/runtime (`TS1479` / ESM) em builds limpos no Render.

---

## 2. Matriz de Auditoria Módulo a Módulo

| Módulo | Isolamento Multi-Tenant (IDOR) | Validação Entrada/Saída (Zod) | Exposição de Dados Sensíveis |
|---|---|---|---|
| `autenticacao` | Sessão resolvida por JWT HTTP-Only (`sub` + `papel`) | 100% (`nestjs-zod` + serializer ativo) | `senhaHash` e tokens brutos nunca retornados |
| `organizacoes` | Rotas privadas resolvem empresa por `usuario.id` (sem `:id` na URL) | 100% | `/organizacoes/publicas` omite CPF/CNPJ (`documento`) e `idUsuario` |
| `configuracoes-agenda` | Grade e bloqueios filtrados por `idOrganizacao` do prestador | 100% | Apenas horários e motivos da própria organização |
| `servicos` / `vitrine` | Categorias e serviços validam posse (`idOrganizacao`) | 100% (com limites `.max()`) | `/vitrine/:idOrganizacao` expõe apenas dados públicos e serviços ativos |
| `clientes` | `buscarDaOrganizacao` + vínculo automático restrito a e-mail verificado | 100% | `observacoes` internas restritas exclusivamente ao prestador |
| `agendamentos` | Trava transacional `pg_advisory_xact_lock`, filtro por `idUsuario`/`idOrganizacao` | 100% | Cliente vê apenas seus agendamentos; empresa vê apenas sua agenda |
| `relatorios` | Restrito a `@Papeis('prestador')` + posse da organização do serviço | 100% | Laudos técnicos internos nunca expostos a clientes ou vitrine |
| `health` | Público (monitoramento Render) com rate limit `30/min` | N/A | Erros higienizados (`{ supabase: { status: 'down' } }`) |

---

## 3. Checklist Obrigatório de Configuração nos Provedores

### 3.1. Supabase (PostgreSQL)
- [ ] Utilizar a string de conexão do **Transaction/Session Pooler** (porta `6543` ou `5432`) com usuário de privilégios restritos à aplicação.
- [ ] Caso o pooler do Supabase utilize certificado intermediário próprio sem CA customizada no container do Render, definir `DATABASE_SSL="true"` e `DATABASE_SSL_VERIFICAR_CERTIFICADO="false"` (mantendo a criptografia TLS ativa em trânsito).

### 3.2. Render (`servidor/`)
- **Root Directory:** `.` (raiz do monorepo, para aproveitar `workspaces` e `package-lock.json`)
- **Build Command:** `npm ci && npm --workspace=servidor run build`
- **Start Command:** `npm --workspace=servidor run start:prod`
- **Health Check Path:** `/health`
- **Variáveis de ambiente no painel do Render:**
  - `NODE_ENV="production"`
  - `PORTA_SERVIDOR="3000"` (ou a porta injetada pelo Render)
  - `URL_APLICATIVO="https://SEU-PROJETO.vercel.app"` *(sem barra no final; exatamente o domínio público da Vercel)*
  - `COOKIE_SAME_SITE="lax"`
  - `DATABASE_URL="postgresql://..."`
  - `DATABASE_SSL="true"`
  - `DATABASE_SSL_VERIFICAR_CERTIFICADO="true"` *(ou `"false"` se usar Supavisor Pooler sem CA root)*
  - `JWT_SEGREDO="<gerar com: openssl rand -hex 32>"`
  - `JWT_EXPIRACAO="15m"`
  - `JWT_REFRESH_SEGREDO="<gerar OUTRO segredo distinto com: openssl rand -hex 32>"`
  - `JWT_REFRESH_EXPIRACAO="7d"`
  - `SMTP_HOST="smtp.seuprovedor.com"`
  - `SMTP_PORTA="587"` *(ou `"465"` com `SMTP_SEGURO="true"`)*
  - `SMTP_SEGURO="false"` *(para 587 com STARTTLS) ou `"true"` (para 465)*
  - `SMTP_EXIGIR_TLS="true"`
  - `SMTP_USUARIO="..."`
  - `SMTP_SENHA="..."`
  - `SMTP_REMETENTE="AgendaJá <nao-responda@seudominio.com>"`

### 3.3. Vercel (`aplicativo/`)
- **Root Directory:** `aplicativo`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Passo obrigatório antes do deploy final:** editar `aplicativo/vercel.json` substituindo `https://SEU-SERVICO-API.onrender.com/:path*` pela URL real gerada no Render.
- **Variáveis de ambiente no painel da Vercel:**
  - `VITE_API_URL="/api"` *(fundamental para que todas as chamadas passem pelo rewrite first-party da Vercel)*
