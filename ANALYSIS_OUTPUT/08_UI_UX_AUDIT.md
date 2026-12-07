# Auditoria UI/UX & Design System — Diário de Bordo Saúde Barra Velha v6

**Data:** 02/12/2026  
**Escopo:** FASE 2 — Análise visual, tokens, responsividade, estados, acessibilidade, PWA  
**Projeto:** `D:\projetos\diário-de-bordo---saúde-barra-velha v6`

---

## 1. INVENTÁRIO DE DESIGN TOKENS (Tailwind v4 — CSS-First)

> **⚠️ CRÍTICO:** O projeto usa **Tailwind CSS v4** (`@tailwindcss/vite`) com **configuração zero customizada**. O único arquivo CSS é `@import "tailwindcss";`. **Não existem** `tailwind.config.js`, `postcss.config.js`, nem CSS custom properties (`:root { --color-*: }`).

### 1.1 Cores (Apenas utilitários padrão + uso hardcoded)

| Token | Valor Tailwind | Uso no Código | Consistência |
|-------|----------------|---------------|--------------|
| **Primary / Brand** | `blue-900` (#1e3a8a) | Headers, botões primários, badges ativos, rings de foco | ✅ Consistente |
| **Primary Light** | `blue-800`, `blue-700`, `blue-50`, `blue-100` | Hover/active, backgrounds sutis, borders | ✅ Consistente |
| **Success** | `emerald-600`, `emerald-500`, `emerald-50`, `emerald-100` | Botões "Salvar", "Sem avarias", "Compareceu", métricas positivas | ✅ Consistente |
| **Warning / Damage** | `amber-600`, `amber-500`, `amber-50`, `amber-100` | "Com avaria", KM rodados, botões de avaria, quota warning | ✅ Consistente |
| **Danger / Patient Missed** | `red-600`, `red-500`, `red-50`, `red-100` | "Não compareceu", exclusões, erros de formulário, storage crítico | ✅ Consistente |
| **Info / Extra Services** | `indigo-600`, `indigo-50`, `indigo-100` | E-mail, serviços extras, badges | ✅ Consistente |
| **Neutral/Slate** | `slate-50` → `slate-950` | Fundos, textos, borders, disabled states | ✅ Consistente |
| **Surface** | `white`, `slate-50`, `slate-100` | Cards, modais, inputs | ✅ Consistente |

**Gap:** Não há palette semântica (`color-primary`, `color-success`, etc.) — tudo usa classes utilitárias diretas. Dificulta troca de tema ou dark mode futuro.

### 1.2 Espaçamento (Spacing Scale)

| Escala | Uso Observado | Padrão |
|--------|---------------|--------|
| `gap-1` / `gap-1.5` / `gap-2` / `gap-3` | Botões, ícones+texto, grids internos | ✅ 4px base |
| `p-2` / `p-2.5` / `p-3` / `p-3.5` / `p-4` | Padding de cards, modais, seções | ✅ Consistente |
| `space-y-1` / `space-y-2` / `space-y-3` / `space-y-4` | Stack vertical entre elementos | ✅ Consistente |
| `mb-0.5` / `mb-1` / `mb-1.5` / `mb-2` / `mb-2.5` | Margem bottom de labels | ✅ Consistente |
| `px-2` / `px-2.5` / `px-3` / `px-4` | Padding horizontal inputs/botões | ✅ Consistente |
| `py-0.5` / `py-1` / `py-1.5` / `py-2` / `py-2.5` | Padding vertical badges/botões | ✅ Consistente |

**Gap:** `gap-2.5` aparece em TripForm (linha 1029) mas não em outros — inconsistência menor.

### 1.3 Tipografia

| Elemento | Classes Usadas | Tamanho Efetivo |
|----------|----------------|-----------------|
| **Header Title** | `text-base font-extrabold` | ~16px bold |
| **Section Titles** | `text-sm font-bold uppercase tracking-wide` | ~14px |
| **Labels** | `text-xs font-bold uppercase` / `text-[11px] font-bold uppercase` | 11-12px |
| **Input Values** | `text-sm` / `text-base font-semibold` / `text-base font-mono` | 14-16px |
| **Body/Helper Text** | `text-xs` / `text-[10px]` / `text-[11px]` | 10-11px |
| **Metrics/Numbers** | `text-lg font-black` / `text-base font-extrabold` / `text-xs font-mono` | Variável |
| **Badges** | `text-xs` / `text-[10px]` / `text-[11px]` | 10-11px |

**Inconsistências:**
- `text-[10px]` vs `text-[11px]` vs `text-xs` (12px) usados alternadamente para "texto pequeno"
- `font-bold` vs `font-extrabold` vs `font-black` sem regra clara
- `font-mono` só em KM/horas — bom, mas não documentado

### 1.4 Border Radius

| Valor | Uso | Comentário |
|-------|-----|------------|
| `rounded-full` | Pills, avatars, toggles, badges circulares | ✅ |
| `rounded-xl` (12px) | **Padrão principal** — cards, inputs, botões, modais | ✅ Dominante |
| `rounded-2xl` (16px) | Headers, modais principais, seções grandes | ✅ Consistente |
| `rounded-3xl` (24px) | ExportChoiceModal container | ⚠️ Só aqui |
| `rounded-lg` (8px) | Botões pequenos, selects, tags internas | ✅ |
| `rounded-md` (6px) | Badges inline, botões de ação | ✅ |

**Padrão:** `rounded-xl` = card/input/button base; `rounded-2xl` = containers maiores.

### 1.5 Sombras (Shadows)

| Classe | Uso | Comentário |
|--------|-----|------------|
| `shadow-xs` | Cards padrão, seções | ✅ Maioria |
| `shadow-2xs` | Botões "Avaria já relatada", tags rápidas | ✅ |
| `shadow-sm` | Botões primários (Submit) | ✅ |
| `shadow-md` | Botões de ação destaque (Damage/Compareceu), modais | ✅ |
| `shadow-lg` | Fixed action bar (TripForm), botão Nova Viagem | ✅ |
| `shadow-xl` | ExportChoiceModal, QuickAddModal | ✅ |
| `shadow-2xl` | Modais full-screen | ✅ |
| `shadow-inner` | Header logo container | ✅ Único uso |

**Gap:** Não há `shadow` customizada — usa escala padrão Tailwind.

### 1.6 Breakpoints (Responsividade)

| Breakpoint | Valor | Uso no Código |
|------------|-------|---------------|
| **Mobile** | `< 640px` (padrão) | Base — todos componentes mobile-first |
| **sm** | `640px` | `sm:flex-row`, `sm:w-auto`, `sm:items-center` (MonthlyReport, ExportChoiceModal) |
| **md** | `768px` | **Não usado** |
| **lg** | `1024px` | **Não usado** |
| **xl** | `1280px` | **Não usado** |
| **max-w-md** | `28rem` (448px) | Container principal em **todas** telas |

**⚠️ CRÍTICO:** `max-w-md mx-auto` força largura máxima **448px** em **qualquer viewport** (desktop 1920px incluído). App **não aproveita** tela larga — é mobile-only por design.

---

## 2. INCONSISTÊNCIAS POR COMPONENTE

### 2.1 TripForm.tsx (65KB, 1500+ linhas) — **Maior e mais complexo**

| Linha | Inconsistência | Severidade |
|-------|----------------|------------|
| 529 | `bg-slate-100` no container raiz vs `bg-slate-100` em outros — OK | — |
| 565 | Seção "1" usa `bg-blue-100 text-blue-800` para número; Seção 2 usa `bg-amber-50/60` — **diferente visual por seção** | Média |
| 731-750 | Fuel selector: `grid grid-cols-5` — **5 colunas em mobile 320px = 56px cada** (muito apertado) | Alta |
| 769-798 | Toggle "Sem avarias/Com avaria": `h-14` (56px) — OK touch target | — |
| 802 | `animate-in fade-in duration-150` — **único uso de animação de entrada** | Baixa |
| 848-873 | Botões Câmera/Galeria: `h-12` (48px) — OK | — |
| 904-1021 | Stop cards: `p-3 bg-slate-50 rounded-xl border` — **diferente de outras cards** (`p-3.5`/`p-4`) | Média |
| 965-977 | Select Cidade: `h-11` (44px) vs `h-12` (48px) padrão inputs | Baixa |
| 1026-1033 | "Adicionar Parada": `border-dashed border-blue-400 bg-blue-50/60` — **estilo único** | Baixa |
| 1051-1080 | Toggle Paciente: `h-14` — consistente com avaria | — |
| 1084 | `animate-in fade-in duration-150` — mesmo padrão seção 2 | — |
| 1191-1219 | Toggle Serviços Extras: cores `blue-800` (não emerald/amber/red) — **nova cor sem precedência** | Média |
| 1230-1258 | Quick-tags: `bg-white border border-blue-300` — **estilo novo** | Baixa |
| 1333-1351 | Fuel Return: mesmo componente Fuel selector — **duplicado** (não componentizado) | Média |
| 1415-1447 | Calculados: `bg-blue-50/70` + `bg-emerald-50/70` — **novos backgrounds** | Baixa |
| 1451-1469 | Fixed bottom bar: `bg-white/95 backdrop-blur-md` — **único uso de glassmorphism** | Baixa |
| 1473-1499 | QuickAddModal: reutilizado — OK | — |

**Resumo TripForm:** 6 seções visualmente distintas, cada uma com micro-variações de cor/spacing. Funciona mas **não há design system** — é "design por instância".

### 2.2 Registrations.tsx (23KB)

| Linha | Inconsistência |
|-------|----------------|
| 153 | `bg-slate-100 pb-28 pt-2` — mesmo container raiz TripForm ✅ |
| 156 | Card header: `bg-white p-3.5 rounded-2xl shadow-xs border border-slate-200` — padrão ✅ |
| 165 | Tab bar: `grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border` — **estilo próprio** |
| 169-172 | Active tab: `bg-blue-900 text-white shadow-xs` vs inactive `text-slate-600` — OK |
| 213 | Form: `bg-white p-3.5 rounded-2xl shadow-xs border border-slate-200 space-y-2.5` — padrão ✅ |
| 233-248 | Input + Button inline: `flex gap-2` + `shrink-0` — padrão ✅ |
| 243-244 | Button: `h-12 px-4 bg-blue-900` — padrão ✅ |
| 253 | List container: `bg-white rounded-2xl p-3 shadow-xs border border-slate-200 divide-y` — `p-3` vs `p-3.5` TripForm | Baixa |
| 276-288 | Action buttons: `p-2` (32px touch) — **menor que 44px mínimo** | Média |
| 323 | Vehicle form: `grid grid-cols-2 gap-2` — 2 colunas mobile | OK |
| 342-348 | Button full-width: `w-full h-12` — padrão ✅ |
| 454-465 | Select Cidade: `h-11` (44px) — **diferente de `h-12`** TripForm | Baixa |
| 477-479 | Button Instituição: `bg-emerald-600` — **cor única** (só aqui) | Média |
| 500 | City card: `bg-slate-50/60` — **opacity 60% inédito** | Baixa |
| 544 | Institution item: `bg-white border border-slate-200` — **card dentro de card** | Baixa |

### 2.3 MonthlyReport.tsx (28KB)

| Linha | Inconsistência |
|-------|----------------|
| 295 | Container raiz: mesmo `bg-slate-100 pb-28 pt-2` ✅ |
| 298-316 | Header card: `bg-white p-4 rounded-2xl shadow-xs border border-slate-200` — `p-4` vs `p-3.5` | Baixa |
| 324-336 | Select Mês: `h-12 px-3 text-base font-bold bg-slate-50 border-2` — **`border-2` inédito** | Média |
| 340-360 | Metric cards: `p-2 rounded-xl border` — **menor padding** (`p-2` vs `p-3.5`) | Média |
| 363-381 | LGPD Toggle: switch custom CSS — **único switch visual** (outros usam checkbox nativo) | Alta |
| 385-390 | Export notice: `bg-emerald-600 text-white` — **solid color vs bordered cards** | Baixa |
| 394-433 | Destinos card: `bg-gradient-to-r from-blue-900 to-indigo-900` — **gradiente único no app** | Alta |
| 436-475 | Botão Texto: `bg-emerald-600` + `border-2 border-emerald-300 bg-emerald-50/60` — **estilo próprio** | Média |
| 478-634 | Preview cards: `p-3 bg-slate-50 rounded-xl border border-slate-200` — `p-3` padrão próprio | Baixa |
| 516-527 | Horários: `text-slate-700 font-mono` — consistente ✅ |
| 542-556 | Stops preview: `bg-white p-2 rounded-lg border border-slate-200` — **nested card style** | Baixa |
| 560-593 | Patient/Extras: `bg-red-50` / `bg-blue-50` — cores semânticas consistentes ✅ |
| 596-609 | KM grid: `bg-white p-1.5 rounded-lg border` — **micro-card** | Baixa |
| 612-628 | Damage: `bg-amber-50 border border-amber-300` — consistente ✅ |

### 2.4 ExportChoiceModal.tsx (18KB)

| Linha | Inconsistência |
|-------|----------------|
| 143 | Modal: `fixed inset-0 z-50 bg-black/80 backdrop-blur-xs` — **backdrop blur único** | Baixa |
| 144 | Container: `rounded-3xl` (24px) — **maior radius do app** | Média |
| 146 | Header: `bg-blue-900` solid — OK |
| 168-178 | Success banner: `bg-emerald-50 border-b border-emerald-200` — **border-bottom only** | Baixa |
| 180-185 | Status notice: `bg-blue-50 border-b border-blue-200` — mesmo padrão | Baixa |
| 190-236 | Drive card: `bg-blue-50/80 border-2 border-blue-300` — `border-2` + opacity | Média |
| 211-223 | Primary button: `h-12 bg-blue-900` — padrão ✅ |
| 226-235 | Secondary: `h-9 bg-white border border-blue-300` — **h-9 inédito** | Baixa |
| 239-282 | Email card: `bg-indigo-50/80 border-2 border-indigo-300` — mesmo padrão Drive | — |
| 285-309 | WhatsApp: compacto `p-3` + `h-9` button — **estilo reduzido** | Baixa |
| 312-332 | Download: `bg-slate-100 border border-slate-200` — neutro ✅ |
| 335-406 | Settings inline: `bg-slate-50` form — **form dentro de modal** | Baixa |

### 2.5 SettingsAndBackup.tsx (21KB)

| Linha | Inconsistência |
|-------|----------------|
| 156 | Container raiz: mesmo padrão ✅ |
| 159-174 | Feedback toast: `bg-emerald-600` / `bg-red-600` solid — **sem border, full color** | Média |
| 177-179 | Form card: `p-4` vs `p-3.5` | Baixa |
| 220-320 | Destinos card: `bg-blue-50/80 border-2 border-blue-200` — **opacity 80%** | Baixa |
| 235-261 | Drive input: `h-11` — **diferente de `h-12`** | Baixa |
| 264-290 | Email input: `border-indigo-200` — **border colorido inédito** | Média |
| 293-319 | WhatsApp input: `border-emerald-200` + `font-mono` — **mono apenas aqui** | Baixa |
| 323-370 | LGPD toggles: mesmo switch custom MonthlyReport — **reutilizado** ✅ |
| 372-378 | Submit: `h-12 bg-blue-900` — padrão ✅ |
| 382-440 | Backup card: `p-3 bg-blue-50/60 border border-blue-200` — opacity 60% | Baixa |
| 407-415 | Backup button: `h-13` (52px) — **maior que `h-12` padrão** | Baixa |
| 428-438 | Import label: `h-12 bg-slate-100 border-2 border-dashed` — **dashed border único** | Baixa |

### 2.6 Componentes Menores

| Componente | Inconsistências |
|------------|-----------------|
| **Header.tsx** | `bg-blue-900 sticky top-0` — único sticky header; `rounded-full bg-blue-950/70` badge "Offline OK" — estilo próprio |
| **BottomNav.tsx** | `h-16` (64px) fixed; active: `bg-blue-50/70 border-t-2 border-blue-900` — **border-top indicator único**; icons `stroke-[2.5px]` vs `stroke-2` |
| **TripsList.tsx** | Card: `p-3.5 shadow-2xs` — **shadow-2xs inédito**; Search input: `h-12 pl-10` — icon inside input único; Badges: `inline-flex px-2 py-0.5 rounded-md` com borders coloridos — consistente com TripForm |
| **QuickAddModal.tsx** | Modal: `rounded-2xl` (não 3xl); Header `bg-blue-900`; Inputs `h-12 border-2` — **border-2 igual MonthlyReport select** |
| **PhotoViewerModal.tsx** | Full-screen modal; `bg-black` backdrop; toolbar `bg-white/10 backdrop-blur` — **glassmorphism segundo uso** |
| **PdfViewerModal.tsx** | Similar PhotoViewer; toolbar actions com `bg-white/10 backdrop-blur` |
| **ErrorBoundary.tsx** | `min-h-screen bg-slate-100` — fallback simples |
| **PWAInstallBanner.tsx** | `fixed bottom-28 left-3 right-3` — **posição fixa acima nav**; `bg-white rounded-2xl shadow-xl border` |
| **PWAUpdateToast.tsx** | `fixed bottom-28` — mesmo; `bg-blue-900 text-white` |

---

## 3. RESPONSIVIDADE — ANÁLISE POR BREAKPOINT

### 3.1 Container Global: `max-w-md mx-auto` (448px max)

| Viewport | Comportamento | Problema |
|----------|---------------|----------|
| **320px (mobile)** | Container = 314px (com `px-3`) — **OK**, usa 98% largura | — |
| **375px (mobile)** | Container = 369px — **OK** | — |
| **768px (tablet)** | Container = 448px (max-w-md) — **deixa 320px margens laterais** | ⚠️ Espaço desperdiçado |
| **1024px (desktop)** | Container = 448px — **576px margens** | ⚠️ Mobile-only em desktop |
| **1920px (large)** | Container = 448px — **1472px margens** | ⚠️ Inaceitável para PWA desktop |

### 3.2 TripForm — 6 Seções em Mobile (320px)

| Seção | Layout | Problemas 320px |
|-------|--------|-----------------|
| 1. Saída | Grid 2 col (Data/Hora), Fuel 5 cols | **Fuel 5 cols = 56px cada** — labels cortados ("Cheio", "3/4", "1/2", "1/4", "Vazio") |
| 2. Vistoria | Toggle 2 cols (OK), Expandido stack | Toggle `h-14` OK; Fotos: botões Câmera/Galeria `flex gap-2` — **Câmera label "Tirar Foto (Câmera)" corta** |
| 3. Paradas | Stack vertical, selects full-width | Selects `h-11` OK; Reorder buttons `w-8 h-8` — **32px touch target (abaixo 44px)** |
| 4. Paciente | Toggle 2 cols, Expandido stack | Mesmo problema Fuel: labels longos "Sim, compareceu" / "Não compareceu" em 50% largura |
| 5. Extras | Toggle 2 cols, Tags wrap | Tags quick-add `flex-wrap` — OK |
| 6. Retorno | Grid 2 col (Hora/KM), Fuel 5 cols | Mesmo problema Fuel selector |

### 3.3 Registrations — Tabelas/Lists Horizontal

- **Não há tabelas** — usa cards verticais (`divide-y`), **responsivo por natureza** ✅
- Tab bar: `grid grid-cols-3` — **3 abas em 320px = ~100px cada** — labels "Motoristas", "Veículos", "Cidades/Inst." **cortados/truncados**
- Selects `h-11` (44px) — touch target OK

### 3.4 MonthlyReport — Cards Métricas 4 Colunas

- `grid grid-cols-4 gap-1.5` em 320px: **4 cards = ~75px cada** — números `text-lg` cabem, labels `text-[9px]` minúsculos
- **Tablet 768px:** Continua 4 cols (não muda para 2x2) — espaço desperdiçado
- Preview cards: stack vertical — OK

### 3.5 ExportChoiceModal / SettingsAndBackup

- Modal: `max-w-md` — **sempre 448px** mesmo em desktop
- `sm:flex-row` apenas em MonthlyReport (linha 446) e ExportChoiceModal (linha 211) — **pouco uso de breakpoint sm**

---

## 4. ESTADOS DE UI — MAPEAMENTO

### 4.1 Loading States

| Componente | Loading Pattern | Consistência |
|------------|-----------------|--------------|
| **TripForm** | `isSaving` → button `disabled + "Salvando..." + Loader2 animate-spin` | ✅ Padrão |
| **MonthlyReport** | `isExporting` ('pdf'|'excel'|'text') → button `disabled + Loader2` | ✅ Mesmo padrão |
| **ExportChoiceModal** | `isSharing` → todos botões `disabled + Loader2` | ✅ |
| **SettingsAndBackup** | `isExportingBackup` / `isImporting` → button `disabled + texto` | ⚠️ **Sem spinner** no import |
| **QuickAddModal** | Nenhum — save síncrono | — |
| **Photo Upload** | `isCompressingDamagePhoto` / `isCompressingPatientPhoto` → `"Processando foto..." animate-pulse` | ✅ Único com texto de progresso |

**Gap:** Não há **skeleton loaders** para listas (TripsList, Registrations, MonthlyReport preview). Lista aparece vazia até dados carregarem.

### 4.2 Error States

| Componente | Pattern | Exemplo |
|------------|---------|---------|
| **TripForm** | `formError` state → `bg-red-50 border-2 border-red-400 p-3 rounded-xl` + `AlertTriangle` + `animate-shake` | Linha 552-560 |
| **MonthlyReport** | `alert()` nativo para erros de exportação | Linha 223-226, 285-288 |
| **ExportChoiceModal** | `statusNotice` → `bg-blue-50 border-b border-blue-200` (info) | Linha 180-185 |
| **SettingsAndBackup** | `feedback` state → toast `bg-emerald-600`/`bg-red-600` fixed top | Linha 159-174 |
| **Registrations** | `confirm()` nativo para delete | Linha 77, 101, 123, 146 |
| **TripForm (photo quota)** | `alert()` + `confirm()` customizado | Linha 305-326 |

**Inconsistências:**
- **3 padrões diferentes:** Inline banner (TripForm), Toast (Settings), Alert nativo (MonthlyReport, Registrations), Status notice (ExportChoiceModal)
- **Sem error boundary UI** — ErrorBoundary.tsx só mostra fallback genérico

### 4.3 Empty States

| Componente | Empty State | Qualidade |
|------------|-------------|-----------|
| **TripsList** | Ilustração Calendar + "Nenhuma viagem registrada" + CTA botão verde | ✅ Bom |
| **Registrations (cada aba)** | "Nenhum motorista/veículo/cidade cadastrado ainda" — texto centralizado | ✅ Simples |
| **MonthlyReport Preview** | Calendar + "Nenhuma viagem em {mês}" + botão "Ver Todas" | ✅ Bom |
| **ExportChoiceModal** | N/A — só abre com blob válido | — |
| **Photo Gallery** | Não renderiza se array vazio (condicional) | ⚠️ **Sem estado vazio visual** |
| **TripsList Search** | "Nenhuma viagem encontrada" + "Limpar" | ✅ |

### 4.4 Success Feedback

| Componente | Pattern |
|------------|---------|
| **TripForm** | Fecha modal + navega (via onSave parent) — **sem toast próprio** |
| **MonthlyReport** | `exportNotice` → `bg-emerald-600 text-white` banner + abre modal/viewer | ✅ |
| **ExportChoiceModal** | `statusNotice` → `bg-blue-50` banner informativo | ✅ |
| **SettingsAndBackup** | Toast `bg-emerald-600` auto-dismiss 3s | ✅ |
| **Registrations** | `onRefreshData()` → lista atualiza — **sem feedback visual** | ❌ |
| **QuickAddModal** | Fecha + `onSuccess` → parent atualiza — **sem feedback** | ❌ |

---

## 5. TEMA JARVIS / HOLOGRAPHIC — REFERÊNCIA VOX DUTRA

> **Contexto:** Memória do projeto Vox Dutra menciona "tema JARVIS holographic, azul-900, slate, efeitos glassmorphism"

### 5.1 O que EXISTE no Diário de Bordo

| Elemento | Presente? | Onde |
|----------|-----------|------|
| **Azul-900 (#1e3a8a) como primary** | ✅ | Headers, botões primários, rings, badges ativos, manifest `theme_color` |
| **Slate scale neutra** | ✅ | Fundos (`slate-100`, `slate-50`), textos (`slate-900`→`slate-400`), borders (`slate-200`/`slate-300`) |
| **Glassmorphism (`backdrop-blur`)** | ⚠️ **Apenas 3 usos** | 1. ExportChoiceModal backdrop (`bg-black/80 backdrop-blur-xs`)<br>2. TripForm fixed bar (`bg-white/95 backdrop-blur-md`)<br>3. PhotoViewer/PdfViewer toolbar (`bg-white/10 backdrop-blur`) |
| **Glow/Ring effects** | ✅ | `ring-2 ring-emerald-300`, `ring-2 ring-amber-300`, `ring-2 ring-red-300`, `ring-2 ring-blue-300` nos toggles ativos |
| **Amber/Gold accents** | ✅ | Versão badges (`bg-amber-400 text-blue-950`), Fuel icons selecionados (`text-amber-300`), Loader icons |
| **Dark surfaces** | ❌ | Não há `bg-slate-900`/`bg-slate-950` — app é **light-only** |
| **Animated gradients** | ❌ | Apenas 1 gradiente estático (MonthlyReport destinos card) |
| **Holographic borders** | ❌ | Borders são sólidos `border-slate-200`/`border-blue-300` |

### 5.2 Veredito: **NÃO É TEMA JARVIS/HOLOGRAPHIC**

É um **design system mobile-first clean, blue/slate based** com:
- ✅ Cores primárias alinhadas (blue-900)
- ✅ Ring/glow nos toggles (bom toque)
- ❌ Sem dark mode
- ❌ Sem glassmorphism sistemático
- ❌ Sem animações de transição de página
- ❌ Sem partículas/backgrounds animados
- ❌ Tipografia não tem "tech/mono" identity além de números

**Recomendação:** Se quiser JARVIS, precisaria: (1) Dark mode base `slate-950`, (2) Glassmorphism cards (`bg-white/10 backdrop-blur-md`), (3) Border glow `border-blue-500/30`, (4) Mono font para todos labels, (5) Micro-animações `transition-all duration-200`.

---

## 6. ACESSIBILIDADE VISUAL — ESTADOS DE INTERAÇÃO

### 6.1 Focus Visible

| Elemento | Focus Style | Conforme WCAG 2.4.7? |
|----------|-------------|----------------------|
| **Inputs (text/select/textarea)** | `focus:border-blue-700/800 focus:outline-hidden` — **border only** | ⚠️ **Border-only pode falhar** em alto contraste (precisa 3:1 contra adjunto) |
| **Buttons** | `active:bg-*` / `hover:*` — **sem `focus-visible:ring`** | ❌ **Falha** — keyboard users não veem foco |
| **Selects** | Mesmo inputs — `focus:border-blue-700` | ⚠️ |
| **Tab buttons (Registrations)** | Sem focus style visível | ❌ |
| **BottomNav** | Sem `focus-visible` | ❌ |
| **Modal close (X)** | `hover:text-white hover:bg-blue-800` — sem focus | ❌ |
| **Photo gallery items** | Sem focus | ❌ |

**Crítico:** **Nenhum elemento tem `focus-visible:ring-2 ring-blue-500 ring-offset-2`** — violação WCAG AA.

### 6.2 Hover / Active States

| Elemento | Hover | Active | Touch (active) |
|----------|-------|--------|----------------|
| **Primary Buttons** | `hover:bg-blue-800` | `active:bg-blue-800`/`active:bg-blue-950` | ✅ `active:scale-95`/`active:scale-98` em alguns |
| **Secondary Buttons** | `hover:bg-slate-100` / `hover:bg-blue-50` | `active:bg-slate-200` / `active:bg-blue-100` | ✅ |
| **Toggle Buttons (Damage/Patient/Extras)** | Não têm hover (mobile-first) | `active:bg-*` + `ring` | ✅ Ring indica seleção |
| **Icon Buttons (Edit/Delete)** | `hover:text-blue-900` / `hover:text-red-600` | `active:bg-slate-100` / `active:bg-red-50` | ✅ |
| **List Items (TripsList)** | Não | `active:bg-slate-50` | ✅ |
| **BottomNav** | `hover:text-slate-800` | `active:scale-95` | ✅ |

**Gap:** Hover states inconsistentes — alguns têm, outros não. Touch `active:` presente na maioria.

### 6.3 Disabled States

| Elemento | Style | Contraste |
|----------|-------|-----------|
| **Submit Buttons** | `disabled:opacity-50` — **apenas opacity** | ❌ **Falha WCAG** — texto cinza sobre bg cinza |
| **Selects (Instituição)** | `disabled:bg-slate-100 disabled:text-slate-400` | ✅ Melhor |
| **Inputs** | Não há disabled visível | — |
| **Reorder Buttons** | `disabled:opacity-30` | ❌ Opacity only |

### 6.4 Contraste (WCAG AA 4.5:1 / AAA 7:1)

| Combinação | Contraste Estimado | Status |
|------------|-------------------|--------|
| `text-blue-900` on `bg-white` | ~12:1 | ✅ AAA |
| `text-slate-900` on `bg-white` | ~16:1 | ✅ AAA |
| `text-slate-700` on `bg-white` | ~6:1 | ✅ AA |
| `text-slate-600` on `bg-white` | ~4.5:1 | ⚠️ **Limite AA** |
| `text-slate-500` on `bg-white` | ~3.5:1 | ❌ **Falha AA** (usado em helper text) |
| `text-amber-900` on `bg-amber-50` | ~8:1 | ✅ AA |
| `text-red-900` on `bg-red-50` | ~7:1 | ✅ AA |
| `text-blue-950` on `bg-amber-400` (version badge) | ~8:1 | ✅ AA |
| `text-white` on `bg-blue-900` | ~9:1 | ✅ AAA |
| `text-white` on `bg-emerald-600` | ~4.5:1 | ⚠️ Limite AA |
| `text-white` on `bg-red-600` | ~5:1 | ✅ AA |
| `text-slate-400` on `bg-white` (icon buttons) | ~2.5:1 | ❌ **Falha** — ícones decorativos OK, mas se forem únicos indicadores... |

---

## 7. ANIMAÇÕES / TRANSIÇÕES

### 7.1 Inventário de `transition-*`

| Componente | Transições | Duração | Easing |
|------------|------------|---------|--------|
| **TripForm Toggles** | `transition-all` | Padrão (150ms) | Padrão |
| **TripForm Expandidos** | `animate-in fade-in duration-150` | 150ms | — |
| **Buttons (geral)** | `transition` / `transition-all` | Padrão | Padrão |
| **BottomNav** | `transition-all` | Padrão | Padrão |
| **Modals (QuickAdd/ExportChoice)** | `animate-in fade-in zoom-in-95 duration-150` | 150ms | — |
| **PhotoViewer/PdfViewer** | `animate-in fade-in` (implícito) | — | — |
| **PWA Banners** | `animate-in fade-in` | — | — |
| **TripsList Cards** | `transition active:bg-slate-50` | — | — |
| **Registrations Tabs** | `transition` | — | — |
| **Settings Toggles (switch)** | `after:transition-all` | — | — |

### 7.2 `prefers-reduced-motion`

> **❌ AUSENTE** — Nenhum `@media (prefers-reduced-motion: reduce)` no CSS. Animações `animate-in` (Tailwind v4) **não respeitam** reduced motion automaticamente.

### 7.3 Qualidade das Animações

- **Boas:** Modal zoom-in-95 + fade (150ms) — suave, não distrai
- **Boas:** Toggle rings — feedback imediato
- **Ruins:** `transition-all` em botões — anima propriedades desnecessárias (box-shadow, transform, color, border)
- **Ausentes:** Page transitions, list reorder animation, skeleton shimmer

---

## 8. PWA / INSTALL — MANIFEST & CONFIG

### 8.1 manifest.json (public/) — **Bem Configurado**

| Campo | Valor | Status |
|-------|-------|--------|
| `name` | "Diário de Bordo - Saúde Barra Velha" | ✅ |
| `short_name` | "Diário Saúde" (≤12 chars) | ✅ |
| `display` | "standalone" | ✅ |
| `orientation` | "portrait" | ✅ (mobile-first) |
| `theme_color` | "#1e3a8a" (blue-900) | ✅ Matches brand |
| `background_color` | "#1e3a8a" | ✅ Splash screen color |
| `start_url` | "/" | ✅ |
| `scope` | "/" | ✅ |
| `icons` | 192, 512, maskable 512, apple-touch 180, favicon SVG | ✅ Completo |
| `shortcuts` | 3: Nova Viagem, Relatório, Horas Extras | ✅ App shortcuts |

### 8.2 vite.config.ts — VitePWA Config

| Config | Valor | Status |
|--------|-------|--------|
| `registerType` | `'autoUpdate'` | ✅ |
| `includeAssets` | favicon.svg, png, apple-touch, icons | ✅ |
| `devOptions.enabled` | `true` | ✅ Dev testing |
| `manifest.id` | `'/'` | ✅ |

### 8.3 PWA Components

| Componente | Função | Qualidade |
|------------|--------|-----------|
| **PWAInstallBanner.tsx** | Banner fixo `bottom-28` (acima nav) | ✅ Bem posicionado, dismissível |
| **PWAUpdateToast.tsx** | Toast update disponível | ✅ Auto-update support |

### 8.4 Gaps PWA

- ❌ **Splash screens** não definidas (Apple precisa `apple-launch-screen` meta tags)
- ❌ **Maskable icon** safe zone não verificado (ícone 512px purpose maskable OK)
- ❌ `description` no manifest > 130 chars (truncado em algumas stores)
- ❌ `categories` não definido (ajuda discoverability)
- ❌ `screenshots` não definidos (para PWA store listing)

---

## 9. DESIGN SYSTEM GAPS — COMPONENTES BASE FALTANDO

### 9.1 Componentes Duplicados (Devem ser Extraídos)

| Componente | Ocorrências | Arquivos |
|------------|-------------|----------|
| **Fuel Selector (5 btns)** | 2x | TripForm linhas 731-750, 1333-1351 |
| **Toggle Button Pair (Sim/Não)** | 3x | TripForm: Damage (769), Patient (1051), Extras (1191) |
| **Input com Label + Icon** | 20+ | Todos formulários |
| **Select Estilizado** | 15+ | TripForm, Registrations, QuickAddModal, Settings |
| **Card Container (white + border + shadow-xs + rounded-2xl)** | 30+ | Todo lugar |
| **Action Button (h-12/h-13, bg-blue-900, white, rounded-xl)** | 25+ | Todo lugar |
| **Icon Button (p-2, hover:text-*, active:bg-*)** | 20+ | Listas, headers |
| **Badge (inline-flex px-2 py-0.5 rounded, border colorido)** | 15+ | TripsList, MonthlyReport, TripForm |
| **Metric Card (p-2/3, rounded-xl, border, centered)** | 4x | MonthlyReport header |
| **Section Header (número circle + título + badge)** | 6x | TripForm 6 seções |
| **Photo Gallery com Viewer** | 4x | TripForm (2), MonthlyReport (2) |
| **Storage Quota Indicator** | 2x | TripForm (Damage + Patient) |

### 9.2 Componentes Base Ausentes (Design System Mínimo)

| Componente | Necessidade | Prioridade |
|------------|-------------|------------|
| `Button` (variants: primary, secondary, ghost, danger, sizes) | Unificar 25+ variações | **ALTA** |
| `Input` / `Textarea` / `Select` (com label, error, icon) | Unificar formulários | **ALTA** |
| `Card` (header, body, footer, variants) | Unificar containers | **ALTA** |
| `ToggleGroup` / `SegmentedControl` (Damage/Patient/Extras) | Substituir 3 implementações | **ALTA** |
| `FuelSelector` | Extrair duplicata | **MÉDIA** |
| `Badge` (semantic: success, warning, danger, info) | Padronizar badges | **MÉDIA** |
| `Modal` (base com backdrop, focus trap, sizes) | Unificar 5+ modais | **ALTA** |
| `Toast` / `Snackbar` (unificar 3 padrões error/success) | Consistência feedback | **ALTA** |
| `EmptyState` (ilustração, título, descrição, action) | Padronizar vazios | **MÉDIA** |
| `LoadingState` (skeleton, spinner, overlay) | Adicionar skeletons | **MÉDIA** |
| `Tabs` (Registrations, BottomNav) | Unificar | **MÉDIA** |
| `Avatar` (inicial nome, fallback) | TripForm, Registrations, TripsList | **BAIXA** |
| `Divider` | Substituir `border-b`/`divide-y` | **BAIXA** |
| `Tooltip` | Substituir `title` nativo | **BAIXA** |

---

## 10. PRIORIZAÇÃO DE CORREÇÕES VISUAIS

### 🔴 CRÍTICO (Bloqueia Acessibilidade / UX Grave)

| # | Item | Esforço | Impacto |
|---|------|---------|---------|
| 1 | **Adicionar `focus-visible:ring-2 ring-blue-500 ring-offset-2` em TODOS elementos interativos** | Baixo | WCAG AA compliance |
| 2 | **Corrigir disabled states: remover `opacity-50` only, usar `bg-slate-200 text-slate-400 cursor-not-allowed`** | Baixo | WCAG AA + UX |
| 3 | **Fuel Selector 5 cols em 320px: labels cortados → usar `grid-cols-2` + `grid-cols-3` ou scroll horizontal** | Médio | Usabilidade mobile |
| 4 | **Adicionar `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; } }` no CSS** | Baixo | Acessibilidade vestibular |

### 🟠 ALTO (Inconsistências Visuais Graves / DX)

| # | Item | Esforço | Impacto |
|---|------|---------|---------|
| 5 | **Criar componentes base: Button, Input, Select, Card, Modal, Toast** | Alto | Elimina 80% duplicação, facilita manutenção |
| 6 | **Extrair FuelSelector, TogglePair, SectionHeader como componentes reutilizáveis** | Médio | TripForm -500 linhas |
| 7 | **Unificar 3 padrões de error/success feedback (Inline banner, Toast, Alert nativo, Status notice) → 1 Toast system** | Médio | Consistência UX |
| 8 | **Corrigir `text-slate-500`/`text-slate-400` em helper texts → mínimo `text-slate-600` para AA** | Baixo | Contraste |
| 9 | **Tab bar Registrations: labels truncados em 320px → ícones only ou scroll horizontal** | Baixo | Usabilidade mobile |

### 🟡 MÉDIO (Polimento / Design System)

| # | Item | Esforço | Impacto |
|---|------|---------|---------|
| 10 | **Definir design tokens semânticos (CSS variables) para cores, spacing, radius, shadows** | Médio | Dark mode ready, theming |
| 11 | **Padronizar `h-12` (48px) para TODOS inputs/selects/buttons touch targets** | Baixo | Consistência touch |
| 12 | **Unificar `rounded-xl` para cards/inputs, `rounded-2xl` para containers, remover `rounded-3xl`** | Baixo | Consistência visual |
| 13 | **Adicionar skeleton loaders para TripsList, Registrations, MonthlyReport preview** | Médio | Perceived performance |
| 14 | **Responsividade tablet/desktop: remover `max-w-md` ou fazer container fluido com breakpoints** | Médio | PWA desktop usable |
| 15 | **Adicionar splash screens Apple + manifest categories/screenshots** | Baixo | PWA store quality |

### 🟢 BAIXO (Nice to Have / JARVIS Theme)

| # | Item | Esforço | Impacto |
|---|------|---------|---------|
| 16 | **Implementar Dark Mode (slate-950 base, glassmorphism cards, border glows)** | Alto | JARVIS theme real |
| 17 | **Page transitions (slide, fade) com `prefers-reduced-motion` respect** | Médio | App feel nativo |
| 18 | **Micro-animações: list reorder, card expand, button press ripple** | Médio | Polish |
| 19 | **Typography scale: definir `text-xs`/`text-sm`/`text-base`/`text-lg` semânticos, remover `text-[10px]`/`text-[11px]`** | Baixo | Consistência typo |

---

## 11. RESUMO EXECUTIVO

| Dimensão | Score | Comentário |
|----------|-------|------------|
| **Design Tokens** | 4/10 | Zero config custom, só utilitários Tailwind v4 defaults |
| **Consistência Componentes** | 5/10 | Funcional mas cada tela "reinventa" botões, cards, inputs |
| **Responsividade** | 3/10 | `max-w-md` trava em 448px — **mobile-only de facto** |
| **Estados UI** | 5/10 | 4 padrões diferentes de feedback, sem skeletons |
| **Tema JARVIS** | 2/10 | Só cores blue/slate — sem glassmorphism, dark, animações |
| **Acessibilidade Visual** | 3/10 | **Focus visible ausente**, disabled states falham AA, contraste helper text falha |
| **Animações** | 5/10 | Básicas, suaves, mas sem reduced-motion respect |
| **PWA/Install** | 8/10 | Manifest excelente, shortcuts, auto-update — faltam splash/screenshots |

**Score Geral: 4.4/10** — **Funcional para mobile, mas não é um Design System. Precisa refatoração de componentes base + acessibilidade urgente.**

---

## 12. PRÓXIMOS PASSOS RECOMENDADOS (Ordem de Execução)

1. **Semana 1:** Críticos #1-4 (A11y + Fuel selector + reduced-motion)
2. **Semana 2-3:** Altos #5-7 (Design System core: Button, Input, Card, Modal, Toast, ToggleGroup)
3. **Semana 3-4:** Altos #8-9 + Médios #10-13 (Tokens semânticos, touch targets, skeletons, responsividade)
4. **Semana 5+:** Baixos #14-19 (Desktop PWA, Dark Mode/JARVIS, polimento)

---

*Relatório gerado em 02/12/2026 — Auditoria UI/UX FASE 2 — Diário de Bordo Saúde Barra Velha v6*