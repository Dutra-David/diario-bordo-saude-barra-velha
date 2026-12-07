# RELATÓRIO DE QUALIDADE DE CÓDIGO - Diário de Bordo - Saúde Barra Velha

**Data:** 02/12/2026
**Analista:** Especialista Legacy/Dead Code & Refactor
**Escopo:** Auditoria de código morto, duplicação, complexidade ciclomática, TypeScript strict

---

## 📊 RESUMO EXECUTIVO

| Métrica | Valor | Status |
|---------|-------|--------|
| Arquivos mortos | 1 | 🔴 Crítico |
| Duplicação de código | 3 ocorrências | 🟡 Alto |
| Funções >50 linhas | 5 identificadas | 🟡 Médio |
| TypeScript Strict | Desativado | 🔴 Crítico |
| Console.logs diretos | 8 arquivos | 🟡 Médio |
| Imports não usados | Não verificado (knip) | ⚪ Pendente |

---

## 1️⃣ CÓDIGO MORTO (DEAD CODE)

### 1.1 `src/services/text.worker.ts` - CONFIRMADO MORTO ✅

| Atributo | Valor |
|----------|-------|
| **Arquivo** | `src/services/text.worker.ts` |
| **Linhas** | 151 |
| **Função principal** | `generateTextBlob()` (linhas 57-150) |
| **Status** | 🔴 **MORTO CONFIRMADO** |

**Evidência:**
```typescript
// NENHUMA importação direta encontrada em todo o projeto
// generateTextBlob é importado apenas de '../services/exportService'
// NÃO de '../services/text.worker'
```

**Razão da morte:**
- Web Worker criado para offload de geração de texto (não bloquear main thread)
- Abandonado em favor de geração síncrona no `exportService.ts`
- O mesmo código existe em `exportService.ts` (duplicação)

**Ação recomendada:**
```bash
# Remoção segura (shell bloqueado - necessário manual)
rm src/services/text.worker.ts
```

**Impacto da remoção:** NENHUM - arquivo não é importado em lugar nenhum

---

### 1.2 `src/services/pdf.worker.ts` - CÓDIGO DUPLICADO (não morto, mas redundante)

| Atributo | Valor |
|----------|-------|
| **Arquivo** | `src/services/pdf.worker.ts` |
| **Linhas** | 163 |
| **Função principal** | `generatePdfBlob()` (linhas 57-162) |
| **Status** | 🟡 **DUPLICAÇÃO CRÍTICA** |

**Evidência:**
```typescript
// pdf.worker.ts contém função generatePdfBlob() idêntica à de exportService.ts
// MAS: exportService.ts tem fallback para texto com MIME 'application/pdf'
// pdf.worker.ts usa jsPDF real (que tem problemas no mobile)
```

**Problema identificado:**
- `pdf.worker.ts` usa jsPDF real (funciona em desktop, falha em mobile)
- `exportService.ts` usa fallback de texto (compatível mobile)
- Ambos exportam `generatePdfBlob()` - confusão de responsabilidades

**Ação recomendada:**
1. **Remover `pdf.worker.ts`** (código duplicado)
2. **Manter apenas `exportService.ts`** com o fallback mobile
3. Atualizar `vite.config.ts` se necessário (chunks de PDF)

---

## 2️⃣ DUPLICAÇÃO DE CÓDIGO

### 2.1 Função `generateTextBlob()` - DUPLICAÇÃO TOTAL

| Localização | Linhas | Status |
|-------------|--------|--------|
| `src/services/exportService.ts` | 143-236 | ✅ **Usado** |
| `src/services/text.worker.ts` | 57-150 | 🔴 **Morto** |

**Similaridade:** ~95% (mesma lógica, mesma estrutura)

**Código duplicado:**
```typescript
// Ambos têm:
// - Mesma interface Trip
// - Mesma função normalizeTrip()
// - Mesma função formatKm()
// - Mesma lógica de geração de texto
// - Mesmo sort, mesmo reduce, mesmo forEach
```

**Ação:** Remover `text.worker.ts` (já coberto na seção 1.1)

---

### 2.2 Função `normalizeTrip()` - TRIPLICADA

