# Análise de Cobertura de Testes - Diário de Bordo Transporte Sanitário Barra Velha

**Data:** 02/12/2026  
**Auditor:** Especialista QA/Testes  
**Versão do App:** 6.x  
**Branch:** Análise completa do projeto em `D:\projetos\diário-de-bordo---saúde-barra-velha v6`

---

## 📊 Resumo Executivo

| Métrica | Valor Atual | Target | Status |
|---------|-------------|--------|--------|
| **Total de Testes** | 89 (64 pass, 25 fail) | 100% pass | 🔴 Crítico |
| **Cobertura Statements** | ~35% estimado | 80%+ | 🔴 Crítico |
| **Cobertura Branches** | ~25% estimado | 80%+ | 🔴 Crítico |
| **Cobertura Functions** | ~30% estimado | 80%+ | 🔴 Crítico |
| **Cobertura Lines** | ~35% estimado | 80%+ | 🔴 Crítico |
| **Thresholds vitest.config.ts** | 30% (todos) | 80%+ | 🔴 Muito baixo |
| **Testes E2E (Playwright)** | 0 | 10 user journeys | 🔴 Ausente |
| **Testes Integração** | 0 | Críticos paths | 🔴 Ausente |

---

## 🎯 Matriz de Cobertura por Arquivo/Função

### ✅ **Arquivos COM Testes (6/23 arquivos TypeScript/TSX)**

| Arquivo | Testes | Passam | Falham | Cobertura Estimada | Gaps Críticos |
|---------|--------|--------|--------|-------------------|---------------|
| `src/utils/formatters.ts` | 12 | 12 | 0 | **95%** | — |
| `src/utils/fileHandler.ts` | 22 | 21 | 1 | **70%** | Edge cases shareFileOnly, offline, quota |
| `src/services/exportService.ts` | 24 | 21 | 3 | **55%** | **generatePdfBlob usa text fallback**, não testa jsPDF real |
| `src/services/db.ts` | 10 | 1 | 9 | **15%** | Migrações, backup/restore, quota, schema version |
| `src/utils/imageUtils.ts` | 2 | 1 | 1 | **25%** | compressImageFile (timeout), quota, validação |
| `src/components/accessibility.test.tsx` | 19 | 8 | 11 | **N/A (a11y)** | Mocks IndexedDB/pdfjs ausentes |

### ❌ **Arquivos SEM TESTES (17/23) - GAP CRÍTICO**

| Componente/Serviço | Complexidade | Prioridade | Motivo |
|---|---|---|---|
| `TripForm.tsx` | 🔴 Muito Alta (1500+ linhas) | **P0** | Formulário principal, 6 seções, validações, câmera, fotos, LGPD |
| `MonthlyReport.tsx` | 🔴 Muito Alta (675 linhas) | **P0** | Geração relatórios, exportação PDF/Excel/Texto, share, LGPD toggle |
| `ExportChoiceModal.tsx` | 🔴 Alta (420 linhas) | **P0** | Share nativo, Drive, Email, WhatsApp, config inline, fallback desktop |
| `OvertimeControl.tsx` | 🟠 Alta (~400 linhas) | **P1** | CRUD horas extras, banco de horas, validações |
| `Registrations.tsx` | 🟠 Alta (~400 linhas) | **P1** | CRUD motoristas/veículos/cidades/instituições, tabs |
| `SettingsAndBackup.tsx` | 🟠 Alta (~350 linhas) | **P1** | Backup/restore JSON, configurações, quota storage |
| `TripsList.tsx` | 🟡 Média (~300 linhas) | **P1** | Lista, filtros, ações CRUD, swipe |
| `Header.tsx` | 🟢 Baixa | **P2** | Navegação, versão, PWA |
| `BottomNav.tsx` | 🟢 Baixa | **P2** | Navegação tabs, aria-current |
| `QuickAddModal.tsx` | 🟡 Média | **P2** | Cadastro rápido motorista/veículo/cidade/instituição |
| `PhotoViewerModal.tsx` | 🟡 Média | **P2** | Galeria fotos, zoom, delete confirm |
| `PdfViewerModal.tsx` | 🟡 Média | **P2** | Canvas PDF rendering, share, download |
| `PWAInstallBanner.tsx` | 🟢 Baixa | **P3** | Instalação PWA |
| `PWAUpdateToast.tsx` | 🟢 Baixa | **P3** | Atualização SW |
| `ErrorBoundary.tsx` | 🟢 Baixa | **P3** | Error capture, correlation ID |
| `src/utils/logger.ts` | 🟢 Baixa | **P3** | Structured logging |
| `src/types/index.ts` | — | — | Tipos apenas (Zod schemas) |

