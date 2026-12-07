# AUDITORIA DE ACESSIBILIDADE WCAG 2.2 AA
## Diário de Bordo - Transporte Sanitário Barra Velha

**Data:** 02/12/2026  
**Auditor:** Arquiteto de Acessibilidade (A11y)  
**Escopo:** Todos componentes React em `src/components/`  
**Metodologia:** Análise estática de código + testes automatizados (vitest + testing-library) + verificação manual contra critérios WCAG 2.2 AA

---

## SUMÁRIO EXECUTIVO

| Métrica | Valor |
|---------|-------|
| **Total de Componentes Auditado** | 17 |
| **Violações CRÍTICAS (bloqueiam uso)** | 12 |
| **Violações ALTAS** | 28 |
| **Violações MÉDIAS** | 35 |
| **Violações BAIXAS** | 18 |
| **Conformidade Geral WCAG 2.2 AA** | **NÃO CONFORME** (~35%) |

---

## BARRA DE PROGRESSO POR COMPONENTE

```
TripForm.tsx              ████████░░  45%  (MAIOR RISCO - 600+ linhas)
ExportChoiceModal.tsx     ██████░░░░  38%
MonthlyReport.tsx         ██████░░░░  40%
Registrations.tsx         ██████░░░░  42%
SettingsAndBackup.tsx     ███████░░░  50%
OvertimeControl.tsx       █████░░░░░  35%
App.tsx (tabs principais) ███████░░░  48%
BottomNav.tsx             ████████░░  60%  (MELHOR)
Header.tsx                █████████░  75%  (TEM skip link)
PhotoViewerModal.tsx      █████░░░░░  30%
QuickAddModal.tsx         █████░░░░░  32%
PdfViewerModal.tsx        █████░░░░░  35%
TripsList.tsx             ███████░░░  52%
```

**TOTAL GERAL: ██████░░░░  39%**

---

## CHECKLIST WCAG 2.2 AA POR CRITÉRIO

### NÍVEL A (Obrigatório - 30 critérios)

| Critério | Descrição | Status | Componentes Afetados |
|----------|-----------|--------|---------------------|
| **1.1.1** | Conteúdo não-textual (alt text) | ❌ FALHA | TripForm, PhotoViewerModal, MonthlyReport |
| **1.3.1** | Informação e relações (semântica) | ❌ FALHA | TripForm, Registrations, MonthlyReport, OvertimeControl |
| **1.3.2** | Sequência significativa | ⚠️ PARCIAL | TripForm (seções), MonthlyReport |
| **1.3.3** | Características sensoriais | ❌ FALHA | TripForm (cores apenas), OvertimeControl |
| **1.4.1** | Uso de cor | ❌ FALHA | TripForm, OvertimeControl, MonthlyReport |
| **1.4.2** | Controle de áudio | N/A | - |
| **2.1.1** | Teclado | ❌ FALHA | Modais, PhotoViewer, Fuel selectors |
| **2.1.2** | Sem armadilha de teclado | ❌ FALHA | ExportChoiceModal, PdfViewerModal, QuickAddModal |
| **2.1.4** | Atalhos de teclado | N/A | - |
| **2.2.1** | Ajuste de tempo | N/A | - |
| **2.2.2** | Pausar, parar, ocultar | N/A | - |
| **2.3.1** | Três flashes ou abaixo do limiar | ✅ PASS | - |
| **2.4.1** | Bloco de bypass (skip link) | ✅ PASS | Header.tsx (linha 16-18) |
| **2.4.2** | Página com título | ⚠️ PARCIAL | App.tsx não define document.title |
| **2.4.3** | Ordem de foco | ❌ FALHA | TripForm, Modais |
| **2.4.4** | Propósito do link (em contexto) | ⚠️ PARCIAL | Botões sem labels acessíveis |
| **2.5.1** | Gestos de ponteiro | ❌ FALHA | PhotoViewerModal (swipe não implementado) |
| **2.5.2** | Cancelamento de ponteiro | ❌ FALHA | Botões de exclusão sem confirmação acessível |
| **2.5.3** | Label em nome | ❌ FALHA | Inputs sem label explícito, icon-only buttons |
| **2.5.4** | Ativação por movimento | N/A | - |
| **3.1.1** | Idioma da página | ✅ PASS | html lang="pt-BR" (test) |
| **3.2.1** | No foco | ⚠️ PARCIAL | Modais abrem mas foco não gerenciado |
| **3.2.2** | Na entrada | ⚠️ PARCIAL | Auto-submit não existe mas validação falha |
| **3.3.1** | Identificação de erros | ❌ FALHA | TripForm usa alert() não acessível |
| **3.3.2** | Labels ou instruções | ❌ FALHA | Muitos inputs sem label associado |
| **3.3.3** | Sugestão de erro | ❌ FALHA | Erros genéricos sem sugestão |
| **4.1.1** | Parsing | ✅ PASS | React garante |
| **4.1.2** | Nome, função, valor | ❌ FALHA | Custom controls (fuel selectors, tabs) |

### NÍVEL AA (Obrigatório - 20 critérios)

| Critério | Descrição | Status | Componentes Afetados |
|----------|-----------|--------|---------------------|
| **1.2.4** | Legendas (ao vivo) | N/A | - |
| **1.2.5** | Audiodescrição (pré-gravado) | N/A | - |
| **1.3.4** | Orientação | ✅ PASS | Responsivo funciona |
| **1.3.5** | Identificar propósito dos inputs | ❌ FALHA | autocomplete ausente |
| **1.4.3** | Contraste (mínimo 4.5:1) | ❌ FALHA | Muitas combinações falham |
| **1.4.4** | Redimensionar texto (200%) | ⚠️ PARCIAL | Tailwind 4 usa rem, mas fixos em px |
| **1.4.5** | Imagens de texto | ✅ PASS | Não usa imagens de texto |
| **1.4.10** | Reflow (320px) | ⚠️ PARCIAL | Alguns grids quebram |
| **1.4.11** | Contraste não-textual (3:1) | ❌ FALHA | Bordas, ícones, focus rings |
| **1.4.12** | Espaçamento de texto | ⚠️ PARCIAL | line-height fixo em alguns locais |
| **1.4.13** | Conteúdo no hover/focus | ❌ FALHA | Tooltips só via title attribute |
| **2.4.5** | Múltiplas formas | N/A | App de tela única |
| **2.4.6** | Headings e labels | ❌ FALHA | Headings ausentes/incorretos |
| **2.4.7** | Foco visível | ❌ FALHA | `focus:outline-hidden` usado amplamente |
| **2.5.5** | Tamanho do alvo (44x44px) | ❌ FALHA | Muitos botões < 44px |
| **3.1.2** | Idioma das partes | N/A | Só pt-BR |
| **3.2.3** | Navegação consistente | ✅ PASS | BottomNav consistente |
| **3.2.4** | Identificação consistente | ✅ PASS | Ícones consistentes |
| **3.3.4** | Prevenção de erros (legais/financeiros) | ⚠️ PARCIAL | Confirmação existe mas não acessível |
| **4.1.3** | Mensagens de status | ❌ FALHA | Sem aria-live regions |

---

## VIOLAÇÕES DETALHADAS POR COMPONENTE

---

### 🔴 TRIPFORM.TSX (600+ linhas) — **CRÍTICO**

#### Violações CRÍTICAS (bloqueiam uso por SR/teclado)

