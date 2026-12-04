<p align="center">
  <img src="aplicativo/src/assets/logomarca/logo-dark-theme.png" alt="AgendaJá" width="220" />
</p>

<h1 align="center">AgendaJá</h1>

<p align="center">
  Plataforma multi-nicho de agendamento de serviços que conecta clientes a organizações prestadoras com disponibilidade em tempo real, vitrine pública e painel operacional completo.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22.x-339933?style=flat-square&logo=node.js&logoColor=white" alt="Node.js 22.x" />
  <img src="https://img.shields.io/badge/NestJS-10.x-E0234E?style=flat-square&logo=nestjs&logoColor=white" alt="NestJS 10" />
  <img src="https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=123449" alt="React 18" />
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
  <img src="https://img.shields.io/badge/PostgreSQL-Drizzle_ORM-4169E1?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL + Drizzle ORM" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
</p>

---

## 📋 Sumário

- [Visão Geral](#-visao-geral)
- [Stack Tecnológica](#️-stack-tecnologica)
- [Arquitetura do Monorepo](#-arquitetura-do-monorepo)
- [Regras de Negócio e Segurança](#-regras-de-negocio-e-seguranca)
- [Configuração Local](#-configuracao-local)
- [Scripts Disponíveis](#-scripts-disponiveis)
- [Variáveis de Ambiente](#️-variaveis-de-ambiente)
- [Capturas de Tela](#️-capturas-de-tela)
- [Validação e Testes](#-validacao-e-testes)

---

## Visão Geral

O **AgendaJá** atende dois perfis principais de usuário em uma única plataforma:

- **Clientes:** descobrem estabelecimentos parceiros na vitrine pública, comparam serviços, durações e preços, reservam horários em tempo real e acompanham ou cancelam seus agendamentos.
- **Empresas (Prestadores):** gerenciam o painel operacional com resumo semanal, calendário de funcionamento, catálogo de serviços e categorias, base de clientes, regras de expediente/pausa, capacidade simultânea e bloqueios pontuais na agenda.

### Ambiente publicado

O sistema está disponível em produção pelo link:

**[https://agenda-ja-bay.vercel.app](https://agenda-ja-bay.vercel.app)**

---

## Stack Tecnológica

| Camada | Tecnologias |
| :--- | :--- |
| **Backend (`servidor/`)** | NestJS 10, TypeScript, Drizzle ORM, PostgreSQL (`pg`), `nestjs-zod`, Zod, JWT (`@nestjs/jwt` + `cookie-parser`), `bcrypt`, Google Apps Script + React Email |
| **Frontend (`aplicativo/`)** | React 18, TypeScript, Vite, Tailwind CSS, TanStack Query v5, React Router DOM v6, Axios, Motion (`motion/react`), Recharts, Lucide React, React Hot Toast |
| **Qualidade e Testes** | TypeScript (`strict: true`), Jest (`ts-jest`) no servidor, Spec-Driven Development (`.specify/`) |
| **Infraestrutura Local** | Docker Compose (PostgreSQL) e Workspaces npm |

---

## Arquitetura do Monorepo

```text
AgendaJa/
├── servidor/                   # API RESTful (NestJS + Drizzle ORM)
│   └── src/modules/
│       ├── agendamentos/       # Criação, listagem, cancelamento e disponibilidade
│       ├── autenticacao/       # Cadastro, login, verificação de e-mail e recuperação de senha
│       ├── clientes/           # Gestão de clientes e histórico
│       ├── configuracoes-agenda/ # Dias ativos, expediente, pausa e bloqueios
│       ├── organizacoes/       # Dados da empresa, vitrine pública e resumo operacional
│       └── servicos/           # Catálogo de serviços e categorias
├── aplicativo/                 # SPA Web (React + Tailwind CSS + TanStack Query)
│   └── src/modules/
│       ├── agendamentos/       # Fluxo de reserva e Meus Agendamentos
│       ├── autenticacao/       # Login, cadastro, verificação e recuperação de senha
│       ├── clientes/           # Listagem, ficha e menu lateral de clientes
│       ├── home-cliente/       # Descoberta de empresas e busca pública
│       ├── home-empresa/       # Dashboard operacional (Bento Grid, gráficos e timeline)
│       ├── organizacoes/       # Configurações (Empresa, Atendimento, Bloqueios, Categorias)
│       ├── servicos/           # Catálogo com cadastro/edição em menu lateral
│       └── vitrine/            # Vitrine pública da organização
└── .specify/                   # Constituição, Design System v1.1.0 e Especificações
```

---

## Regras de Negócio e Segurança

| Regra | Descrição |
| :--- | :--- |
| **Antecedência mínima (2h)** | Criação e cancelamento de agendamentos exigem no mínimo **120 minutos** de antecedência em relação ao horário de início. |
| **Capacidade simultânea** | Cada organização configura quantos atendimentos simultâneos suporta (`capacidade_simultanea >= 1`); o horário só bloqueia ao atingir o limite. |
| **Regras de agenda e bloqueios** | Agendamentos respeitam dias da semana ativos, expediente, intervalo intrajornada e bloqueios pontuais (feriados, férias, manutenções). |
| **Sessão via HTTP-Only Cookies** | Autenticação JWT trafegada exclusivamente por **HTTP-Only Cookies**, sem armazenamento de tokens em `localStorage` ou `sessionStorage`. |
| **Fluxos transacionais de conta** | Verificação de e-mail e recuperação de senha via tokens temporários enviados via Web App do Google Apps Script sobre HTTPS + React Email. |

---

## Configuração Local

### Pré-requisitos

- **Node.js `22.x`** (`>=22.0.0 <23.0.0`) e **npm**
- **PostgreSQL** acessível pela variável `DATABASE_URL` (ou Docker para `npm run infra:subir`)
- Web App do **Google Apps Script** publicado para disparo gratuito de e-mails via HTTPS (`443`)

### Passo a passo

1. **Clone o repositório e configure as variáveis de ambiente:**
   ```bash
   cp .env.example .env
   ```
   Preencha `DATABASE_URL`, os segredos JWT e as credenciais do Google Apps Script no arquivo `.env` na raiz.

2. **Instale as dependências do monorepo:**
   ```bash
   npm install
   ```

3. **Suba o banco de dados (opcional via Docker Compose):**
   ```bash
   npm run infra:subir
   ```

4. **Gere (se necessário), revise e aplique as migrations:**
   ```bash
   npm run banco:gerar
   npm run banco:migrar
   ```
   > ⚠️ `banco:gerar` apenas cria os arquivos de migration para revisão; o banco só é alterado após `banco:migrar`.

5. **Inicie o servidor e o aplicativo em terminais separados:**
   ```bash
   npm run dev:servidor
   npm run dev:aplicativo
   ```

---

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run infra:subir` | Sobe os serviços de infraestrutura local via Docker Compose |
| `npm run infra:parar` | Encerra os containers do Docker Compose |
| `npm run dev:servidor` | Inicia a API NestJS em modo watch (`localhost:3000`) |
| `npm run dev:aplicativo` | Inicia o frontend Vite/React (`localhost:5173`) |
| `npm run banco:gerar` | Gera arquivos de migration com `drizzle-kit` |
| `npm run banco:migrar` | Executa as migrations pendentes no PostgreSQL |
| `npm run banco:studio` | Abre o Drizzle Studio para inspeção do banco |
| `npm run testar:servidor` | Executa a suíte de testes unitários da API |
| `npm run build` | Compila ambos os workspaces (`servidor` e `aplicativo`) |

---

## Variáveis de Ambiente

| Variável | Escopo | Finalidade |
| :--- | :--- | :--- |
| `DATABASE_URL` | Servidor | String de conexão do PostgreSQL |
| `PORTA_SERVIDOR` | Servidor | Porta HTTP da API NestJS (padrão `3000`) |
| `URL_APLICATIVO` | Servidor | Origem permitida para credenciais/CORS (ex.: `http://localhost:5173`) |
| `JWT_SEGREDO` / `JWT_EXPIRACAO` | Servidor | Assinatura e expiração do token de acesso |
| `JWT_REFRESH_SEGREDO` / `JWT_REFRESH_EXPIRACAO` | Servidor | Assinatura e expiração do refresh token |
| `APPS_SCRIPT_URL` | Servidor | URL HTTPS do Web App do Google Apps Script (`.../exec`) |
| `APPS_SCRIPT_TOKEN` | Servidor | Token secreto compartilhado com o Web App para autenticar envios |
| `EMAIL_REMETENTE` | Servidor | Nome/e-mail exibido como remetente nos e-mails transacionais |
| `VITE_API_URL` | Aplicativo | URL base da API consumida pelo frontend |

---

## Capturas de Tela

Capturas realizadas no ambiente publicado em `https://agenda-ja-bay.vercel.app`.

| Visão do Cliente (Descoberta & Vitrine) | Painel da Empresa (Dashboard & Agenda) |
| :---: | :---: |
| ![Página inicial cliente — descoberta de estabelecimentos](docs/screenshots/home-cliente.png) | ![Página inicial empresa — Dashboard](docs/screenshots/home-empresa.png) |

| Login | Configurações & Serviços |
| :---: | :---: |
| ![Tela de login](docs/screenshots/login.png) | ![Vitrine pública de uma organização](docs/screenshots/vitrine.png) |

---

## Validação e Testes

```bash
# Compilar servidor e aplicativo
npm run build

# Executar testes unitários da API (Jest)
npm --workspace=servidor test -- --runInBand
```