---

## 🔴 Falhas Pré-Existentes Documentadas (NÃO bloqueiam release, mas precisam correção)

### 1. `exportService.test.ts` - **3 testes PDF falham** (IMPLEMENTAÇÃO USA TEXT FALLBACK)

```typescript
// Linha 238-247 exportService.ts - IMPLEMENTAÇÃO ATUAL:
export async function generatePdfBlob(trips, monthLabel, includePatient) {
  const textBlob = await generateTextBlob(trips, monthLabel, includePatient);
  return new Blob([textBlob], { type: 'application/pdf' }); // FALLBACK TEXT-ONLY!
}
```

**Testes que falham (esperam jsPDF real):**
- `should generate PDF blob` - espera `jsPDF({ orientation: 'landscape'... })` - **0 chamadas**
- `should filter trips with damage for anexo 1` - `jsPDF.mock.results[0].value.addPage` - **undefined**
- `should filter trips with missed patient for anexo 2` - `jsPDF.mock.results[0].value.addPage` - **undefined**

**Classificação:** **PRÉ-EXISTENTE** - A implementação deliberadamente usa text fallback para compatibilidade mobile/Electron. Os testes estão testando comportamento antigo (jsPDF real). **Decisão necessária:** Atualizar testes para validar text-fallback OU implementar jsPDF real.

---

### 2. `db.test.ts` - **9 testes falham** (VERSION MISMATCH + MOCK ISSUES)

```typescript
// db.ts linha 7: const DB_VERSION = 3;
// db.test.ts linha 60: espera versão 2
```

**Falhas:**
- `getDB` - espera versão 2, recebe 3
- `getDB` - object identity mismatch no mock
- `getTrips` - mock `getAll` retorna array vazio
- `saveTrip`/`deleteTrip` - `mockDB.put`/`delete` não chamado (mock aponta pro db errado)
- `exportDatabaseToJSON` - `getAll` sequencial falha
- `importDatabaseFromJSON` - mensagens de erro diferentes do esperado (Zod validation)

**Classificação:** **PRÉ-EXISTENTE** - Testes desatualizados vs implementação v3 com Zod validation.

---

### 3. `fileHandler.test.ts` - **1 teste falha** (LOGICA SHAREFILEONLY)

```typescript
// fileHandler.ts linha 121-139: catch block SEMPRE faz fallback download+email
// Retorna { success: true, fallbackUsed: true, error: '...' }
// Teste espera: { success: false, error: 'Share failed' }
```

**Classificação:** **PRÉ-EXISTENTE** - Implementação faz fallback graceful, teste espera erro hard.

---

### 4. `imageUtils.test.ts` - **1 teste timeout** (COMPRESSÃO NÃO-IMAGEM)

```typescript
// compressImageFile usa FileReader + Image() + canvas
// Arquivo 'text/plain' falha no img.onload (não é imagem válida)
// Promise nunca resolve/reject -> timeout 10s
```

**Classificação:** **PRÉ-EXISTENTE** - Falta mock de `Image()` no happy-dom ou testar erro síncrono de validação.

---

### 5. `accessibility.test.tsx` - **11 testes falham** (MOCKS AUSENTES)

- **IndexedDB não mockado** para componentes que usam `db.ts` (OvertimeControl, SettingsAndBackup, etc.)
- **pdfjs-dist worker** não configurado para PdfViewerModal
- **BottomNav** usa `role="tab"` não `role="button"` - teste procura errado

**Classificação:** **PRÉ-EXISTENTE** - Setup de testes incompleto para componentes integrados.

---

## 📋 Gaps Críticos: O que NÃO está testado mas DEVERIA