| Localização | Linhas | Uso |
|-------------|--------|-----|
| `src/services/exportService.ts` | 10-31 | Usado em `generateExcelBlob` e `generateTextBlob` |
| `src/services/text.worker.ts` | 29-50 | Morto |
| `src/services/pdf.worker.ts` | 33-54 | Duplicado |

**Código idêntico:**
```typescript
function normalizeTrip(t: Trip) {
  return {
    departureDate: t.departureDate || '01/01/1900',
    departureTime: t.departureTime || '--:--',
    driverName: t.driverName || 'Motorista não informado',
    vehicleModel: t.vehicleModel || '---',
    // ... 20 campos idênticos
  };
}
```

**Ação:** Extrair para `src/utils/tripNormalizers.ts` e importar nos 2 arquivos restantes

---

### 2.3 Função `formatKm()` - DUPLICADA

| Localização | Linhas |
|-------------|--------|
| `src/services/exportService.ts` | 5-8 |
| `src/services/text.worker.ts` | 52-55 |

**Código idêntico:**
```typescript
function formatKm(km: number | null | undefined | string): string {
  if (km === null || km === undefined || km === '' || isNaN(Number(km))) return '--';
  return Number(km).toLocaleString('pt-BR') + ' km';
}
```

**Ação:** Extrair para `src/utils/formatters.ts` (já existe arquivo)

---

### 2.4 Função `extractMonthYear()` - NÃO DUPLICADA (mas poderia ser centralizada)

| Localização | Linhas | Nota |
|-------------|--------|------|
| `src/components/MonthlyReport.tsx` | 47-72 | ✅ Única ocorrência |

**Análise:** Função existe apenas em `MonthlyReport.tsx`. Não há duplicação, mas poderia ser movida para `src/utils/formatters.ts` para reutilização futura.

---

### 2.5 Cálculo de KM Rodados - DUPLICAÇÃO LÓGICA

| Localização | Padrão |
|-------------|--------|
| `exportService.ts` (linha 46) | `t.kmDriven ?? (t.finalKm - t.initialKm)` |
| `exportService.ts` (linha 70) | Mesmo cálculo |
| `MonthlyReport.tsx` (linha 146) | Mesmo cálculo |
| `MonthlyReport.tsx` (linha 507) | Mesmo cálculo |
| `pdf.worker.ts` (linha 71) | Mesmo cálculo |
| `text.worker.ts` (linha 70) | Mesmo cálculo |

**Padrão repetido:**
```typescript
const km = t.kmDriven ?? (t.finalKm !== null && t.initialKm !== null
  ? Math.max(0, t.finalKm - t.initialKm)
  : 0);
```

**Ação:** Extrair para `src/utils/tripCalculations.ts`:
```typescript
export function calculateKmDriven(trip: Trip): number {
  return trip.kmDriven ?? (trip.finalKm !== null && trip.initialKm !== null
    ? Math.max(0, trip.finalKm - trip.initialKm)
    : 0);
}
```

---

## 3️⃣ COMPLEXIDADE CICLOMÁTICA

### 3.1 Top 10 Funções Mais Complexas

| # | Função | Arquivo | Linhas | Complexidade | Risco |
|---|--------|---------|--------|--------------|-------|
| 1 | `generateTextBlob` | `exportService.ts` | 94 | Alta | 🟡 |
| 2 | `handleSubmit` | `TripForm.tsx` | 120 | Alta | 🟡 |
| 3 | `TripForm` (componente) | `TripForm.tsx` | 1500 | Muito Alta | 🔴 |
| 4 | `generateExcelBlob` | `exportService.ts` | 109 | Média-Alta | 🟡 |
| 5 | `handleStartExportText` | `MonthlyReport.tsx` | 61 | Média | 🟡 |
| 6 | `handleStartExportPdf` | `MonthlyReport.tsx` | 43 | Média | 🟡 |
| 7 | `importDatabaseFromJSON` | `db.ts` | 174 | Alta | 🟡 |
| 8 | `handleDamagePhotoUpload` | `TripForm.tsx` | 53 | Média | 🟡 |
| 9 | `handlePatientPhotoUpload` | `TripForm.tsx` | 53 | Média | 🟡 |
| 10 | `generateOvertimePdfBlob` | `exportService.ts` | 35 | Baixa | 🟢 |

---