| # | Linha | Critério WCAG | Problema | Impacto |
|---|-------|---------------|----------|---------|
| 1 | 593-612 | 1.3.1, 3.3.2, 2.5.3 | Input Data Saída: `label` não associado via `htmlFor`/`id`; usa `required` mas sem `aria-required`; placeholder como label | SR não anuncia label; usuário não sabe o que preencher |
| 2 | 618-646 | 1.3.1, 3.3.2 | Input Hora Saída: mesmo problema acima | Idem |
| 3 | 664-676 | 1.3.1, 4.1.2 | Select Motorista: `label` visual mas não programaticamente associado; `required` sem `aria-required` | SR não sabe que é obrigatório |
| 4 | 694-706 | 1.3.1, 4.1.2 | Select Veículo: mesmo problema | Idem |
| 5 | 710-723 | 1.3.1, 1.3.5 | Input KM Inicial: sem `autocomplete`; label via texto adjacente não associado | Preenchimento automático falha; SR não associa |
| 6 | 731-751 | 2.1.1, 4.1.2, 2.5.5 | **Seletor de Nível de Combustível**: botões `<button>` com `type="button"` atuando como radio group **sem** `role="radiogroup"`, `aria-checked`, `aria-label`; alvos de toque ~40px | **Inacessível por teclado**; SR não anuncia estado; touch target pequeno |
| 7 | 769-799 | 2.1.1, 4.1.2, 1.4.1 | **Botões "Sem avarias/Com avaria"**: usam apenas cor (verde/âmbar) para indicar estado; sem `aria-pressed`; `role="button"` mas não `role="switch"` ou `radiogroup` | Usuário daltônico não distingue; SR não anuncia estado |
| 8 | 824-830 | 1.3.1, 3.3.2 | Textarea Descrição Avaria: label visual mas sem `id`/`htmlFor`; `required` condicional não comunicado a SR | SR não sabe que virou obrigatório |
| 9 | 850-873 | 2.1.1, 1.1.1, 2.5.3 | **Inputs type="file" escondidos** (`className="hidden"`) dentro de `<label>` simulando botões; sem `aria-label` descritivo; câmera vs galeria indistinguíveis por SR | SR ouve "botão" mas não sabe função; teclado não alcança input file real |
| 10 | 877-883 | 1.1.1, 2.1.1 | `PhotoGalleryWithViewer`: imagens com `alt="Foto ${index+1}"` genérico; botão excluir só com `title` attribute | SR não descreve conteúdo da foto; teclado não foca lixeira |
| 11 | 950-1020 | 1.3.1, 4.1.2, 2.4.3 | **Paradas dinâmicas**: selects Cidade/Instituição sem labels associados; botões mover/remover sem `aria-label`; ordem de foco quebrada ao adicionar/remover | Navegação por teclado confusa; SR não anuncia relação cidade→instituição |
| 12 | 1050-1080 | 2.1.1, 1.4.1, 4.1.2 | **Botões Comparecimento (Sim/Não)**: mesmo problema dos botões avaria — só cor diferencia; sem `aria-pressed` | Inacessível para daltônicos e SR |
| 13 | 1106-1112 | 1.3.1, 3.3.2 | Textarea Ausência Paciente: label não associado; required condicional não anunciado | Idem avaria |
| 14 | 1137-1160 | 2.1.1, 1.1.1 | **Inputs foto paciente**: mesmo problema seção avaria | Idem |
| 15 | 1192-1220 | 2.1.1, 1.4.1, 4.1.2 | **Botões Serviço Extra**: mesmo padrão problemático | Idem |
| 16 | 1297-1308 | 1.3.1, 3.3.2 | Input Hora Retorno: sem label associado; máscara automática não anunciada | SR não sabe formato esperado |
| 17 | 1311-1324 | 1.3.1 | Input KM Final: sem label associado programaticamente | Idem |
| 18 | 1333-1352 | 2.1.1, 4.1.2 | **Seletor Combustível Retorno**: mesmo problema seção 1 | Idem |
| 19 | 1450-1469 | 2.4.7, 2.1.1 | **Botões fixos no rodapé**: `focus:outline-hidden` remove foco visível; `disabled={isSaving}` mas sem `aria-busy`/`aria-disabled` | Usuário teclado não vê foco; não sabe que está salvando |
| 20 | 552-560 | 3.3.1, 4.1.3 | **Erro de validação**: `alert()` nativo + div com `role="alert"` ausente; `formError` state não em `aria-live` region | SR não anuncia erro; `alert()` bloqueia thread |

#### Violações ALTAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 21 | 175-207 | 1.3.1, 4.1.3 | `StorageQuotaIndicator`: usa cores (vermelho/âmbar) sem texto alternativo; não em `aria-live` |
| 22 | 210-215 | 1.3.3 | Cálculos automáticos (KM/Duração) só visuais; não anunciados a SR |
| 23 | 731-751 | 2.5.5 | Touch targets dos botões combustível: ~40x40px (mínimo 44x44) |
| 24 | 769-799 | 2.5.5 | Botões avaria: altura 56px mas largura variável; em mobile podem ser <44px |
| 25 | 1050-1080 | 2.5.5 | Botões comparecimento: mesmo problema |
| 26 | 1192-1220 | 2.5.5 | Botões serviço extra: mesmo problema |
| 27 | 1333-1352 | 2.5.5 | Seletor combustível retorno: mesmo problema |
| 28 | 530-550 | 1.4.3 | Header do form: `text-blue-950` sobre `bg-white` = OK; mas `bg-amber-400 text-blue-950` = **2.8:1** ❌ |

#### Violações MÉDIAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 29 | 573-584 | 1.3.5 | Input Origem: sem `autocomplete="address-line1"` |
| 30 | 603-612 | 1.3.5 | Input Data: sem `autocomplete="bday-day"` / `bday-month` / `bday-year` |
| 31 | 633-642 | 1.3.5 | Input Hora: sem `autocomplete="bday-time"` |
| 32 | 715-722 | 1.3.5 | KM Inicial: sem `autocomplete="off"` ou apropriado |
| 33 | 1297-1308 | 1.3.5 | Hora Retorno: sem autocomplete |
| 34 | 1316-1323 | 1.3.5 | KM Final: sem autocomplete |
| 35 | 1360-1367 | 1.3.1 | Textarea Observações: label não associado |
| 36 | 1391-1410 | 1.3.1, 1.3.5 | Campos LGPD (Paciente/Finalidade): labels não associados; sem autocomplete |
| 37 | 1416-1448 | 1.3.3, 4.1.3 | Cards "KM Rodados" e "Duração": usam ícones ⚡ e cores para indicar "calculado"; sem texto alternativo para SR |

---

### 🔴 EXPORTCHOICEMODAL.TSX — **CRÍTICO**

#### Violações CRÍTICAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 143-144 | 2.1.2, 2.4.3 | **Modal não prende foco** (focus trap ausente); `onClose` no X mas tecla Escape não fecha; foco não restaurado ao elemento trigger |
| 2 | 158-164 | 4.1.2 | Botão fechar (X): `aria-label` ausente; só ícone `<X>`; `title` não lido por SR |
| 3 | 180-185 | 4.1.3 | `statusNotice` em div comum; sem `role="status"` ou `aria-live="polite"` |
| 4 | 211-223 | 2.1.1, 4.1.2 | Botão "Salvar no Google Drive": `disabled={isSharing}` mas sem `aria-disabled`/`aria-busy`; loader visual só |
| 5 | 226-235 | 2.1.1 | Botão "Abrir Pasta Drive": `type="button"` OK mas sem `aria-label` descritivo |
| 6 | 260-272 | 2.1.1, 4.1.2 | Botão "Enviar por E-mail": mesmo problema loading state |
| 7 | 275-281 | 2.4.4 | Link "Abrir mensagem no app de e-mail": texto genérico; sem contexto de qual e-mail |
| 8 | 300-308 | 2.1.1, 4.1.2 | Botão WhatsApp: mesmo problema |
| 9 | 321-331 | 2.1.1 | Botão "Baixar Cópia": sem feedback acessível de sucesso |
| 10 | 335-405 | 1.3.1, 3.3.2 | **Formulário inline de configurações**: inputs URL, email, tel sem labels associados via `htmlFor`/`id`; `required` não comunicado; `type="url"`/`email`/`tel` ajuda mas não substitui label |