### P0 - CRITICAL PATHS (Impacto direto no usuário)

| Funcionalidade | Arquivo | Cenários Não Testados |
|---|---|---|
| **Criar/Editar Viagem Completa** | `TripForm.tsx` | 6 seções, validações cruzadas, máscaras data/hora, câmera/galeria, compressão fotos, quota storage, LGPD toggle, KM/duração auto-calc, quick-add modals |
| **Gerar Relatório Mensal** | `MonthlyReport.tsx` | Filtro mês/TODAS, métricas (viagens/KM/avarias/ausentes), LGPD toggle, exportar PDF/Excel/Texto, confirm "todas viagens", visualização prévia, share via modal |
| **Compartilhamento Nativo** | `ExportChoiceModal.tsx` | Web Share API (arquivo), canShare, fallback desktop (download+mailto), Google Drive abrir, WhatsApp wa.me, Email client, config inline destinos, persistência settings |
| **Backup/Restore JSON** | `SettingsAndBackup.tsx` + `db.ts` | Export completo (todas stores), import validação Zod v3, compat v1/v2, schema version check, minAppVersion, migração transparente trips, quota check antes import |
| **Horas Extras/Banco Horas** | `OvertimeControl.tsx` + `db.ts` | CRUD work/break, cálculos noturnas/extras/banco, validações, filtros, export PDF |
| **Cadastros (CRUD 4 entidades)** | `Registrations.tsx` + `db.ts` | Tabs motoristas/veículos/cidades/instituições, quick-add, delete com cascade (cidade->instituições), ordenação pt-BR |

### P1 - HIGH PRIORITY

| Funcionalidade | Cenários Não Testados |
|---|---|
| **IndexedDB Migrações** | `upgrade` callback v1->v2->v3, índices criados, schema_version store, `initializeSchemaVersion`, `initializeDatabase` seeds |
| **Storage Quota** | `navigator.storage.estimate()`, warning 80%, block 100%, UI indicator em TripForm, decisões usuário |
| **Fotos Base64 Grandes** | Compressão canvas, quality retry, limite 2MB, limite 50 fotos/viagem, validação MIME, cleanup revokeObjectURL |
| **Offline/PWA** | Service Worker, cache, background sync, install prompt, update toast |
| **Formato Datas** | `extractMonthYear` aceita DD/MM/YYYY, DD/MM/YY, YYYY-MM-DD, YYYY-MM, inválidas |
| **LGPD Paciente** | Toggle `enablePatientAndPurpose` mostra/esconde campos, `includePatientInReport` controla export |

### P2 - MEDIUM PRIORITY

| Funcionalidade | Cenários Não Testados |
|---|---|
| **Web Share API Edge Cases** | `navigator.share` abort, canShare false, arquivo > limite SO, multiple files, text+file juntos |
| **Camera API** | `capture="environment"`, `accept="image/*"`, permission denied, no camera hardware |
| **PDF Canvas Rendering** | `pdfjs-dist` worker, render page, zoom, rotation, text selection |
| **Acessibilidade (WCAG 2.1 AA)** | Skip link, heading hierarchy, aria-labels, focus management, color contrast, viewport meta, lang=pt-BR |

---

## 🎭 Estratégia de Mocks para Dependências Externas

### IndexedDB (idb library)
```typescript
// src/test/setup.ts - ATUAL (básico)
const mockIDB = {
  openDB: vi.fn(),
  deleteDB: vi.fn(),
  wrap: vi.fn(),
  unwrap: vi.fn(),
};

// RECOMENDADO: Mock completo com stores, índices, transações
class MockIDBDatabase {
  objectStoreNames = { contains: vi.fn() };
  transaction(storeNames, mode) {
    return {
      store: this.stores[storeNames[0]],
      done: Promise.resolve(),
      objectStore: vi.fn(() => this.stores[storeNames[0]]),
    };
  }
  // ... stores com getAll, get, put, delete, add, clear, index, count
}
```

