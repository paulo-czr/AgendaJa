# Plano Técnico 006: Hardening de Segurança e Preparação para Deploy

## Fase 1: Auditoria Completa do Repositório
- Inspecionar todos os controllers, guards, DTOs e services de `servidor/src/modules/` e `servidor/src/common/`.
- Verificar ausência de segredos hardcoded no código ou histórico recente.
- Mapear cada rota HTTP (método, guarda aplicado, validação de propriedade de recurso e campos retornados).

## Fase 2: Correção dos Achados Críticos (`SECURITY-REVIEW.md`)
1. **Proteção CSRF + Cookies Cross-Site (`Vercel <-> Render`):**
   - Backend: Criar endpoint `GET /autenticacao/csrf-token` (ou emitir cookie `csrf_token` no login/renovar) e `GuardaCsrfGuard` global verificando `Origin` contra `URL_APLICATIVO` e comparando header `x-csrf-token` com o cookie `csrf_token` em métodos mutáveis (`POST`, `PATCH`, `PUT`, `DELETE`), isentando apenas rotas públicas iniciais (`entrar`, `cadastrar`, `esqueci-senha`, `redefinir-senha`, `verificar-email`, que ainda assim validam `Origin` em produção).
   - Frontend (`aplicativo/src/lib/clienteHttp.ts`): Adicionar interceptor de requisição que lê o cookie `csrf_token` e anexa o header `X-CSRF-Token` automaticamente em todas as mutações.
2. **TLS Obrigatório no SMTP (`email.service.ts` e `configuracao.schema.ts`):**
   - Atualizar o schema Zod de configuração para exigir `SMTP_SEGURO=true` ou STARTTLS obrigatório (`requireTLS: true`) em produção, lançando erro fatal no bootstrap caso `NODE_ENV === 'production'` esteja sem criptografia de transporte[cite: 4].

## Fase 3: Hardening Adicional (Helmet, Rate Limit, IDOR e Borda)
- Instalar e configurar `helmet` e `@nestjs/throttler` no `servidor/`.
- Configurar `app.set('trust proxy', 1)` no `main.ts` (necessário para o Render identificar corretamente o IP real do cliente no rate limiting e cookies `Secure`).
- Corrigir eventuais falhas de IDOR ou excesso de dados retornados identificados na Fase 1.
- Criar `aplicativo/vercel.json` com headers de segurança HTTP e rewrites para SPA (`/* -> /index.html`).

## Fase 4: Testes e Relatório Pós-Correção
- Adicionar testes unitários no Jest cobrindo: bloqueio de requisição mutável sem token CSRF/Origin inválida e falha de inicialização SMTP sem TLS em produção.
- Atualizar `SECURITY-REVIEW.md` registrando o status "Corrigido" de cada achado e o guia final de variáveis de ambiente para Vercel, Render e Supabase[cite: 4].

## Skills consultadas
| Skill | O que foi aplicado | Arquivos afetados |
|---|---|---|
| *(preenchido pelo agente após consulta a `@skills`)* | *(preenchido pelo agente)* | *(preenchido pelo agente)* |