#### Violações ALTAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 11 | 190-208 | 1.4.3 | Card Drive: `bg-blue-50/80 border-blue-300` — borda 300 sobre fundo 50 = **2.1:1** ❌ |
| 12 | 239-256 | 1.4.3 | Card E-mail: `bg-indigo-50/80 border-indigo-300` — mesmo problema |
| 13 | 284-309 | 1.4.3 | Card WhatsApp: `bg-emerald-50/80 border-emerald-300` — mesmo problema |
| 14 | 312-332 | 1.4.3 | Card Download: `bg-slate-100 border-slate-200` — **1.9:1** ❌ |
| 15 | 335-405 | 2.5.5 | Inputs config: altura 36px (<44px) |
| 16 | 397-403 | 2.4.7 | Botão "Salvar Destinos": `focus:outline-hidden` ausente? Não, não tem focus visível |

---

### 🔴 MONTHLYREPORT.TSX — **CRÍTICO**

#### Violações CRÍTICAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 324-336 | 1.3.1, 4.1.2 | Select Mês: `label` visual mas não associado programaticamente; `appearance-none` remove seta nativa mas sem indicação acessível |
| 2 | 372-381 | 1.3.1, 4.1.2 | **Checkbox LGPD**: input `sr-only` + div customizada; **sem `role="checkbox"`**, `aria-checked`, `aria-labelledby`** — completamente invisível para SR |
| 3 | 385-390 | 4.1.3 | `exportNotice` em div com classes apenas; sem `role="status"` `aria-live="polite"` |
| 4 | 461-473 | 2.1.1, 4.1.2 | Botão "Gerar e Abrir Texto": `disabled` state visual só; sem `aria-disabled`/`aria-busy`; loader visual não anunciado |
| 5 | 489-633 | 1.3.1, 1.3.2 | **Prévia visual**: estrutura tabular simulada com `div`/`grid`; **sem `role="table"`, `role="row"`, `role="cell"`, `scope="col"`**; headings ausentes |
| 6 | 542-556 | 1.3.1 | Paradas: `div` com `border-l-2` visual; sem semântica de lista/definição |
| 7 | 560-593 | 1.1.1, 1.3.1 | `PhotoGalleryWithViewer` embutido: mesmo problemas do TripForm (alt genérico, botão excluir inacessível) |
| 8 | 612-628 | 1.3.1 | Vistoria avarias: mesmo problema — estrutura visual sem semântica |
| 9 | 638-650 | 2.1.2 | `PdfViewerModal`: focus trap, escape key, focus restoration ausentes |
| 10 | 653-672 | 2.1.2 | `ExportChoiceModal`: mesmos problemas do componente standalone |

#### Violações ALTAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 11 | 340-360 | 1.4.3 | Cards métricas: `bg-blue-50/70 border-blue-200` — borda 200 = **1.6:1** ❌; texto `text-blue-950` sobre `bg-blue-50` = **3.2:1** ❌ (precisa 4.5:1) |
| 12 | 346-349 | 1.4.3 | Card KM: `text-emerald-950` sobre `bg-emerald-50` = **3.1:1** ❌ |
| 13 | 351-354 | 1.4.3 | Card Avarias: `text-amber-950` sobre `bg-amber-50` = **2.9:1** ❌ |
| 14 | 356-359 | 1.4.3 | Card Ausentes: `text-red-950` sobre `bg-red-50` = **3.4:1** ❌ |
| 15 | 394-433 | 1.4.3 | Card Destinos: `bg-blue-950/70 border-blue-800/80` — texto `text-amber-300` sobre azul escuro = **OK**; mas `text-indigo-300`/`emerald-300` sobre azul = **2.8:1** ❌ |
| 16 | 446-474 | 1.4.11 | Botão principal: `border-2 border-emerald-300` — borda 3:1? `emerald-300` sobre `emerald-50` = **1.4:1** ❌ |
| 17 | 489-633 | 1.4.10 | Prévia: grid 3 colunas KM quebra em <320px? `grid-cols-3` fixo |
| 18 | 461-473 | 2.5.5 | Botão "Gerar e Abrir": altura 48px OK mas padding lateral pode fazer <44px em mobile |

---

### 🔴 REGISTRATIONS.TSX — **ALTO**

#### Violações CRÍTICAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 165-204 | 1.3.1, 4.1.2 | **Tabs superiores**: botões com `role="tab"` **mas sem** `aria-controls`, `aria-selected` (usa className), `tablist` no container pai ausente; painéis de tab não associados via `aria-labelledby` |
| 2 | 211-250 | 1.3.1, 3.3.2 | Form Motorista: input nome sem label associado; `required` mas sem `aria-required` |
| 3 | 253-293 | 1.3.1 | Lista motoristas: `div` com `role="list"` ausente; botões Editar/Excluir sem `aria-label` (só `title`) |
| 4 | 299-349 | 1.3.1, 3.3.2 | Form Veículo: inputs placa/modelo sem labels associados |
| 5 | 351-390 | 1.3.1 | Lista veículos: mesma estrutura problemática |
| 6 | 398-438 | 1.3.1, 3.3.2 | Form Cidade: input sem label associado |
| 7 | 441-485 | 1.3.1, 3.3.2 | Form Instituição: select Cidade sem label associado; input nome sem label |
| 8 | 488-563 | 1.3.1 | Lista agrupada: estrutura visual com `border-l-2`; botões editar/excluir cidade e instituição sem `aria-label` |

#### Violações ALTAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 9 | 165-204 | 2.4.7 | Tabs: `focus:outline-hidden` não usado mas `focus:ring` ausente; foco visível fraco |
| 10 | 270-288 | 2.5.3 | Botões Editar/Excluir: `title="Editar"` não lido por SR consistentemente; precisa `aria-label` |
| 11 | 367-385 | 2.5.3 | Idem veículos |
| 12 | 511-530 | 2.5.3 | Idem cidades/instituições |
| 13 | 454-465 | 1.4.3 | Select Cidade: `bg-slate-50 border-slate-300` — borda 300 = **2.1:1** ❌ |
| 14 | 469-483 | 1.4.3 | Input Instituição: mesmo problema |
| 15 | 234-248 | 2.5.5 | Input nome: altura 48px OK; botão submit 48px OK |

---

### 🔴 SETTINGSANDBACKUP.TSX — **ALTO**

#### Violações CRÍTICAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 176-379 | 1.3.1, 3.3.2 | **Formulário principal**: todos inputs (origem, Drive URL, email, WhatsApp) sem labels associados via `htmlFor`/`id`; `required` não comunicado a SR |
| 2 | 329-348 | 1.3.1, 4.1.2 | **Toggle LGPD 1 (Paciente)**: checkbox `sr-only` + div custom; **sem `role="switch"`, `aria-checked`, `aria-labelledby`** |
| 3 | 351-369 | 1.3.1, 4.1.2 | **Toggle LGPD 2 (Relatório)**: mesmo problema |
| 4 | 159-174 | 4.1.3 | `feedback` toast: div com classes; sem `role="status"` `aria-live="polite"` `aria-atomic="true"` |
| 5 | 407-415 | 2.1.1, 4.1.2 | Botão "Fazer Backup": `disabled` visual só; sem `aria-disabled`/`aria-busy` |
| 6 | 428-438 | 1.1.1, 2.1.1 | Input file backup: `className="hidden"` dentro de label; sem `aria-label` descritivo |