### Web Share API / navigator.share
```typescript
// Mock realista com Promise resolution/rejection baseada em canShare
Object.defineProperty(navigator, 'share', {
  value: vi.fn(async (data) => {
    if (!navigator.canShare?.(data)) throw new DOMException('Not allowed', 'NotAllowedError');
    // Simula user choice
    if (Math.random() > 0.5) throw new DOMException('Aborted', 'AbortError');
  }),
  writable: true,
});
Object.defineProperty(navigator, 'canShare', {
  value: vi.fn((data) => data.files?.every(f => f.size < 50*1024*1024) ?? true),
  writable: true,
});
```

### Camera / File Input
```typescript
// Mock HTMLInputElement.files com FileList-like object
const createMockFile = (name, type, size) => new File([new ArrayBuffer(size)], name, { type });

// Simular capture="environment" -> testa se input tem capture attribute
// Simular permission denied -> input.onchange não dispara
```

### pdfjs-dist Worker
```typescript
// vitest.config.ts - configurar worker
test: {
  globals: true,
  environment: 'happy-dom',
  setupFiles: ['./src/test/setup.ts'],
  // Adicionar:
  pool: 'threads', // ou 'forks' para worker
  // Mock pdfjs-dist global worker
  define: {
    'import.meta.env.VITE_PDFJS_WORKER_SRC': '""',
  },
}
```

### navigator.storage.estimate()
```typescript
// Mock no setup.ts
Object.defineProperty(navigator, 'storage', {
  value: {
    estimate: vi.fn().mockResolvedValue({
      usage: 50 * 1024 * 1024, // 50MB
      quota: 100 * 1024 * 1024, // 100MB
    }),
  },
  writable: true,
});
```

---

## 🎪 Plano de Testes E2E (Playwright) - 10 User Journeys Prioritários

| # | Journey | Criticidade | Passos-Chave | Asserções |
|---|---|---|---|---|
| **1** | **Criar Viagem Completa → Gerar Relatório → Compartilhar** | **P0** | 1. Abrir app<br>2. Nova viagem: preencher 6 seções (data, motorista, veículo, KM, tanque, vistoria, paradas, paciente, extras, retorno)<br>3. Tirar foto avaria (câmera mock)<br>4. Salvar<br>5. Ir Relatório → Gerar PDF<br>6. Share → WhatsApp/Drive/Email<br>7. Verificar arquivo baixado | Viagem salva no IndexedDB, PDF gerado, modal abre, share chama navigator.share |
| **2** | **Editar Viagem Existente → Alterar Fotos → Relatório Atualizado** | **P0** | 1. Lista viagens → Editar<br>2. Mudar KM, adicionar foto paciente<br>3. Salvar<br>4. Relatório → Verificar novos dados/fotos | Dados atualizados, fotos novas no relatório |
| **3** | **Backup Completo → Limpar Dados → Restore Backup** | **P0** | 1. Settings → Exportar JSON<br>2. Verificar estrutura (version, trips, drivers, etc.)<br>3. Clear storage (devtools)<br>4. Importar JSON<br>5. Verificar tudo restaurado | JSON válido Zod v3, migração v1/v2, contagem trips igual |
| **4** | **Fluxo Horas Extras: Trabalho → Folga → Banco Horas → Export PDF** | **P1** | 1. Aba Horas Extras → Novo registro work<br>2. Preencher: destino, veículo, horários, KM, noturnas<br>3. Salvar → Novo registro break (folga)<br>4. Verificar banco horas calculado<br>5. Export PDF | Cálculos corretos (extras = total - 8h, banco = extras - noturnas), PDF gerado |
| **5** | **Cadastros CRUD: Motorista → Veículo → Cidade → Instituição → Viagem usa todos** | **P1** | 1. Aba Cadastros → Adicionar motorista<br>2. Adicionar veículo<br>3. Adicionar cidade + instituição<br>4. Nova viagem → Selecionar todos<br>5. Verificar dropdowns populados | Dados persistem, ordenação pt-BR, delete cascata cidade->inst |
| **6** | **LGPD Toggle: Ativar Paciente → Preencher → Relatório COM paciente → Desativar → Relatório SEM** | **P1** | 1. Settings → Ativar "Dados de Paciente"<br>2. Nova viagem → Preencher paciente/finalidade<br>3. Relatório → Export Texto COM patient<br>4. Settings → Desativar<br>5. Relatório → Export Texto SEM patient | includePatientInReport controla saída, enablePatientAndPurpose controla UI |
| **7** | **Storage Quota: Encher até 80% → Warning UI → 100% → Block Fotos** | **P2** | 1. Mock navigator.storage.estimate 90%<br>2. Abrir TripForm → Ver warning amarelo<br>3. Mock 100% → Tentar add foto → Block vermelho<br>4. Mock 50% → Warning some | Indicador aparece, bloqueia em 100%, permite em <80% |
| **8** | **Formatos Data Múltiplos: Digitar 16102026 → 16/10/2026 | 2024-01-15 → 01/2024** | **P2** | 1. TripForm data saída: digitar só números → máscara auto<br>2. MonthlyReport extractMonthYear: testar DD/MM/YYYY, YYYY-MM-DD, DD/MM/YY | Máscaras funcionam, extração mês/ano robusta |
| **9** | **Offline/Online: Criar viagem offline → Sync ao voltar online → Relatório** | **P2** | 1. Chrome DevTools → Offline<br>2. Nova viagem → Salvar (IndexedDB local)<br>3. Online → Verificar PWAUpdateToast<br>4. Relatório inclui viagem offline | Funciona offline, dados persistem, SW update detectado |
| **10** | **Acessibilidade: Navegação Teclado Completa (Tab/Enter/Esc) + Screen Reader** | **P2** | 1. Tab por todos elementos focáveis<br>2. Skip link primeiro foco<br>3. Enter em botões = click<br>4. Esc fecha modais<br>5. aria-labels em todos inputs/selects | WCAG 2.1 AA: focus visible, heading hierarchy, landmarks, lang |