### 3.2 Análise Detalhada - `TripForm.tsx`

| Métrica | Valor | Limite Recomendado | Status |
|---------|-------|-------------------|--------|
| Total de linhas | 1.502 | <300 | 🔴 |
| Estados (useState) | 24 | <10 | 🔴 |
| Seções no JSX | 7 | - | 🟡 |
| Handlers | 12 | <8 | 🟡 |
| Nesting máximo | 5 níveis | <4 | 🟡 |

**Problemas identificados:**

1. **Componente God Object** - Faz tudo: saída, vistoria, paradas, paciente, serviços extras, retorno, opcionais
2. **Estado complexo** - 24 useState para gerenciar
3. **Handlers duplicados** - `handleDamagePhotoUpload` e `handlePatientPhotoUpload` são ~90% idênticos
4. **JSX gigante** - 900+ linhas de JSX em um único return

**Plano de refatoração:**

```
TripForm.tsx (1502 linhas)
  ↓ Split em:
├── TripForm/
│   ├── index.tsx (~200 linhas - orquestração)
│   ├── TripFormSections/
│   │   ├── DepartureSection.tsx (~150 linhas)
│   │   ├── DamageSection.tsx (~120 linhas)
│   │   ├── StopsSection.tsx (~200 linhas)
│   │   ├── PatientSection.tsx (~150 linhas)
│   │   ├── ExtraServicesSection.tsx (~100 linhas)
│   │   ├── ReturnSection.tsx (~120 linhas)
│   │   └── OptionalFieldsSection.tsx (~80 linhas)
│   ├── hooks/
│   │   ├── useTripForm.ts (~150 linhas - estado centralizado)
│   │   ├── usePhotoUpload.ts (~80 linhas - lógica de fotos)
│   │   └── useStorageQuota.ts (~40 linhas)
│   └── utils/
│       └── tripFormHelpers.ts (~60 linhas)
```

---

### 3.3 Análise Detalhada - `exportService.ts`

| Métrica | Valor |
|---------|-------|
| Total de linhas | 284 |
| Funções exportadas | 4 |
| Funções internas | 2 |
| Responsabilidades | 4 (Excel, Text, PDF, Overtime) |

**Problemas:**

1. **Múltiplas responsabilidades** - Excel, Texto, PDF, Horas Extras em um arquivo
2. **Duplicação interna** - `formatKm`, `normalizeTrip` usados em múltiplas funções
3. **Função gigante** - `generateTextBlob` com 94 linhas de concatenação de strings

**Plano de refatoração:**

```
exportService.ts (284 linhas)
  ↓ Split em:
├── services/
│   ├── export/
│   │   ├── index.ts (barrel export)
│   │   ├── excelExporter.ts (~100 linhas)
│   │   ├── textExporter.ts (~120 linhas)
│   │   ├── pdfExporter.ts (~50 linhas - fallback)
│   │   ├── overtimeExporter.ts (~40 linhas)
│   │   └── exportHelpers.ts (~40 linhas - normalizeTrip, formatKm)
```

---

### 3.4 Análise Detalhada - `db.ts`

| Métrica | Valor |
|---------|-------|
| Total de linhas | 674 |
| Funções exportadas | 25+ |
| Responsabilidades | 6 (schema, migrations, CRUD, backup, seeds, validação) |

**Problemas:**

1. **Múltiplas responsabilidades** - Schema, migrations, CRUD, backup, seeds
2. **Função gigante** - `importDatabaseFromJSON` com 174 linhas
3. **Zod schema inline** - 90 linhas de schema no meio do arquivo
4. **Lógica de migração** - Complexa e difícil de testar

**Plano de refatoração:**

```
db.ts (674 linhas)
  ↓ Split em:
├── services/
│   ├── db/
│   │   ├── index.ts (barrel export + getDB)
│   │   ├── schema.ts (~100 linhas - schema + migrations)
│   │   ├── seeds.ts (~80 linhas - dados iniciais)
│   │   ├── queries/
│   │   │   ├── settingsQueries.ts (~30 linhas)
│   │   │   ├── driverQueries.ts (~40 linhas)
│   │   │   ├── vehicleQueries.ts (~40 linhas)
│   │   │   ├── cityQueries.ts (~50 linhas)
│   │   │   ├── institutionQueries.ts (~40 linhas)
│   │   │   ├── tripQueries.ts (~60 linhas)
│   │   │   └── overtimeQueries.ts (~40 linhas)
│   │   └── backup/
│   │       ├── index.ts
│   │       ├── exportBackup.ts (~40 linhas)
│   │       ├── importBackup.ts (~150 linhas)
│   │       └── backupSchema.ts (~100 linhas - Zod)
```