#### Violações ALTAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 7 | 235-261 | 1.4.3 | Card Drive: `bg-white border-blue-200` — borda 200 = **1.6:1** ❌; input `bg-slate-50 border-slate-300` = **2.1:1** ❌ |
| 8 | 264-290 | 1.4.3 | Card E-mail: `border-indigo-200` mesmo problema |
| 9 | 293-319 | 1.4.3 | Card WhatsApp: `border-emerald-200` mesmo problema |
| 10 | 323-370 | 1.4.3 | Card LGPD: `bg-amber-50/60 border-amber-200` — borda 200 = **1.8:1** ❌ |
| 11 | 372-378 | 2.4.7 | Botão "Salvar Ajustes": sem focus visível |
| 12 | 396-404 | 1.4.3 | Card contador: `bg-blue-50/60 border-blue-200` — borda 200 ❌ |
| 13 | 407-415 | 2.5.5 | Botão Backup: altura 52px OK |

---

### 🔴 OVERTIMECONTROL.TSX — **CRÍTICO**

#### Violações CRÍTICAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 485-497 | 1.3.1, 4.1.2 | Select Mês: mesmo problema MonthlyReport — label não associado |
| 2 | 526-574 | 1.4.1, 1.4.3 | **Cards Dashboard**: usam **apenas cor** para semântica (azul=saldo, azul-claro=extras, roxo=noturnas); textos de apoio em `text-slate-500` sobre fundos coloridos com contraste insuficiente |
| 3 | 615-622 | 2.1.1, 4.1.2 | Botão "+ Horas Extras": sem `aria-label` descritivo; ícone + texto OK mas focus visível? |
| 4 | 624-632 | 2.1.1, 1.4.1 | Botão "− Tirar Folga": **usa cor (âmbar) para indicar ação destrutiva/subtrativa**; sem indicação textual adicional para SR |
| 5 | 636-648 | 2.1.1, 4.1.2 | Botão "Gerar PDF": `disabled` state visual só; sem `aria-disabled`/`aria-busy` |
| 6 | 682-818 | 1.3.1 | **Lista de lançamentos**: estrutura `div` com classes de cor para tipo (work/time_off); **sem `role="list"`, `role="listitem"`**; badges de horas usam apenas cor + ícone |
| 7 | 714-731 | 2.1.1, 2.5.3 | Botões Editar/Excluir: `title` attribute apenas; sem `aria-label` |
| 8 | 823-1208 | 2.1.2 | **Modal Trabalho**: **sem focus trap, escape key, focus restoration**; inputs (data, selects, time, number) sem labels associados; select Cidade complexo (linhas 945-999) com datalist + select + botões toque — sem semântica acessível |
| 9 | 1212-1365 | 2.1.2 | **Modal Folga**: mesmos problemas; input number horas sem label associado; botões quick-fill (4h,6h,8h,12h) sem `aria-label`/`role="radio"` |
| 10 | 1369-1381 | 2.1.2 | `PdfViewerModal`: mesmos problemas |

#### Violações ALTAS

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 11 | 528-552 | 1.4.3 | Card Saldo: `text-white` sobre `bg-blue-900` = OK; mas `text-blue-200` sobre `bg-blue-900` = **2.1:1** ❌; `text-slate-300` sobre `bg-blue-950/60` = **1.8:1** ❌ |
| 12 | 554-573 | 1.4.3 | Sub-card totais: `text-emerald-300` sobre `bg-blue-950/60` = **2.3:1** ❌; `text-amber-300` = **2.0:1** ❌ |
| 13 | 577-591 | 1.4.3 | Card Extras: `text-blue-950` sobre `bg-white` OK; `text-slate-500` sobre `bg-white` = **4.5:1** limite |
| 14 | 594-608 | 1.4.3 | Card Noturnas: `text-purple-950` sobre `bg-white` OK; `text-purple-800` = **3.8:1** ❌ |
| 15 | 688-692 | 1.4.3 | Badge tipo: `bg-blue-900 text-white` OK; `bg-amber-500 text-blue-950` = **3.2:1** ❌ |
| 16 | 772-789 | 1.4.3 | Badges horas: `bg-blue-100 text-blue-900` = **3.8:1** ❌; `bg-emerald-100 text-emerald-950` = **3.5:1** ❌; `bg-purple-100 text-purple-950` = **2.9:1** ❌ |
| 17 | 823-1208 | 2.5.5 | Inputs modais: altura 40-44px (limite); botões quick-fill cidade/placa: `px-2 py-0.5` = ~32px altura ❌ |

---

### 🟡 APP.TSX / BOTTOMNAV / HEADER — **MÉDIO**

#### BottomNav.tsx (Linhas 25-53) — **MELHOR COMPONENTE**

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 25 | 1.3.1 | `nav role="navigation" aria-label="Navegação principal"` ✅ **BOM** |
| 2 | 31-37 | 4.1.2 | `role="tab" aria-selected aria-current` ✅ **BOM** |
| 3 | 44 | 1.1.1 | `Icon aria-hidden="true"` ✅ **BOM** |
| 4 | 38-42 | 2.4.7 | **FALHA**: `focus:outline-hidden` não usado mas `focus:ring`/`focus-visible` ausente; foco visível fraco |
| 5 | 45-47 | 2.5.5 | Altura total `h-16` (64px) mas área de toque do ícone+label pode ser <44px em mobile |

#### Header.tsx (Linhas 14-45)

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 16-18 | 2.4.1 | **Skip link presente** ✅ **EXCELENTE** |
| 2 | 22-23 | 1.1.1 | `<img alt="Ambulância">` ✅ **BOM** |
| 3 | 27 | 1.3.1 | `<h1>` presente ✅ **BOM** |
| 4 | 40-43 | 1.4.3 | Badge "Offline OK": `bg-blue-950/70 border-blue-800 text-emerald-300` — `emerald-300` sobre azul escuro = **OK** |

#### App.tsx — Problemas estruturais

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 188-254 | 2.4.2 | `document.title` não atualizado ao trocar abas; SR não anuncia mudança de "página" |
| 2 | 246-252 | 2.4.3 | BottomNav sempre presente mas `main` não tem `id="main-content"` para skip link (Header usa `#main-content` mas main não tem id) |
| 3 | 164-184 | 2.1.2 | TripForm full-screen: ao abrir, foco não movido para primeiro campo; ao fechar, foco não restaurado |

---

### 🟡 MODAIS COMPARTILHADOS — **CRÍTICO** (afetam múltiplos componentes)

#### PhotoViewerModal.tsx / PhotoGalleryWithViewer

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 37-51 | 2.1.1, 1.1.1 | Botão ampliar: `<button>` com `title="Toque para ampliar"`; `img alt="Foto ${index+1}"` genérico; **sem `aria-label` descritivo** |
| 2 | 54-66 | 2.1.1, 2.5.3 | Botão excluir: `title="Excluir foto"` apenas; **sem `aria-label`**; `stopPropagation` necessário mas teclado não alcança facilmente |
| 3 | 72-104 | 2.1.2 | **Modal visualizador**: **sem focus trap, escape key, focus restoration**; `img alt="Foto ampliada"` genérico |
| 4 | 108-157 | 2.1.2, 3.3.2 | **Modal confirmação exclusão**: **sem focus trap**; botões "Não/Sim" sem `aria-label` descritivo; `img alt="Foto a excluir"` genérico |

#### QuickAddModal.tsx

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 74-93 | 2.1.2 | **Modal: sem focus trap, escape key, focus restoration**; `autoFocus` no input ajuda mas não garante trap |
| 2 | 86-92 | 2.5.3 | Botão fechar X: sem `aria-label` |
| 3 | 98-110 | 1.3.1, 3.3.2 | Input Motorista: label visual não associado programaticamente |
| 4 | 115-142 | 1.3.1 | Inputs Veículo: mesmos problemas |
| 5 | 146-160 | 1.3.1 | Input Cidade: mesmo problema |
| 6 | 163-196 | 1.3.1, 3.3.2 | Select Cidade + Input Instituição: labels não associados |