---

## 📈 Plano de Ação para Alcançar 80%+ Cobertura

### Fase 1: Corrigir Testes Quebrados (1-2 dias)
| Item | Ação | Esforço |
|------|------|---------|
| `exportService.test.ts` PDF tests | **Opção A:** Atualizar testes para validar text-fallback (recomendado - alinhado com implementação)<br>**Opção B:** Implementar jsPDF real com autoTable | 4h |
| `db.test.ts` 9 falhas | Atualizar mocks para DB_VERSION=3, corrigir mockDB.put/delete, ajustar expectativas Zod v3 | 6h |
| `fileHandler.test.ts` shareFileOnly | Ajustar teste para esperar `{ success: true, fallbackUsed: true }` | 1h |
| `imageUtils.test.ts` timeout | Mock `Image()` constructor no happy-dom OU testar `validateImageFile` síncrono (rejeita antes de compress) | 2h |
| `accessibility.test.tsx` 11 falhas | Adicionar mock IndexedDB global no setup, configurar pdfjs worker mock, corrigir seletor BottomNav (role=tab) | 4h |

### Fase 2: Testes Unitários Componentes Críticos (3-5 dias)
| Componente | Testes Necessários | Est. Testes | Esforço |
|------------|-------------------|-------------|---------|
| `TripForm.tsx` | Render, validações, máscaras, câmera mock, quick-add, submit, cancel, LGPD toggle | 25-30 | 12h |
| `MonthlyReport.tsx` | Filtro mês, métricas, LGPD toggle, export 3 formatos, confirm todas, preview | 20-25 | 10h |
| `ExportChoiceModal.tsx` | Share nativo, fallback, Drive/Email/WhatsApp, config inline, persist settings | 15-20 | 8h |
| `OvertimeControl.tsx` | CRUD work/break, cálculos, validações, export | 12-15 | 6h |
| `Registrations.tsx` | 4 tabs CRUD, quick-add, delete cascade, ordenação | 15-20 | 8h |
| `SettingsAndBackup.tsx` | Export JSON, import validação, quota check, config | 10-12 | 5h |

### Fase 3: Testes Integração (2-3 dias)
| Cenário | Arquivos Envolvidos | Esforço |
|---------|---------------------|---------|
| DB Migrações v1→v2→v3 | `db.ts` upgrade callback, schema_version | 4h |
| Backup/Restore Roundtrip | `db.ts` export/import, `SettingsAndBackup` UI | 6h |
| Storage Quota Flow | `imageUtils` checkStorageQuota, `TripForm` UI indicator | 4h |
| Foto Pipeline Completa | `imageUtils` compress→validate→quota→TripForm state | 6h |
| LGPD End-to-End | Settings toggle → TripForm fields → Export include/exclude | 4h |