---

## 4️⃣ TYPESCRIPT STRICT

### 4.1 Configuração Atual

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "jsx": "react-jsx",
    "strict": false,  // ❌ NÃO CONFIGURADO (default: false)
    "noUncheckedIndexedAccess": false,  // ❌ NÃO CONFIGURADO
    "exactOptionalPropertyTypes": false,  // ❌ NÃO CONFIGURADO
    "noImplicitReturns": false,  // ❌ NÃO CONFIGURADO
    "noFallthroughCasesInSwitch": false,  // ❌ NÃO CONFIGURADO
    "noImplicitAny": false,  // ❌ NÃO CONFIGURADO
    "strictNullChecks": false,  // ❌ NÃO CONFIGURADO
    "allowJs": true,  // ⚠️ Permite JS sem verificação
    "skipLibCheck": true  // ⚠️ Ignora erros em node_modules
  }
}
```

### 4.2 Gaps Identificados

| Flag | Status | Impacto |
|------|--------|---------|
| `strict` | ❌ Desativado | Sem verificação de null/undefined |
| `noUncheckedIndexedAccess` | ❌ Desativado | Arrays/objects podem retornar undefined |
| `exactOptionalPropertyTypes` | ❌ Desativado | Propriedades opcionais não são estritas |
| `noImplicitReturns` | ❌ Desativado | Funções podem não retornar valor |
| `noFallthroughCasesInSwitch` | ❌ Desativado | Switch cases podem cair sem break |
| `noImplicitAny` | ❌ Desativado | `any` implícito permitido |
| `strictNullChecks` | ❌ Desativado | null/undefined não verificados |

### 4.3 Uso de `any` Encontrado

| Arquivo | Linha | Código | Risco |
|---------|-------|--------|-------|
| `text.worker.ts` | 114 | `stops: any[]` | 🟡 |
| `pdf.worker.ts` | 23 | `stops: any[]` | 🟡 |
| `exportService.ts` | 114 | `stops: any[]` | 🟡 |
| `exportService.test.ts` | 303 | `initialFuel: '' as any` | 🟡 |

### 4.4 Recomendações

**Fase 1 (Imediato - Baixo Risco):**
```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

**Fase 2 (Curto Prazo - Médio Risco):**
```json
{
  "compilerOptions": {
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true
  }
}
```

**Fase 3 (Médio Prazo - Alto Risco):**
```json
{
  "compilerOptions": {
    "allowJs": false,
    "skipLibCheck": false
  }
}
```

**Impacto estimado:** ~50-100 erros TypeScript ao ativar `strict: true`

---

## 5️⃣ IMPORTS NÃO USADOS

### 5.1 Ferramentas Recomendadas

```bash
# Instalar e executar knip
npm install -D knip
npx knip

# Ou usar depcheck
npx depcheck

# Ou usar ts-prune
npx ts-prune
```

### 5.2 Dependências Potencialmente Não Usadas

| Pacote | Razão | Verificar |
|--------|-------|-----------|
| `react-router-dom` | Não encontrado uso em componentes | ⚪ |
| `motion` | Usado? Verificar imports | ⚪ |
| `@axe-core/react` | Apenas em testes? | ⚪ |

**Nota:** Análise completa requer execução de ferramentas (shell bloqueado).

---

## 6️⃣ CONSOLE.LOGS DIRETOS

### 6.1 Arquivos com console.* Direto

| Arquivo | Ocorrências | Tipo | Ação |
|---------|-------------|------|------|
| `ErrorBoundary.tsx` | 4 | error | Migrar para logger |
| `MonthlyReport.tsx` | 3 | error, log | Migrar para logger |
| `OvertimeControl.tsx` | 4 | error | Migrar para logger |
| `PWAInstallBanner.tsx` | 1 | error | Migrar para logger |
| `PdfCanvasViewer.tsx` | 1 | error | Migrar para logger |
| `PdfViewerModal.tsx` | 1 | error | Migrar para logger |
| `fileHandler.ts` | 3 | error, warn, log | Migrar para logger |
| `logger.ts` | 4 | debug, info, warn, error | ✅ OK (é o logger) |