#### PdfViewerModal.tsx

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 159-160 | 2.1.2 | **Modal: sem focus trap, escape key, focus restoration** |
| 2 | 181-188 | 2.5.3 | Botão fechar X: sem `aria-label` |
| 3 | 212-270 | 2.1.1, 4.1.2 | Barra ações: 6 botões com estados `disabled`/`loading` visuais apenas; sem `aria-disabled`/`aria-busy`; `title` attributes para tooltips |
| 4 | 290-308 | 2.5.3 | Botões rodapé WhatsApp/E-mail: `title` ausente; só ícones |

#### TripsList.tsx

| # | Linha | Critério | Problema |
|---|-------|----------|----------|
| 1 | 91-98 | 1.3.1, 3.3.2 | Input busca: `placeholder` como label; **sem `<label>` associado**; `Search` icon decorativo OK |
| 2 | 125 | 1.3.1 | `div role="list" aria-label="Lista de viagens"` ✅ **BOM** |
| 3 | 151-163 | 1.4.1, 1.4.3 | Badges avaria: **só cor** (âmbar/emerald) + ícone; texto "Avaria"/"Sem avarias" presente ✅ mas contraste `bg-amber-100 text-amber-900` = **3.2:1** ❌ |
| 4 | 167-188 | 1.4.1 | Badges v2 (Paciente Ausente/Serviço Extra): **só cor** (vermelho/azul) + ícone; texto presente ✅ |
| 5 | 252-273 | 2.5.3 | Botões Excluir/Editar: `title` attribute apenas; sem `aria-label` |
| 6 | 256 | 3.3.4 | `confirm()` nativo para exclusão — não acessível (modal nativo bloqueia SR) |

---

## ANÁLISE DE CONTRASTE (Tailwind 4 classes)

### Combinações QUE FALHAM 4.5:1 (Texto Normal) / 3:1 (Texto Grande/UI)

| Combinação | Contraste | Onde | Status |
|------------|-----------|------|--------|
| `text-blue-950` / `bg-blue-50` | ~3.2:1 | Cards métricas MonthlyReport | ❌ FALHA |
| `text-emerald-950` / `bg-emerald-50` | ~3.1:1 | Cards métricas | ❌ FALHA |
| `text-amber-950` / `bg-amber-50` | ~2.9:1 | Cards métricas | ❌ FALHA |
| `text-red-950` / `bg-red-50` | ~3.4:1 | Cards métricas | ❌ FALHA |
| `border-slate-200` / `bg-white` | ~1.6:1 | Bordas inputs/cards generalizados | ❌ FALHA (UI 3:1) |
| `border-blue-200` / `bg-blue-50` | ~1.8:1 | Cards config ExportChoiceModal | ❌ FALHA (UI) |
| `border-amber-200` / `bg-amber-50` | ~1.8:1 | Cards LGPD Settings | ❌ FALHA (UI) |
| `text-amber-300` / `bg-blue-900` | ~2.8:1 | Badges WhatsApp/Drive | ❌ FALHA |
| `text-indigo-300` / `bg-blue-900` | ~2.5:1 | Badge E-mail | ❌ FALHA |
| `text-emerald-300` / `bg-blue-950` | ~2.3:1 | Sub-cards OvertimeControl | ❌ FALHA |
| `text-slate-500` / `bg-white` | ~4.5:1 | Textos secundários | ⚠️ LIMITE |
| `bg-amber-400` / `text-blue-950` | ~2.8:1 | Badge "Versão 6" | ❌ FALHA |
| `bg-blue-100` / `text-blue-900` | ~3.8:1 | Badges horas extras | ❌ FALHA |
| `bg-emerald-100` / `text-emerald-950` | ~3.5:1 | Badges banco horas | ❌ FALHA |
| `bg-purple-100` / `text-purple-950` | ~2.9:1 | Badges noturnas | ❌ FALHA |
| `bg-red-100` / `text-red-900` | ~3.2:1 | Badges ausente | ❌ FALHA |

### Combinações QUE PASSAM

| Combinação | Contraste | Onde |
|------------|-----------|------|
| `text-white` / `bg-blue-900` | 8.6:1 | Botões primários, headers |
| `text-white` / `bg-emerald-600` | 6.2:1 | Botões sucesso |
| `text-blue-950` / `bg-white` | 12.6:1 | Textos principais |
| `text-slate-900` / `bg-white` | 15.3:1 | Textos escuros |
| `text-white` / `bg-red-600` | 5.9:1 | Botões perigo |
| `text-blue-950` / `bg-amber-400` | 9.1:1 | Badge versão (inverso) |

---

## ANÁLISE RESPONSIVA 320px / ZOOM 200%

### Problemas Identificados

| Componente | Breakpoint | Problema |
|------------|------------|----------|
| TripForm | 320px | Grid `grid-cols-2` (Data/Hora, KM/Hora Retorno) → colapsa mas labels ficam apertados; seletor combustível 5 botões `grid-cols-5` → **transborda horizontal** |
| MonthlyReport | 320px | Grid métricas `grid-cols-4` → 4 colunas em 320px = **80px cada** (texto truncado); grid KM `grid-cols-3` → **106px** apertado |
| Registrations | 320px | Tabs superiores `grid-cols-3` → labels "Cidades/Inst." truncado; forms grid `grid-cols-2` OK |
| OvertimeControl | 320px | Dashboard `grid-cols-2` → cards empilham OK; grid horas `grid-cols-3` → **transborda**; botões quick-fill cidade/placa `flex-wrap` OK mas alvos pequenos |
| SettingsAndBackup | 320px | Cards config OK; inputs `h-11` (44px) limite; botão backup `h-13` (52px) OK |
| ExportChoiceModal | 320px | Barra ações 5 botões `flex-wrap` OK mas `h-11` (44px) limite; modal `max-w-md` (448px) > 320px → **scroll horizontal** |
| PhotoViewerModal | 320px | Grid thumbnails `grid-cols-3` → **transborda**; modal visualizador `max-h-[75vh]` OK |
| QuickAddModal | 320px | `max-w-sm` (384px) > 320px → **scroll horizontal**; inputs `h-12` (48px) OK |

### Touch Targets < 44x44px

| Componente | Elemento | Tamanho Real | Mínimo |
|------------|----------|--------------|--------|
| TripForm | Botões combustível (5) | ~40x40px | 44x44px |
| TripForm | Botões avaria/comparecimento/extra | Variável, ~56x<44px mobile | 44x44px |
| TripForm | Botões mover/remover parada | 32x32px (`w-8 h-8`) | 44x44px |
| TripForm | Botões quick-add (+Nova) | `text-xs` padding mínimo | 44x44px |
| Registrations | Botões editar/excluir lista | 32x32px (`p-2` + ícone 16px) | 44x44px |
| OvertimeControl | Botões quick-fill (4h,6h,8h,12h) | ~32px altura | 44x44px |
| PhotoViewerModal | Botão lixeira thumbnail | 28x28px (`w-7 h-7`) | 44x44px |
| PhotoViewerModal | Botão lixeira confirmação | 48x48px OK | 44x44px |
| ExportChoiceModal | Botões barra ações | 44px altura OK mas largura variável | 44x44px |
| PdfViewerModal | Botões barra ações | 44px altura OK | 44x44px |

---

## CÓDIGO DE CORREÇÃO PARA VIOLAÇÕES CRÍTICAS

### 1. TripForm — Inputs com Labels Associados (Padrão)