### Fase 4: Testes E2E Playwright (3-4 dias)
| Item | Esforço |
|------|---------|
| Setup Playwright + config (mobile viewport, PWA) | 4h |
| Implementar 10 journeys (tabela acima) | 20h |
| CI Integration (GitHub Actions) | 4h |
| Visual regression (PDF preview, modais) | 4h |

### Fase 5: Thresholds e Qualidade (1 dia)
```typescript
// vitest.config.ts - ATUALIZAR
thresholds: {
  statements: 80,
  branches: 80,
  functions: 80,
  lines: 80,
},
// Adicionar:
coverage: {
  // ...
  perFile: true, // Exige 80% POR ARQUIVO
  // Excluir apenas arquivos legítimos:
  exclude: [
    'node_modules/',
    'src/test/',
    'src/main.tsx',
    'src/vite-env.d.ts',
    '**/*.d.ts',
    '**/*.config.*',
    'dist/',
    'android/',
    '**/coverage/**',
    // NÃO excluir componentes - eles PRECISAM de cobertura!
  ],
}
```

---

## 📊 Barra de Progresso - Target 80%+

```
Cobertura Atual (estimado)          ████░░░░░░░░░░░░░░░░░░░░  ~35%
│
├─ Fase 1: Fix broken tests         ██████░░░░░░░░░░░░░░░░░  ~45% (+10%)
├─ Fase 2: Unit components P0/P1    ████████████░░░░░░░░░░░  ~70% (+25%)
├─ Fase 3: Integration tests        ████████████████░░░░░░░  ~82% (+12%)
├─ Fase 4: E2E Playwright           ████████████████████░░  ~92% (+10%)
├─ Fase 5: Thresholds 80% enforce   ██████████████████████  100% (gate)
│
Target 80%+ branches/functions ─────────────────────────────► ✅
```

---

## ✅ Checklist de Validação (Definition of Done)

- [ ] **0 testes falhando** (incluindo pré-existentes corrigidos/atualizados)
- [ ] **Coverage thresholds 80%** em statements, branches, functions, lines
- [ ] **Per-file coverage 80%+** para todos arquivos `src/**/*.ts(x)` exceto types/config
- [ ] **10 E2E journeys** passando no Playwright (mobile + desktop viewport)
- [ ] **Mocks realistas** para IndexedDB, Web Share, Camera, Storage, pdfjs
- [ ] **Critical paths 100%**: TripForm, MonthlyReport, ExportChoiceModal, db.ts backup/restore
- [ ] **LGPD compliance testado**: toggle on/off afeta UI + export
- [ ] **Quota storage testado**: warning 80%, block 100%, UI indicators
- [ ] **Offline/Online** validado via Service Worker
- [ ] **Acessibilidade WCAG 2.1 AA** automatizada (axe-core) + manual keyboard nav

---

## 🎯 Conclusão

**Estado Atual:** Projeto tem **base de testes unitários apenas para utils/services isolados** (formatters, fileHandler, exportService text, db básico). **Componentes React (UI + lógica de negócio) têm 0% cobertura**.

**Risco Principal:** Funcionalidades críticas de usuário (criar viagem, gerar relatório, compartilhar, backup) **não têm nenhum teste automatizado**. Qualquer regressão nessas áreas só seria pega em produção.

**Investimento Necessário:** ~40-50h de engenharia de testes para atingir 80%+ real com E2E.

**Recomendação Imediata:** 
1. Corrigir 25 falhas pré-existentes (Fase 1 - 17h)
2. Priorizar `TripForm` + `MonthlyReport` + `ExportChoiceModal` (P0)
3. Configurar Playwright para E2E crítico
4. Subir thresholds para 80% com `perFile: true`

---

*Relatório gerado conforme REGRA #7 (gravar tudo na memória no dia) e skill TDH (direto, numerado, ação primeiro).*