### 6.2 Exemplo de Migração

**Antes:**
```typescript
// MonthlyReport.tsx linha 265
console.log('[TEXT_EXPORT] blob.size:', blob.size, 'type:', blob.type, 'trips:', tripsToUse.length, 'label:', labelToUse);
```

**Depois:**
```typescript
import { createComponentLogger } from '../utils/logger';

const log = createComponentLogger('MonthlyReport');

// ...
log.debug('[TEXT_EXPORT] Blob generated', {
  size: blob.size,
  type: blob.type,
  tripsCount: tripsToUse.length,
  label: labelToUse
});
```

### 6.3 Logger Estruturado Disponível

O projeto já possui `src/utils/logger.ts` com:
- Níveis: debug, info, warn, error
- CorrelationId automático
- Timestamp ISO
- Contexto de componente
- Persistência de erros em sessionStorage
- Método `trackAsync` para operações assíncronas

**Recomendação:** Migrar todos os `console.*` para o logger estruturado.

---

## 7️⃣ PLANO DE REFATORAÇÃO PRIORIZADO

### Fase 1: Quick Wins (1-2 horas)

| # | Tarefa | Esforço | Impacto | Risco |
|---|--------|---------|---------|-------|
| 1 | Remover `text.worker.ts` (morto) | 5 min | 🔴 Alto | Baixo |
| 2 | Remover `pdf.worker.ts` (duplicado) | 5 min | 🟡 Médio | Baixo |
| 3 | Extrair `formatKm` para `formatters.ts` | 15 min | 🟡 Médio | Baixo |
| 4 | Extrair `normalizeTrip` para `tripNormalizers.ts` | 20 min | 🟡 Médio | Baixo |
| 5 | Extrair `calculateKmDriven` para `tripCalculations.ts` | 15 min | 🟡 Médio | Baixo |
| 6 | Migrar `console.log` de `MonthlyReport.tsx` para logger | 10 min | 🟢 Baixo | Baixo |

**Total Fase 1:** ~1h10min

---

### Fase 2: TypeScript Strict (2-4 horas)

| # | Tarefa | Esforço | Impacto | Risco |
|---|--------|---------|---------|-------|
| 1 | Ativar `strict: true` | 30 min | 🔴 Alto | Médio |
| 2 | Corrigir erros de null/undefined | 2-3h | 🔴 Alto | Médio |
| 3 | Ativar `noImplicitReturns` | 10 min | 🟡 Médio | Baixo |
| 4 | Ativar `noFallthroughCasesInSwitch` | 10 min | 🟡 Médio | Baixo |
| 5 | Remover `any` explícitos | 30 min | 🟡 Médio | Baixo |

**Total Fase 2:** ~3-4h

---

### Fase 3: Estrutural - Export Service (2-3 horas)

| # | Tarefa | Esforço | Impacto | Risco |
|---|--------|---------|---------|-------|
| 1 | Criar estrutura `services/export/` | 15 min | 🟡 Médio | Baixo |
| 2 | Extrair `excelExporter.ts` | 30 min | 🟡 Médio | Baixo |
| 3 | Extrair `textExporter.ts` | 30 min | 🟡 Médio | Baixo |
| 4 | Extrair `pdfExporter.ts` | 20 min | 🟡 Médio | Baixo |
| 5 | Extrair `overtimeExporter.ts` | 20 min | 🟡 Médio | Baixo |
| 6 | Criar `exportHelpers.ts` | 20 min | 🟡 Médio | Baixo |
| 7 | Atualizar imports | 15 min | 🟡 Médio | Baixo |
| 8 | Atualizar testes | 30 min | 🟡 Médio | Médio |

**Total Fase 3:** ~3h

---

### Fase 4: Estrutural - Database (3-4 horas)