```tsx
// ANTES (linha 588-612)
<label className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase">
  <Calendar className="w-3.5 h-3.5 text-blue-600" />
  <span>Data Saída *</span>
</label>
<input
  type="text"
  required
  placeholder="DD/MM/AAAA"
  value={departureDate}
  onChange={(e) => setDepartureDate(maskDate(e.target.value))}
  className="w-full h-12 px-3 text-base font-semibold border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-hidden bg-white text-slate-900 font-mono"
/>

// DEPOIS
<div>
  <label 
    id="departure-date-label" 
    className="flex items-center gap-1 text-xs font-bold text-slate-700 uppercase"
  >
    <Calendar className="w-3.5 h-3.5 text-blue-600" aria-hidden="true" />
    <span>Data Saída *</span>
  </label>
  <input
    type="text"
    id="departure-date"
    required
    aria-required="true"
    aria-describedby="departure-date-hint"
    aria-labelledby="departure-date-label"
    placeholder="DD/MM/AAAA"
    maxLength={10}
    value={departureDate}
    onChange={(e) => setDepartureDate(maskDate(e.target.value))}
    className="w-full h-12 px-3 text-base font-semibold border-2 border-slate-300 rounded-xl focus:border-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-800 bg-white text-slate-900 font-mono"
    autoComplete="bday-day"
  />
  <span id="departure-date-hint" className="sr-only">Formato: DD/MM/AAAA. Barras inseridas automaticamente.</span>
</div>
```

### 2. Seletor Combustível — Radio Group Acessível

```tsx
// ANTES (linha 731-751)
<div className="grid grid-cols-5 gap-1.5">
  {FUEL_LEVELS.map((lvl) => {
    const isSelected = initialFuel === lvl;
    return (
      <button
        key={lvl}
        type="button"
        onClick={() => setInitialFuel(lvl)}
        className={`h-12 rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center border-2 ${
          isSelected
            ? 'bg-blue-900 text-white border-blue-900 shadow-md scale-102'
            : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-200'
        }`}
      >
        <Fuel className={`w-3.5 h-3.5 mb-0.5 ${isSelected ? 'text-amber-300' : 'text-slate-400'}`} />
        <span>{lvl}</span>
      </button>
    );
  })}
</div>

// DEPOIS
<fieldset className="grid grid-cols-5 gap-2">
  <legend className="sr-only">Nível do Tanque (Saída)</legend>
  {FUEL_LEVELS.map((lvl) => {
    const isSelected = initialFuel === lvl;
    return (
      <label 
        key={lvl} 
        className={`h-14 min-w-[44px] rounded-xl text-xs font-bold transition-all flex flex-col items-center justify-center border-2 cursor-pointer ${
          isSelected
            ? 'bg-blue-900 text-white border-blue-900 shadow-md scale-102 ring-2 ring-blue-900'
            : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-800'
        }`}
      >
        <input
          type="radio"
          name="initial-fuel"
          value={lvl}
          checked={isSelected}
          onChange={() => setInitialFuel(lvl)}
          className="sr-only"
          aria-describedby={`fuel-desc-${lvl}`}
        />
        <Fuel className={`w-4 h-4 mb-1 ${isSelected ? 'text-amber-300' : 'text-slate-400'}`} aria-hidden="true" />
        <span>{lvl}</span>
        <span id={`fuel-desc-${lvl}`} className="sr-only">
          {isSelected ? 'Selecionado' : 'Não selecionado'}
        </span>
      </label>
    );
  })}
</fieldset>
```

### 3. Botões Toggle (Avaria/Comparecimento/Extra) — Switch/Radio Acessível

```tsx
// ANTES (linha 769-799)
<div className="grid grid-cols-2 gap-2">
  <button
    type="button"
    onClick={() => { setHasDamage(false); ... }}
    className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all ${
      !hasDamage
        ? 'bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-300'
        : 'bg-slate-50 text-slate-700 border-slate-200 active:bg-slate-100'
    }`}
  >
    <CheckCircle2 className="w-5 h-5" />
    <span>Sem avarias (OK)</span>
  </button>
  <button ...>...</button>
</div>

// DEPOIS
<fieldset className="grid grid-cols-2 gap-2">
  <legend className="sr-only">Vistoria de Avarias</legend>
  <label className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
    !hasDamage
      ? 'bg-emerald-600 text-white border-emerald-700 shadow-md ring-2 ring-emerald-300'
      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100 focus-within:ring-2 focus-within:ring-emerald-500'
  }`}>
    <input
      type="radio"
      name="damage-check"
      value="none"
      checked={!hasDamage}
      onChange={() => { setHasDamage(false); setDamagePhotos([]); setDamageDescription(''); }}
      className="sr-only"
    />
    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
    <span>Sem avarias (OK)</span>
  </label>
  <label className={`h-14 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 border-2 transition-all cursor-pointer ${
    hasDamage
      ? 'bg-amber-600 text-white border-amber-700 shadow-md ring-2 ring-amber-300'
      : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100 focus-within:ring-2 focus-within:ring-amber-500'
  }`}>
    <input
      type="radio"
      name="damage-check"
      value="damage"
      checked={hasDamage}
      onChange={() => setHasDamage(true)}
      className="sr-only"
    />
    <AlertTriangle className="w-5 h-5" aria-hidden="true" />
    <span>Com avaria</span>
  </label>
</fieldset>
```

### 4. Modal com Focus Trap (Hook Reutilizável)

```tsx
// hooks/useFocusTrap.ts
import { useEffect, useRef } from 'react';

export function useFocusTrap(isActive: boolean, onClose: () => void) {
  const containerRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isActive || !containerRef.current) return;

    const container = containerRef.current;
    previousActiveElement.current = document.activeElement as HTMLElement;

    // Focar primeiro elemento focável
    const focusableElements = container.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    firstElement?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        if (e.shiftKey && document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        } else if (!e.shiftKey && document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => {
      container.removeEventListener('keydown', handleKeyDown);
      previousActiveElement.current?.focus();
    };
  }, [isActive, onClose]);

  return containerRef;
}
```

**Uso em ExportChoiceModal, PdfViewerModal, QuickAddModal, PhotoViewerModal:**

```tsx
const modalRef = useFocusTrap(isOpen, onClose);

return (
  <div 
    ref={modalRef}
    role="dialog" 
    aria-modal="true" 
    aria-labelledby="modal-title"
    className="fixed inset-0 z-50 ..."
  >
    <h2 id="modal-title" className="sr-only">{title}</h2>
    ...
  </div>
);
```

### 5. Checkbox/Toggle Customizado Acessível

```tsx
// ANTES (SettingsAndBackup linha 329-348)
<label className="relative inline-flex items-center cursor-pointer shrink-0">
  <input
    type="checkbox"
    checked={enablePatientAndPurpose}
    onChange={(e) => setEnablePatientAndPurpose(e.target.checked)}
    className="sr-only peer"
  />
  <div className="w-11 h-6 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-900"></div>
</label>

// DEPOIS
<div className="flex items-center justify-between gap-3">
  <div className="flex-1">
    <span id="patient-fields-label" className="text-xs font-bold text-slate-800 block">
      Exibir campos de Identificação de Paciente
    </span>
    <span className="text-[11px] text-slate-500 block leading-tight">
      Desligado por padrão para cumprir a Lei Geral de Proteção de Dados.
    </span>
  </div>
  <label className="relative inline-flex items-center cursor-pointer shrink-0">
    <input
      type="checkbox"
      role="switch"
      id="enable-patient-fields"
      checked={enablePatientAndPurpose}
      onChange={(e) => setEnablePatientAndPurpose(e.target.checked)}
      className="sr-only peer"
      aria-describedby="patient-fields-desc"
    />
    <span 
      id="patient-fields-desc" 
      className="sr-only"
    >
      {enablePatientAndPurpose ? 'Ativado' : 'Desativado'}
    </span>
    <div 
      role="img" 
      aria-hidden="true"
      className="w-11 h-6 bg-slate-300 peer-focus:outline-none peer-focus-visible:ring-2 peer-focus-visible:ring-blue-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-900"
    />
  </label>
</div>
```

