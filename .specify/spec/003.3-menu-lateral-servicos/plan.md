# Plano Técnico 003.3: Menu Lateral de Serviços

## 1. Análise Comparativa (Referência: Módulo de Clientes)
- **Origem de Referência:** Inspecionar `aplicativo/src/modules/clientes/` para identificar o componente de menu lateral (`Sheet` / drawer lateral), estrutura de layout interno, comportamento de fechamento (`Esc`, clique fora, botão cancelar) e tratamento de erros de validação.
- **Alvo da Refatoração:** `aplicativo/src/modules/servicos/`.

## 2. Componentes a Criar / Refatorar (`aplicativo/src/modules/servicos/`)
- `components/MenuLateralServico.tsx` (ou `FormularioServicoLateral.tsx`, seguindo a convenção exata adotada em clientes):
  - Props: `aberto: boolean`, `aoMudarAberto: (aberto: boolean) => void`, `servicoParaEditar?: Servico | null`.
  - Integra `useForm` (`react-hook-form` + `zodResolver`), `usarCategorias()` (para o select de categoria) e as mutations `usarCriarServico()` / `usarAtualizarServico()`.
  - Utiliza `Botao` (`variante="outline"` para fechar e `variante="primario"` com `carregando={isPending}` para salvar).
- **Página de Listagem de Serviços (`PaginaServicos.tsx`):**
  - Gerencia o estado de abertura do menu lateral e o `servicoSelecionado` (`null` para novo cadastro, objeto `Servico` para edição).
  - Garante responsividade a partir de `320px` (menu lateral ocupando largura total ou adequada em telas mobile, conforme `design-system.md`).

## 3. Tokens e Movimento (`design-system.md` v1.1.0)
- Cores estritas: `bg-cor-superficie`, `border-cor-borda`, `text-cor-fonte-primaria`, `text-cor-fonte-secundaria`, `bg-cor-primaria`, `text-cor-secundaria`.
- Respeitar `prefers-reduced-motion` nas transições de abertura/fechamento do painel lateral.

## Skills consultadas
| Skill | O que foi aplicado | Arquivos afetados |
|---|---|---|
| `grill-me` | Alinhamento prévio sobre validação controlada sem novas libs e toggle de status ativo na edição | `FormularioServico.tsx`, `PaginaServicos.tsx` |
| `web-design-guidelines` | Formulário com labels vinculados, `aria-invalid`, foco inicial, rodapé fixo e controle `role="switch"` acessível | `FormularioServico.tsx` |
| `motion-design` | Reutilização do `PainelLateral` com animações `motion/react` respeitando `prefers-reduced-motion` | `PainelLateral.tsx`, `FormularioServico.tsx` |