| # | Tarefa | Esforço | Impacto | Risco |
|---|--------|---------|---------|-------|
| 1 | Criar estrutura `services/db/` | 15 min | 🟡 Médio | Baixo |
| 2 | Extrair `schema.ts` | 30 min | 🟡 Médio | Baixo |
| 3 | Extrair `seeds.ts` | 20 min | 🟡 Médio | Baixo |
| 4 | Extrair queries por entidade | 1h | 🟡 Médio | Baixo |
| 5 | Extrair `backup/` | 1h | 🟡 Médio | Médio |
| 6 | Atualizar imports | 20 min | 🟡 Médio | Baixo |
| 7 | Atualizar testes | 40 min | 🟡 Médio | Médio |

**Total Fase 4:** ~4h

---

### Fase 5: Estrutural - TripForm (4-6 horas)

| # | Tarefa | Esforço | Impacto | Risco |
|---|--------|---------|---------|-------|
| 1 | Criar estrutura `TripForm/` | 15 min | 🟡 Médio | Baixo |
| 2 | Criar `useTripForm` hook | 1h | 🔴 Alto | Médio |
| 3 | Criar `usePhotoUpload` hook | 45 min | 🟡 Médio | Baixo |
| 4 | Criar `useStorageQuota` hook | 20 min | 🟡 Médio | Baixo |
| 5 | Extrair seções para componentes | 2h | 🔴 Alto | Médio |
| 6 | Atualizar imports | 20 min | 🟡 Médio | Baixo |
| 7 | Testar manualmente | 1h | 🔴 Alto | Alto |

**Total Fase 5:** ~6h

---

### Fase 6: Limpeza Geral (1-2 horas)

| # | Tarefa | Esforço | Impacto | Risco |
|---|--------|---------|---------|-------|
| 1 | Migrar todos `console.*` para logger | 1h | 🟡 Médio | Baixo |
| 2 | Executar `knip` e remover código morto | 30 min | 🟡 Médio | Baixo |
| 3 | Executar `depcheck` e remover deps | 15 min | 🟡 Médio | Baixo |
| 4 | Atualizar documentação | 30 min | 🟢 Baixo | Baixo |

**Total Fase 6:** ~2h

---

## 8️⃣ ESTIMATIVA TOTAL

| Fase | Esforço | Prioridade |
|------|---------|------------|
| Fase 1: Quick Wins | 1h10min | 🔴 Crítica |
| Fase 2: TypeScript Strict | 3-4h | 🔴 Alta |
| Fase 3: Export Service | 3h | 🟡 Média |
| Fase 4: Database | 4h | 🟡 Média |
| Fase 5: TripForm | 6h | 🟡 Média |
| Fase 6: Limpeza Geral | 2h | 🟢 Baixa |
| **TOTAL** | **19-21h** | - |

---

## 9️⃣ CHECKLIST DE VALIDAÇÃO

Antes de considerar a refatoração completa:

- [ ] `text.worker.ts` removido
- [ ] `pdf.worker.ts` removido
- [ ] `formatKm` centralizado em `formatters.ts`
- [ ] `normalizeTrip` centralizado em `tripNormalizers.ts`
- [ ] `calculateKmDriven` centralizado em `tripCalculations.ts`
- [ ] `strict: true` ativado no tsconfig
- [ ] Erros TypeScript corrigidos
- [ ] `exportService.ts` dividido em módulos
- [ ] `db.ts` dividido em módulos
- [ ] `TripForm.tsx` dividido em componentes
- [ ] Todos `console.*` migrados para logger
- [ ] `knip` executado e código morto removido
- [ ] Testes passando (`npm test`)
- [ ] Build passando (`npm run build`)
- [ ] Typecheck passando (`npm run lint`)

---

## 🎯 PRÓXIMOS PASSOS RECOMENDADOS

1. **Imediato:** Executar Fase 1 (Quick Wins) - remover código morto
2. **Hoje:** Iniciar Fase 2 (TypeScript Strict) - melhorar type safety
3. **Esta semana:** Completar Fases 3 e 4 (Export + DB)
4. **Próxima semana:** Fase 5 (TripForm) - maior complexidade
5. **Contínuo:** Fase 6 (Limpeza) - manutenção

---

**Relatório gerado em:** 02/12/2026
**Versão do projeto:** 1.15.9
**Analista:** Especialista Legacy/Dead Code & Refactor