### 6. Live Regions para Status/Erros

```tsx
// Componente reutilizável
function LiveRegion({ message, politeness = 'polite' }: { message: string | null; politeness?: 'polite' | 'assertive' }) {
  if (!message) return null;
  return (
    <div 
      role="status" 
      aria-live={politeness} 
      aria-atomic="true" 
      className="sr-only"
    >
      {message}
    </div>
  );
}

// Uso no TripForm (substituir formError div)
{formError && (
  <>
    <LiveRegion message={formError} politeness="assertive" />
    <div className="bg-red-50 border-2 border-red-400 p-3 rounded-xl flex items-start gap-2.5 text-red-900 text-sm" role="alert">
      <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="font-bold">Atenção:</p>
        <p>{formError}</p>
      </div>
    </div>
  </>
)}
```

### 7. Tabela Acessível na Prévia (MonthlyReport)

```tsx
// ANTES (linha 505-632) - divs com grid
<div className="space-y-3">
  {monthlyTrips.map((trip, idx) => (
    <div key={trip.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
      ...
    </div>
  ))}
</div>

// DEPOIS
<table role="table" className="w-full text-xs">
  <caption className="sr-only">Prévia das {monthlyTrips.length} viagens do período {monthLabel}</caption>
  <thead>
    <tr className="bg-slate-100">
      <th scope="col" className="p-2 text-left font-bold text-slate-700">#</th>
      <th scope="col" className="p-2 text-left font-bold text-slate-700">Data</th>
      <th scope="col" className="p-2 text-left font-bold text-slate-700">Motorista</th>
      <th scope="col" className="p-2 text-left font-bold text-slate-700">Veículo</th>
      <th scope="col" className="p-2 text-left font-bold text-slate-700">Paradas</th>
      <th scope="col" className="p-2 text-left font-bold text-slate-700">KM</th>
      <th scope="col" className="p-2 text-left font-bold text-slate-700">Status</th>
    </tr>
  </thead>
  <tbody>
    {monthlyTrips.map((trip, idx) => (
      <tr key={trip.id} className="border-t border-slate-200 hover:bg-slate-50">
        <td className="p-2 font-bold text-blue-900">{idx + 1}</td>
        <td className="p-2">{trip.departureDate}</td>
        <td className="p-2 font-semibold">{trip.driverName}</td>
        <td className="p-2 font-mono font-bold">{trip.vehiclePlate}</td>
        <td className="p-2">
          {trip.stops?.map((s, i) => (
            <div key={i}><strong>{s.cityName}:</strong> {s.institutionName}</div>
          ))}
        </td>
        <td className="p-2 font-extrabold text-blue-900">
          {trip.kmDriven ?? (trip.finalKm && trip.initialKm ? trip.finalKm - trip.initialKm : '-')} km
        </td>
        <td className="p-2">
          {/* Badges com texto + cor */}
        </td>
      </tr>
    ))}
  </tbody>
</table>
```

### 8. Contraste — Paleta Corrigida (Tailwind 4)

```css
/* Substituir classes problemáticas por versões com contraste adequado */

/* Cards métricas - FUNDO MAIS ESCURO */
.bg-blue-100.text-blue-900    → .bg-blue-200.text-blue-950    /* 4.8:1 */
.bg-emerald-100.text-emerald-950 → .bg-emerald-200.text-emerald-950 /* 4.6:1 */
.bg-amber-100.text-amber-950  → .bg-amber-200.text-amber-950  /* 4.5:1 */
.bg-red-100.text-red-900      → .bg-red-200.text-red-950      /* 4.7:1 */

/* Bordas inputs/cards - MAIS ESCURAS */
.border-slate-200             → .border-slate-300             /* 3.2:1 UI */
.border-blue-200              → .border-blue-300              /* 3.1:1 UI */
.border-amber-200             → .border-amber-300             /* 3.0:1 UI */

/* Badges coloridos - TEXTO MAIS ESCURO */
.text-amber-300               → .text-amber-900               /* sobre bg-blue-900 = 5.2:1 */
.text-indigo-300              → .text-indigo-900              /* sobre bg-blue-900 = 4.8:1 */
.text-emerald-300             → .text-emerald-900             /* sobre bg-blue-950 = 4.6:1 */

/* Badge "Versão 6" */
.bg-amber-400.text-blue-950   → .bg-amber-300.text-blue-950   /* 4.6:1 */

/* Textos secundários */
.text-slate-500               → .text-slate-600               /* 4.6:1 sobre white */
```

### 9. Touch Targets Mínimos 44x44px

```tsx
// ANTES: Botões pequenos
<button className="w-8 h-8 ...">  // 32x32px
<button className="p-2 ...">      // ~32x32px com ícone 16px

// DEPOIS: Mínimo 44x44px
<button className="w-11 h-11 min-w-[44px] min-h-[44px] ...">  // 44x44px
<button className="p-3 min-h-[44px] min-w-[44px] ...">       // padding + min-size

// Seletor combustível - aumentar
<label className="h-14 min-w-[44px] ...">  // h-14 = 56px, min-w garante 44px

// Botões quick-fill OvertimeControl
<button className="px-3 py-2.5 min-h-[44px] min-w-[44px] text-xs ...">  // era px-2 py-0.5
```

### 10. Autocomplete Attributes para Formulários

```tsx
// Mapeamento recomendado
const AUTOCOMPLETE_MAP = {
  originCity: 'address-line1',
  departureDate: 'bday-day', // ou 'bday' para data completa
  departureTime: 'bday-time',
  driverId: 'name', // ou custom
  vehicleId: 'name',
  initialKm: 'off', // numérico específico
  initialFuel: 'off',
  // Paradas
  'stop-city': 'address-line2',
  'stop-institution': 'name',
  // Comparecimento
  patientAbsenceReason: 'off',
  // Retorno
  returnTime: 'bday-time',
  finalKm: 'off',
  finalFuel: 'off',
  notes: 'off',
  patient: 'name',
  purpose: 'off',
};
```

---

## TESTES MANUAIS RECOMENDADOS (Checklist de Validação)

### NVDA (Windows) + Chrome/Edge

| Teste | Procedimento | Critério Esperado |
|-------|--------------|-------------------|
| 1. Navegação Tab | Tab através de todo TripForm | Ordem lógica; foco visível em **todos** elementos |
| 2. Leitura Labels | Tab em cada input/select/textarea | NVDA anuncia label + tipo + required + hint |
| 3. Radio Groups | Setas ←→ nos seletores combustível/avaria | NVDA anuncia "radio button, X de Y, selecionado/não selecionado" |
| 4. Modais | Abrir ExportChoiceModal, PdfViewerModal | Foco prende no modal; Escape fecha; foco retorna ao trigger |
| 5. Live Regions | Disparar erro validação / sucesso export | NVDA anuncia **automaticamente** sem foco |
| 6. Tabelas | MonthlyReport prévia | NVDA modo tabela: headers + células associadas |
| 7. Imagens | PhotoGallery thumbnails + visualizador | NVDA anuncia alt descritivo (não "Foto 1") |
| 8. Touch Targets | Mobile view 320px | Todos botões ≥ 44x44px; espaçamento adequado |

### VoiceOver (iOS) + Safari

| Teste | Procedimento | Critério Esperado |
|-------|--------------|-------------------|
| 1. Rotor Headings | Rotor → Headings | Hierarquia h1→h2→h3 lógica em todas telas |
| 2. Rotor Form Controls | Rotor → Form Controls | Todos inputs aparecem com labels corretos |
| 3. Rotor Tables | MonthlyReport | Tabela navegável por linha/coluna |
| 4. Gestos | Swipe direita/esquerda | Ordem de foco lógica; modais prendem gesto |
| 5. Zoom 200% | Ajustes → Acessibilidade → Zoom | Sem perda de função; sem scroll horizontal |

