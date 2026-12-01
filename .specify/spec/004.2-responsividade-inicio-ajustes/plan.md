# Plano Técnico 004.2: Responsividade (Início & Ajustes) e Botões Compactos

## 1. Refatoração do Primitivo `Botao` (`aplicativo/src/components/ui/Botao.tsx`)
- Adicionar props `apenasIcone?: boolean` e `ocultarTextoMobile?: boolean`.
- Quando `ocultarTextoMobile` for `true`:
  - O `<span>{children}</span>` recebe `hidden sm:inline`.
  - O padding horizontal ajusta automaticamente no mobile (`px-2.5 sm:px-4` no tamanho `medio`, `px-2 sm:px-3` no `pequeno`) para manter proporção quadrada limpa no celular sem perder o formato retangular no desktop.
  - Se `aria-label` não for explicitamente passado e `children` for `string`, preencher `aria-label={children}` automaticamente como fallback de acessibilidade.

## 2. Auditoria e Correção de Containers (`overflow-x`)
- **Estilos Globais (`aplicativo/src/app/estilos.css`):** Adicionar classe utilitária `.sem-barra-rolagem` (`scrollbar-width: none; -ms-overflow-style: none;` + `&::-webkit-scrollbar { display: none; }`) para a navbar de abas.
- **Home do Cliente e Home da Empresa:**
  - Garantir `min-w-0` em itens flex/grid para evitar que textos longos (nomes de empresa, endereços, links da vitrine) empurrem a largura para fora da tela.
  - Substituir grupos de botões largos no topo por versões com `ocultarTextoMobile` ou empilhamento responsivo (`flex-wrap` / `grid`).
- **Tela de Ajustes (`aplicativo/src/modules/organizacoes/` ou `configuracoes/`):**
  - **Navbar de Abas:** Container `<nav>` com `flex items-center gap-2 overflow-x-auto scroll-smooth sem-barra-rolagem -mx-4 px-4 sm:mx-0 sm:px-0`, garantindo rolagem fluida por toque sem barra visual.
  - **Sub-aba Empresa:** Revisar todas as linhas de formulário (`grid-cols-1 sm:grid-cols-2`), remover larguras fixas rígidas e ajustar ações do rodapé.
  - **Demais Sub-abas (Agenda, Categorias):** Aplicar `ocultarTextoMobile` nos botões de ação das listas/cabeçalhos que já possuem ícones.

## 3. Validação Responsiva (DoD 7.8)
- Verificar ausência de scroll horizontal em `320px`, `360px`, `768px` e `1280px` em todas as rotas afetadas.

## Skills consultadas
| Skill | O que foi aplicado | Arquivos afetados |
|---|---|---|
| `frontend-design` | Hierarquia mobile-first em 320px–360px, equilíbrio entre formulários e prévias sem estouro lateral | `HeroCliente.tsx`, `PaginaHomeEmpresa.tsx`, `CartoesConfiguracoes.tsx` |
| `web-design-guidelines` | Botões compactos com fallback automático de `aria-label`/`title`, áreas de toque adequadas, `min-w-0` e scroll horizontal acessível | `Botao.tsx`, `NavegacaoPublicaCliente.tsx`, `PillNav.tsx`, `AbaCategorias.tsx`, `CartaoBloqueios.tsx` |
| `motion-design` | Respeito a `prefers-reduced-motion` nas transições do `Botao` e rolagem suave da barra de abas | `Botao.tsx`, `estilos.css`, `PillNav.tsx` |