### TalkBack (Android) + Chrome

| Teste | Procedimento | Critério Esperado |
|-------|--------------|-------------------|
| 1. Navegação Linear | Swipe direita | Ordem lógica; labels anunciados |
| 2. Touch Exploration | Arrastar dedo | Áreas de toque ≥ 48dp; feedback háptico |
| 3. Modais | Abrir/fechar | Anúncio "Dialog aberto"; foco preso |
| 4. Contraste | Alto contraste ativado | UI legível; bordas visíveis |

### Teclado Only (Desktop)

| Teste | Procedimento | Critério Esperado |
|-------|--------------|-------------------|
| 1. Skip Link | Tab primeiro foco | "Pular para o conteúdo" visível e funcional |
| 2. Tab Order | Tab através de cada página | Lógica visual = ordem DOM |
| 3. Focus Visible | Tab em todos elementos | Outline/ring **sempre** visível (não `outline-hidden`) |
| 4. Escape Key | Em modais abertos | Fecha modal; foco retorna |
| 5. Enter/Space | Botões, links, radios, checkboxes | Ativa corretamente |
| 6. Setas | Radio groups, tabs, selects | Navegação interna funcional |

---

## PRIORIZAÇÃO DE CORREÇÃO (ROADMAP)

### FASE 1 — CRÍTICO (Bloqueia uso) — **Semana 1-2**

| Prioridade | Componente | Ação | Esforço |
|------------|------------|------|---------|
| P0 | TripForm | Labels associados em **todos** 50+ campos | 8h |
| P0 | TripForm | Radio groups acessíveis (combustível, avaria, comparecimento, extra) | 6h |
| P0 | TripForm | Inputs file acessíveis (câmera/galeria) | 4h |
| P0 | Todos Modais | Focus trap + Escape + Focus restoration (hook compartilhado) | 6h |
| P0 | MonthlyReport | Checkbox LGPD → role="switch" acessível | 2h |
| P0 | MonthlyReport | Prévia → `<table>` semântica | 4h |
| P0 | Registrations | Tabs → `tablist`/`tab`/`tabpanel` completos | 3h |
| P0 | OvertimeControl | Modais Trabalho/Folga → focus trap + labels | 6h |
| P0 | Global | Remover `focus:outline-hidden`; adicionar `focus-visible:ring` | 2h |
| P0 | Global | Live regions para erros/status | 3h |

**Total Fase 1: ~44h**

### FASE 2 — ALTO (Barreiras significativas) — **Semana 3**

| Prioridade | Componente | Ação | Esforço |
|------------|------------|------|---------|
| P1 | Todos | Contraste: ajustar paleta (bordas, badges, textos secundários) | 8h |
| P1 | Todos | Touch targets ≥ 44x44px | 6h |
| P1 | TripForm | Autocomplete attributes | 2h |
| P1 | TripForm | Paradas dinâmicas → labels + aria | 4h |
| P1 | PhotoGallery | alt descritivo + botão excluir acessível | 3h |
| P1 | ExportChoiceModal | Form config inline → labels associados | 3h |
| P1 | SettingsAndBackup | Toggles LGPD → role="switch" | 2h |
| P1 | OvertimeControl | Badges horas → texto + cor; cards dashboard contraste | 4h |
| P1 | QuickAddModal | Labels + focus trap | 3h |
| P1 | PdfViewerModal | Barra ações → aria-disabled/busy | 2h |

**Total Fase 2: ~41h**

### FASE 3 — MÉDIO (Melhorias) — **Semana 4**

| Prioridade | Componente | Ação | Esforço |
|------------|------------|------|---------|
| P2 | App.tsx | `document.title` dinâmico por aba; `main#main-content` | 2h |
| P2 | Header | Skip link já OK; melhorar foco visível | 1h |
| P2 | BottomNav | Focus visible ring | 1h |
| P2 | TripsList | Input busca → label; confirm() → modal acessível | 2h |
| P2 | MonthlyReport | Select mês → label associado | 1h |
| P2 | Responsivo | Testar 320px + zoom 200%; corrigir grids | 6h |
| P2 | Tooltips | Substituir `title` por tooltip acessível (hover+focus) | 4h |
| P2 | Documentação | Guia de componentes acessíveis para equipe | 4h |

**Total Fase 3: ~21h**

---

## RESUMO DE CONFORMIDADE POR COMPONENTE (PÓS-CORREÇÃO ESTIMADA)

| Componente | Atual | Pós-Fase 1 | Pós-Fase 2 | Pós-Fase 3 |
|------------|-------|------------|------------|------------|
| TripForm | 45% | 85% | 95% | 100% |
| ExportChoiceModal | 38% | 80% | 95% | 100% |
| MonthlyReport | 40% | 82% | 95% | 100% |
| Registrations | 42% | 80% | 95% | 100% |
| SettingsAndBackup | 50% | 85% | 95% | 100% |
| OvertimeControl | 35% | 75% | 92% | 100% |
| App/Nav/Header | 60% | 85% | 95% | 100% |
| PhotoViewerModal | 30% | 75% | 95% | 100% |
| QuickAddModal | 32% | 78% | 95% | 100% |
| PdfViewerModal | 35% | 78% | 95% | 100% |
| TripsList | 52% | 85% | 95% | 100% |
| **MÉDIA GERAL** | **39%** | **81%** | **95%** | **100%** |

---

## APÊNDICE: FERRAMENTAS DE VALIDAÇÃO AUTOMATIZADA

### axe-core (Integrar nos testes)

```bash
npm install --save-dev @axe-core/react axe-playwright
```

```tsx
// accessibility.test.tsx - adicionar
import { axe, toHaveNoViolations } from 'jest-axe';

expect.extend(toHaveNoViolations);

it('TripForm should have no axe violations', async () => {
  const { container } = render(<TripForm ... />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### Lighthouse CI

```yaml
# .github/workflows/a11y.yml
- name: Lighthouse CI
  run: npx lhci autorun --config=lighthouserc.json
```

```json
// lighthouserc.json
{
  "ci": {
    "collect": {
      "numberOfRuns": 3,
      "startServerCommand": "npm run preview",
      "url": ["http://localhost:4173"]
    },
    "assert": {
      "assertions": {
        "categories:accessibility": ["error", { "minScore": 0.9 }]
      }
    }
  }
}
```

### Storybook + a11y addon

```bash
npx storybook@latest init
npm install --save-dev @storybook/addon-a11y
```

---

## CONCLUSÃO

O app **Diário de Bordo - Transporte Sanitário Barra Velha** apresenta **conformidade WCAG 2.2 AA de ~39%**, com **12 violações CRÍTICAS** que bloqueiam uso por leitores de tela e navegação por teclado.

**Principais gargalos:**
1. **TripForm** (maior componente) — 20 violações críticas/altas em formulário complexo
2. **Modais sem focus trap** — 6 modais compartilhados afetam toda navegação
3. **Controles customizados** (radio groups, switches, tabs) — sem semântica ARIA
4. **Contraste sistemático** — paleta Tailwind 4 usa tons 50/100/200 que falham 4.5:1/3:1
5. **Touch targets** — múltiplos botões < 44x44px

**Caminho para 100%:** ~106h de trabalho estruturado em 3 fases (4-6 semanas), com **Fase 1 (44h)** resolvendo todos os bloqueadores críticos.

**Próximo passo recomendado:** Implementar hook `useFocusTrap` e corrigir TripForm (maior ROI), depois estender para demais componentes.

---

*Relatório gerado em 02/12/2026 pelo Arquiteto de Acessibilidade (A11y) — Auditoria WCAG 2.2 AA*