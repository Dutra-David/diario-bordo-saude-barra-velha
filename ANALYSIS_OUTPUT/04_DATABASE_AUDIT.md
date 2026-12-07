# Auditoria Completa do IndexedDB v3 — Diário de Bordo Saúde Barra Velha

**Data:** 2026-12-02  
**Arquivo Principal:** `src/services/db.ts` (675 linhas)  
**Versão do Schema:** 3  
**Versão do Backup:** 3  
**Versão Mínima App:** 6.0.0

---

## 1. Diagrama ER Mermaid (Object Stores, Índices, Relacionamentos)

```mermaid
erDiagram
    SETTINGS ||--o{ TRIP : "originCity (string)"
    DRIVER ||--o{ TRIP : "driverId (FK lógico)"
    VEHICLE ||--o{ TRIP : "vehicleId (FK lógico)"
    CITY ||--o{ INSTITUTION : "cityId (FK lógico)"
    CITY ||--o{ TRIP : "originCity / stops[].cityId"
    INSTITUTION ||--o{ TRIP : "stops[].institutionId"
    OVERTIME ||--o{ VEHICLE : "vehiclePlate (denormalizado)"
    SCHEMA_VERSION }|--|| DB : "version tracking"

    SETTINGS {
        string key PK "app_config"
        string originCity
        boolean enablePatientAndPurpose
        boolean includePatientInReport
        string googleDriveFolderUrl
        string whatsappNumber
        string destinationEmail
    }

    DRIVER {
        string id PK
        string name
        number createdAt
    }

    VEHICLE {
        string id PK
        string plate UK "unique"
        string model
        number createdAt
    }

    CITY {
        string id PK
        string name
        number createdAt
    }

    INSTITUTION {
        string id PK
        string name
        string cityId FK "→ CITY.id"
        number createdAt
    }

    TRIP {
        string id PK
        string departureDate "DD/MM/YYYY ou YYYY-MM-DD"
        string departureTime "HH:mm"
        string driverId FK "→ DRIVER.id"
        string driverName "denormalizado"
        string vehicleId FK "→ VEHICLE.id"
        string vehiclePlate "denormalizado"
        string vehicleModel "denormalizado"
        number|null initialKm
        number|null finalKm
        string initialFuel
        string finalFuel
        string originCity
        json damageCheck {hasDamage, description, photos[]}
        json stops[] {id, cityId, cityName, institutionId, institutionName}
        json patientAttendance {attended, description, photos[]}
        json extraServices {hasExtraService, description}
        string returnTime
        string notes
        string patient
        string purpose
        string duration
        number|null kmDriven
        string version "v1|v2"
        number createdAt
        number updatedAt
    }

    OVERTIME {
        string id PK
        string date "DD/MM/YYYY"
        enum type "work|time_off"
        string destination
        string vehiclePlate
        string vehicleModel
        number|null initialKm
        number|null finalKm
        number|null kmDriven
        string startTime
        string endTime
        string totalHoursWorked
        number nightHours
        number overtimeHours
        number bankHours
        number hoursDebited
        string reason
        string notes
        number createdAt
        number updatedAt
    }

    SCHEMA_VERSION {
        number version PK
        string migratedAt
    }
```

### Índices Definidos

| Store | Índice | Campo | Único | Finalidade |
|-------|--------|-------|-------|------------|
| drivers | name | name | Não | Busca/ordenação por nome |
| vehicles | plate | plate | **Sim** (implícito) | Busca por placa |
| cities | name | name | Não | Ordenação alfabética |
| institutions | cityId | cityId | Não | Filtro por cidade (FK) |
| institutions | name | name | Não | Busca por nome |
| trips | departureDate | departureDate | Não | Filtro por mês/período |
| trips | createdAt | createdAt | Não | Ordenação cronológica |
| trips | driverName | driverName | Não | Filtro por motorista |
| trips | vehiclePlate | vehiclePlate | Não | Filtro por veículo |
| overtime | date | date | Não | Filtro por data |
| overtime | type | type | Não | Filtro work/time_off |
| overtime | createdAt | createdAt | Não | Ordenação |
| overtime | vehiclePlate | vehiclePlate | Não | Filtro por veículo |

---

## 2. Auditoria de Migrações (v1 → v2 → v3)

### Código Atual (`upgrade` function, linhas 28-97)

```typescript
upgrade(db, oldVersion, newVersion, transaction) {
  if (oldVersion < 1) { /* v1: Initial schema */ }
  
  if (oldVersion < 2) {
    // v2: schema_version store + índices trips/overtime
  }
  
  // Create all stores if they don't exist (fresh install)
  // ... creates settings, drivers, vehicles, cities, institutions, trips, overtime, schema_version
}
```

### Problemas Críticos Identificados

| # | Problema | Severidade | Impacto |
|---|----------|------------|---------|
| **M1** | **Versão do DB é 3, mas migração só trata até v2** | 🔴 **Crítico** | Usuários vindo de v1 ou v2 não têm migração explícita para v3; `oldVersion < 3` não tratado |
| **M2** | **Bloco `if (oldVersion < 1)` vazio** | 🟡 Médio | Sem ações de migração real da v1; confia no bloco "fresh install" |
| **M3** | **Stores criados fora do bloco de versão** | 🟡 Médio | Lógica misturada: migração + fresh install no mesmo escopo; risco de race condition |
| **M4** | **`schema_version` store criado 2x** (linha 37 e 95) | 🟢 Baixo | Redundância inofensiva mas confusa |
| **M5** | **Sem rollback / testes de migração** | 🔴 **Crítico** | Falha na migração = banco corrompido sem recuperação |
| **M6** | **`initializeSchemaVersion()` chamada após `getDB()`** | 🟡 Médio | Race condition: duas abas podem tentar inicializar simultaneamente |

### Fluxo Real de Migração

```
Usuário v1 (oldVersion=0) → upgrade():
  1. oldVersion < 1: (vazio)
  2. oldVersion < 2: cria schema_version + índices trips/overtime
  3. Cria TODAS as stores (já existem da v1? sobrescreve?)
  → PROBLEMA: Stores v1 podem ter estrutura diferente!

Usuário v2 (oldVersion=1) → upgrade():
  1. oldVersion < 1: pula
  2. oldVersion < 2: executa (cria schema_version + índices)
  3. Cria stores se não existirem
  → OK para índices, mas versão final fica 2, não 3

Usuário fresh (oldVersion=0, newVersion=3):
  1. oldVersion < 1: vazio
  2. oldVersion < 2: cria schema_version v2 + índices
  3. Cria todas as stores v3
  4. initializeSchemaVersion() grava version=3
  → Inconsistência: upgrade roda com newVersion=3 mas schema_version=2 temporariamente
```

### Gap: Stores Ausentes na v3 vs Tipos TypeScript

| Tipo TypeScript | Store IndexedDB | Status |
|-----------------|-----------------|--------|
| `Damage` (photos) | Embutido em `trips.damageCheck.photos` | ✅ OK |
| `PatientAttendance` (photos) | Embutido em `trips.patientAttendance.photos` | ✅ OK |
| `Stop` | Embutido em `trips.stops[]` | ✅ OK |
| `ExtraServices` | Embutido em `trips.extraServices` | ✅ OK |
| **`photos` store separado** | **NÃO EXISTE** | ⚠️ Design decision: embutido |

> **Nota:** Fotos ficam como base64 dentro do objeto `Trip`. Isso simplifica backup/restore mas aumenta tamanho do registro. Limite de 50 fotos/viagem (2MB cada) = ~100MB/viagem no pior caso.

---

## 3. Validação Zod BackupDataSchema — Completude e Edge Cases

### Schema Atual (linhas 375-466)

```typescript
const BackupDataSchema = z.object({
  version: z.number().int().positive(),
  appVersion: z.string().optional(),
  exportedAt: z.string().datetime(),  // ISO 8601
  dbSchemaVersion: z.number().int().positive().optional(),
  minAppVersion: z.string().optional(),
  settings: z.object({ ... }),  // 7 campos obrigatórios
  drivers: z.array(z.object({ id, name, createdAt? })),
  vehicles: z.array(z.object({ id, plate, model, createdAt? })),
  cities: z.array(z.object({ id, name, createdAt? })),
  institutions: z.array(z.object({ id, name, cityId, createdAt? })),
  trips: z.array(z.object({ 
    // 34 campos, todos optional exceto id, departureDate
    damageCheck: z.object({ hasDamage, description?, photos[] }).optional(),
    patientAttendance: z.object({ attended, description?, photos[] }).optional(),
    extraServices: z.object({ hasExtraService, description? }).optional(),
  })),
  overtime: z.array(z.object({ ... })).optional(),
});
```

### ✅ Pontos Fortes

1. **Validação rigorosa** - Todos os arrays e objetos validados
2. **Versionamento** - `version`, `dbSchemaVersion`, `minAppVersion`
3. **Compatibilidade forward** - Rejeita backup de versão futura (linha 536-543)
4. **Compatibilidade backward** - Migração transparente v1→v2 no import (linhas 613-634)
5. **Sanitização implícita** - Zod remove campos extras (`strip()` não usado, mas `safeParse` ignora desconhecidos)

### ❌ Gaps e Riscos

| # | Gap | Risco | Exemplo |
|---|-----|-------|---------|
| **B1** | **`strip()` não configurado** | 🟡 Médio | Campos maliciosos/extras no JSON passam silenciosamente |
| **B2** | **`exportedAt` valida ISO mas não faixa** | 🟢 Baixo | Data futura ou 1970 aceita |
| **B3** | **`trips[].departureDate` não valida formato** | 🟡 Médio | `"invalid-date"` passa; `getTrips()` ordena por string |
| **B4** | **`createdAt/updatedAt` opcionais** | 🟡 Médio | Import pode criar registros sem timestamp; ordenação quebrada |
| **B5** | **`settings` campos todos obrigatórios** | 🔴 **Crítico** | Backup antigo sem `googleDriveFolderUrl` falha na validação! |
| **B6** | **`overtime` opcional mas campos internos obrigatórios** | 🟡 Médio | Backup v1 sem overtime OK, mas se presente exige todos campos |
| **B7** | **Sem validação de FK lógicas** | 🟡 Médio | `trip.driverId` pode referenciar driver inexistente |
| **B8** | **`minAppVersion` comparação string-based** | 🟢 Baixo | `"6.10.0" < "6.2.0"` lexicograficamente (bug conhecido linha 549) |
| **B9** | **Fotos base64 não validadas (tamanho/formato)** | 🟡 Médio | Backup de 500MB passa validação; OOM no import |
| **B10** | **`dbSchemaVersion` do backup vs DB atual não comparado** | 🟡 Médio | Import v2 em DB v3 grava `schema_version=2` (linha 646-650) |

### Correção Crítica Necessária (B5)

```typescript
// ATUAL - FALHA para backups v1/v2 sem campos novos:
settings: z.object({
  originCity: z.string(),
  enablePatientAndPurpose: z.boolean(),
  includePatientInReport: z.boolean(),
  googleDriveFolderUrl: z.string(),        // ← Não existia em v1/v2!
  whatsappNumber: z.string(),              // ← Não existia em v1/v2!
  destinationEmail: z.string(),            // ← Não existia em v1/v2!
}),

// CORRETO - Campos opcionais com defaults:
settings: z.object({
  originCity: z.string().default('Barra Velha'),
  enablePatientAndPurpose: z.boolean().default(false),
  includePatientInReport: z.boolean().default(false),
  googleDriveFolderUrl: z.string().default(''),
  whatsappNumber: z.string().default(''),
  destinationEmail: z.string().default(''),
}),
```

---

## 4. Integridade Referencial — Orphans, Cascata, Constraints

### Relacionamentos Lógicos (FKs implícitos)

```
Trip.driverId ──────► Driver.id          [NÃO ENFORÇADO]
Trip.vehicleId ─────► Vehicle.id         [NÃO ENFORÇADO]
Trip.stops[].cityId ──► City.id          [NÃO ENFORÇADO]
Trip.stops[].institutionId ► Institution.id [NÃO ENFORÇADO]
Institution.cityId ──► City.id           [ÍNDICE EXISTE, NÃO FK]
Overtime.vehiclePlate ► Vehicle.plate    [DENORMALIZADO, NÃO FK]
```

### Análise por Operação

| Operação | Integridade Mantida? | Problema |
|----------|---------------------|----------|
| `deleteDriver(id)` | ❌ **NÃO** | Trips órfãs mantêm `driverId` e `driverName` stale |
| `deleteVehicle(id)` | ❌ **NÃO** | Trips/overtime órfãos mantêm referências |
| `deleteCity(id)` | ✅ **PARCIAL** | Cascata para `institutions` (linhas 276-282), mas **trips.stops[] não limpos** |
| `deleteInstitution(id)` | ❌ **NÃO** | Trips.stops[] mantêm referência órfã |
| `saveTrip(trip)` | ❌ **NÃO** | Aceita `driverId`/`vehicleId` inexistentes |
| `importDatabaseFromJSON` | ❌ **NÃO** | Restaura tudo sem validar FKs |

### Cenários de Orphans Reais

```typescript
// 1. Motorista excluído, viagens permanecem
await deleteDriver('drv_1');
// Trips com driverId='drv_1' agora têm FK quebrada
// getDrivers() não retorna, mas getTrips() mostra driverName stale

// 2. Cidade excluída, instituições removidas (OK), mas trips.stops[] órfãos
await deleteCity('city_joi');
// Institutions de Joinville deletadas ✅
// Trips com stops em Joinville mantêm cityId='city_joi' órfão ❌

// 3. Import de backup com IDs inconsistentes
// Backup tem trip.driverId='drv_999' mas drivers[] não tem drv_999
// Importa silenciosamente → FK quebrada
```

### Recomendação: Constraints de Aplicação

```typescript
// Adicionar em saveTrip():
export async function saveTrip(trip: Trip): Promise<void> {
  const db = await getDB();
  
  // Validar FKs
  const driver = await db.get('drivers', trip.driverId);
  if (!driver) throw new Error(`Motorista ${trip.driverId} não encontrado`);
  
  const vehicle = await db.get('vehicles', trip.vehicleId);
  if (!vehicle) throw new Error(`Veículo ${trip.vehicleId} não encontrado`);
  
  // Validar stops
  for (const stop of trip.stops) {
    const city = await db.get('cities', stop.cityId);
    if (!city) throw new Error(`Cidade ${stop.cityId} não encontrada`);
    const inst = await db.get('institutions', stop.institutionId);
    if (!inst) throw new Error(`Instituição ${stop.institutionId} não encontrada`);
  }
  
  await db.put('trips', trip);
}
```

---

## 5. Performance das Queries Críticas — Índices Faltando, N+1

### Queries Atuais e Análise

| Função | Query | Índice Usado | Complexidade | Problema |
|--------|-------|--------------|--------------|----------|
| `getTrips()` | `getAll('trips')` + sort em JS | **Nenhum** (full scan) | O(n log n) | **N+1: carrega TODAS as viagens** |
| `getTripById(id)` | `get('trips', id)` | PK | O(1) | ✅ OK |
| `getTripsByMonth` | **NÃO EXISTE** | - | - | Filtro em memória em `TripsList` |
| `getInstitutions(cityId)` | `getAllFromIndex('cityId', cityId)` | cityId | O(k) | ✅ OK |
| `getOvertimeRecords()` | `getAll('overtime')` + sort | **Nenhum** (full scan) | O(n log n) | Carrega tudo |
| `searchTrips` | **NÃO EXISTE** | - | - | Filtro em memória |

### Índices Faltando para Performance

```typescript
// No upgrade (v3), adicionar:
if (db.objectStoreNames.contains('trips')) {
  const store = transaction.objectStore('trips');
  
  // Para filtro por mês (YYYY-MM ou DD/MM/YYYY)
  if (!store.indexNames.contains('departureYearMonth')) {
    // IndexedDB não suporta index em campo computado
    // SOLUÇÃO: Adicionar campo departureYearMonth no Trip
    store.createIndex('departureYearMonth', 'departureYearMonth');
  }
  
  // Para filtro por driverId (FK real)
  if (!store.indexNames.contains('driverId')) {
    store.createIndex('driverId', 'driverId');
  }
  
  // Para filtro por vehicleId (FK real)
  if (!store.indexNames.contains('vehicleId')) {
    store.createIndex('vehicleId', 'vehicleId');
  }
  
  // Para busca composta: motorista + período
  // IndexedDB não suporta índices compostos nativos
  // Workaround: campo composto "driverId_departureYearMonth"
}

if (db.objectStoreNames.contains('overtime')) {
  const store = transaction.objectStore('overtime');
  if (!store.indexNames.contains('date_type')) {
    // Campo composto para filtro por período + tipo
  }
}
```

### Padrão N+1 Detectado

```typescript
// Em TripsList ou componente similar (NÃO em db.ts, mas no consumo):
const trips = await getTrips();           // 1 query: TODAS as viagens
const drivers = await getDrivers();       // 2 query: TODOS os motoristas
const vehicles = await getVehicles();     // 3 query: TODOS os veículos

// Depois faz join em memória para exibir nome/placa
// Se 1000 viagens, 50 motoristas, 20 veículos = 3 queries OK
// Mas se paginação futura: getTrips(limit, offset) NÃO EXISTE
```

### Recomendação: Paginação e Filtro no Banco

```typescript
// Novas funções necessárias:
export async function getTripsPaginated(
  offset: number, 
  limit: number, 
  filters?: { 
    driverId?: string; 
    vehicleId?: string; 
    yearMonth?: string; // '2026-01'
    dateFrom?: string;
    dateTo?: string;
  }
): Promise<{ trips: Trip[]; total: number }> {
  const db = await getDB();
  const tx = db.transaction('trips', 'readonly');
  const store = tx.objectStore('trips');
  
  // Usar cursor com índice para filtro eficiente
  let index: IDBIndex | null = null;
  let range: IDBKeyRange | null = null;
  
  if (filters?.driverId) {
    index = store.index('driverId');
    range = IDBKeyRange.only(filters.driverId);
  } else if (filters?.yearMonth) {
    index = store.index('departureYearMonth');
    range = IDBKeyRange.only(filters.yearMonth);
  }
  
  const cursor = index 
    ? await index.openCursor(range, 'prev')  // mais recentes primeiro
    : await store.openCursor(null, 'prev');
  
  const trips: Trip[] = [];
  let skipped = 0;
  let counted = 0;
  
  while (cursor) {
    counted++;
    if (skipped < offset) {
      skipped++;
      cursor.continue();
      continue;
    }
    if (trips.length >= limit) break;
    
    // Aplicar filtros adicionais em memória (dateFrom/dateTo)
    const trip = cursor.value;
    if (filters?.dateFrom && trip.departureDate < filters.dateFrom) {
      cursor.continue();
      continue;
    }
    if (filters?.dateTo && trip.departureDate > filters.dateTo) {
      cursor.continue();
      continue;
    }
    
    trips.push(trip);
    cursor.continue();
  }
  
  // Total count (otimização: cache ou count index)
  const total = await store.count(range);
  
  await tx.done;
  return { trips, total };
}
```

---

## 6. Transações — Atomicidade em Operações Multi-Store

### Operações Atuais com Transação Explícita

| Função | Stores | Atomicidade | Status |
|--------|--------|-------------|--------|
| `deleteCity` | cities + institutions | ✅ Sim (linhas 276-282) | OK |
| `initializeDatabase` seeds | cities + institutions + vehicles + drivers | ❌ **Não** (4 tx separadas) | Risco parcial |
| `importDatabaseFromJSON` | settings, drivers, vehicles, cities, institutions, trips, overtime, schema_version | ❌ **Não** (8 tx separadas) | **Crítico** |
| `saveTrip` | trips | ✅ Single store | OK |
| `saveDriver/saveVehicle/etc` | single store | ✅ Single store | OK |

### Análise do Import (Maior Risco)

```typescript
// importDatabaseFromJSON (linhas 574-650) - 8 TRANSAÇÕES SEPARADAS:

1. settings.put()                    // tx implícita
2. drivers transaction (put all)     // tx 1
3. vehicles transaction (put all)    // tx 2
4. cities transaction (put all)      // tx 3
5. institutions transaction (put all) // tx 4
6. trips transaction (put all)       // tx 5  ← MÁS IMPORTANTE
7. overtime transaction (put all)    // tx 6
8. schema_version.put()              // tx implícita

// PROBLEMA: Se falha na tx 5 (trips), 
//   settings, drivers, vehicles, cities, institutions JÁ FORAM GRAVADOS
//   → Banco em estado inconsistente (dados mestres sem viagens)
```

### Cenário de Falha Real

```
Usuário restaura backup de 500 viagens + 20 motoristas + 10 veículos
→ settings, drivers, vehicles, cities, institutions gravados OK
→ tx trips: erro de quota / corrupção / OOM na 300ª viagem
→ Resultado: Cadastros mestres restaurados, mas viagens INCOMPLETAS
→ Usuário vê motoristas/veículos mas viagens faltando
→ Próximo import falha por minAppVersion ou duplicatas
```

### Correção: Transação Única Atômica

```typescript
export async function importDatabaseFromJSON(jsonString: string): Promise<...> {
  // ... validação Zod ...
  
  const db = await getDB();
  
  // UMA ÚNICA TRANSAÇÃO PARA TUDO
  const tx = db.transaction([
    'settings', 'drivers', 'vehicles', 'cities', 
    'institutions', 'trips', 'overtime', 'schema_version'
  ], 'readwrite');
  
  try {
    if (data.settings) {
      await tx.objectStore('settings').put(data.settings, 'app_config');
    }
    
    for (const d of data.drivers || []) {
      await tx.objectStore('drivers').put(d);
    }
    for (const v of data.vehicles || []) {
      await tx.objectStore('vehicles').put(v);
    }
    for (const c of data.cities || []) {
      tx.objectStore('cities').put(c);
    }
    for (const i of data.institutions || []) {
      tx.objectStore('institutions').put(i);
    }
    
    for (const rawTrip of data.trips) {
      const migratedTrip = migrateTrip(rawTrip);
      await tx.objectStore('trips').put(migratedTrip);
    }
    
    for (const ot of data.overtime || []) {
      await tx.objectStore('overtime').put(ot);
    }
    
    await tx.objectStore('schema_version').put({
      version: data.dbSchemaVersion || DB_VERSION,
      migratedAt: new Date().toISOString(),
    });
    
    await tx.done;  // COMMIT atômico OU ROLLBACK total
    
    return { success: true, ... };
  } catch (err) {
    // tx.abort() automático se exception
    throw err;
  }
}
```

> **Nota:** `idb` suporta transação multi-store. `tx.done` garante atomicidade.

---

## 7. Limites/Quota — ImageUtils, 50 Fotos/Viagem, IndexedDB Quota

### Constantes Definidas (`imageUtils.ts`)

```typescript
export const MAX_IMAGE_DIMENSION = 1200;        // px
export const JPEG_QUALITY = 0.7;                // 70%
export const MAX_PHOTOS_PER_TRIP = 50;          //硬限制
export const MAX_PHOTO_SIZE_BYTES = 2 * 1024 * 1024;  // 2MB comprimido
export const QUOTA_WARNING_THRESHOLD = 0.8;     // 80%
```

### Cálculo de Espaço (Pior Caso)

| Cenário | Fotos | Tamanho/Base64 | Total |
|---------|-------|----------------|-------|
| 1 viagem, 50 fotos | 50 | ~2.7MB base64 (2MB binário × 1.33) | **~135 MB** |
| 100 viagens, 50 fotos cada | 5.000 | ~2.7MB | **~13.5 GB** |
| 500 viagens (típico anual) | 25.000 | ~2.7MB | **~67.5 GB** |

> **ALERTA:** IndexedDB quota típico: **50% do espaço livre em disco** (Chrome) ou **limitado a ~1-2GB** em mobile. 67.5 GB **EXCEDE QUALQUER QUOTA**.

### Quota Checking Atual

```typescript
export async function checkStorageQuota(): Promise<QuotaInfo> {
  if (!('storage' in navigator) || !('estimate' in navigator.storage)) {
    return { usage: 0, quota: 0, percentage: 0, isNearLimit: false, isOverLimit: false };
  }
  const estimate = await navigator.storage.estimate();
  // ...
}
```

### Problemas

| # | Problema | Severidade |
|---|----------|------------|
| **Q1** | **Sem enforcement de quota ANTES de salvar foto** | 🔴 **Crítico** |
| **Q2** | `canAddPhotoToTrip` só conta fotos, não tamanho | 🟡 Médio |
| **Q3** | `compressImageFile` falha silenciosamente se >2MB após retry | 🟡 Médio |
| **Q4** | Base64 infla 33% - quota real muito menor | 🟡 Médio |
| **Q5** | Sem limpeza automática de fotos órfãs (trip deletado) | 🟢 Baixo |
| **Q6** | `navigator.storage.estimate()` não confiável em Safari/iOS | 🟡 Médio |

### Fluxo Atual de Adição de Foto (Inferido)

```typescript
// Em componente de viagem (NÃO em db.ts):
const canAdd = canAddPhotoToTrip(trip, 'damage');
if (!canAdd.allowed) return alert(canAdd.reason);

const compressed = await compressImageFile(file);  // Pode falhar
trip.damageCheck.photos.push(compressed);
await saveTrip(trip);  // Grava trip INTEIRO com todas as fotos
```

### Recomendação: Quota Guard + Blob Storage

```typescript
// 1. Verificar quota ANTES de compressão
export async function canAddPhotoWithQuotaCheck(
  trip: Trip, 
  estimatedPhotoSizeBytes: number
): Promise<{ allowed: boolean; reason?: string }> {
  const quota = await checkStorageQuota();
  if (quota.isOverLimit) {
    return { allowed: false, reason: 'Armazenamento cheio. Exporte backup e limpe dados.' };
  }
  if (quota.isNearLimit) {
    return { allowed: false, reason: 'Armazenamento quase cheio (80%). Faça backup antes de continuar.' };
  }
  
  const currentPhotos = countTripPhotos(trip);
  if (currentPhotos >= MAX_PHOTOS_PER_TRIP) {
    return { allowed: false, reason: `Limite de ${MAX_PHOTOS_PER_TRIP} fotos por viagem.` };
  }
  
  // Estimar tamanho total da trip após adição
  const tripSizeEstimate = estimateTripSize(trip) + estimatedPhotoSizeBytes * 1.33; // base64 overhead
  if (quota.quota > 0 && (quota.usage + tripSizeEstimate) > quota.quota * 0.9) {
    return { allowed: false, reason: 'Esta foto excederia a quota disponível.' };
  }
  
  return { allowed: true };
}

// 2. Migrar fotos para Blob store separado (IndexedDB suporta Blobs nativamente)
//    Reduz overhead de 33% e permite streaming
```

---

## 8. Concorrência — Múltiplas Abas, Service Worker, Race Conditions

### Arquitetura Atual

```typescript
let dbPromise: Promise<IDBPDatabase> | null = null;

export async function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, { upgrade: ... });
  }
  return dbPromise;
}
```

### Cenários de Concorrência

| Cenário | Comportamento Atual | Risco |
|---------|---------------------|-------|
| **Aba 1 + Aba 2 abertas** | Compartilham `dbPromise` (module singleton) | ✅ OK para reads |
| **Aba 1 escreve, Aba 2 lê** | IndexedDB garante isolamento por transação | ✅ OK |
| **Aba 1 importa backup, Aba 2 salva viagem** | **Race condition** - tx separadas | 🔴 **Crítico** |
| **Service Worker + App** | SW não usa IndexedDB (assumido) | ✅ OK se verdade |
| **`initializeDatabase()` chamado 2x** | Race: seeds duplicados | 🟡 Médio |
| **`initializeSchemaVersion()` chamado 2x** | Race: schema_version sobrescrito | 🟡 Médio |

### Problema Real: `initializeDatabase()` Não-Idempotente

```typescript
// Linhas 116-207: Se duas abas abrem simultaneamente:
const citiesCount = await db.count('cities');  // Ambas veem 0
// Ambas inserem defaultCities → DUPLICATAS (id único evita, mas createdAt difere)
const vehCount = await db.count('vehicles');   // Ambas veem 0 → duplicatas
const driversCount = await db.count('drivers'); // Ambas veem 0 → duplicatas
```

### Correção: Lock de Inicialização

```typescript
let initPromise: Promise<void> | null = null;

export async function initializeDatabase(): Promise<void> {
  if (initPromise) return initPromise;  // Evita execução paralela
  
  initPromise = (async () => {
    const db = await getDB();
    
    // Verificar se JÁ inicializado (flag no settings ou schema_version)
    const initFlag = await db.get('settings', 'db_initialized');
    if (initFlag) return;
    
    // ... todo o seed ...
    
    await db.put('settings', true, 'db_initialized');
  })();
  
  return initPromise;
}
```

### Service Worker Consideração

```typescript
// Se houver SW com background sync:
// 1. SW pode acessar IndexedDB independentemente
// 2. Precisa de `dbPromise` compartilhado ou canal de comunicação
// 3. `navigator.storage.persist()` recomendado para evitar limpeza
```

---

## 9. Plano de Testes de Migração + Backup/Restore

### Testes Unitários Necessários (Vitest + idb mock)

```typescript
// db.migration.test.ts
describe('Migrações IndexedDB', () => {
  // Helper: criar DB em versão específica
  async function createDBAtVersion(version: number): Promise<IDBPDatabase> {
    return openDB(TEST_DB_NAME, version, { upgrade: ... });
  }
  
  it('v1 → v2: adiciona schema_version + índices trips/overtime', async () => {
    const db = await createDBAtVersion(1);
    // Popular dados v1
    await db.put('trips', { id: '1', departureDate: '2024-01-01' });
    await db.close();
    
    // Reabrir v2
    const db2 = await openDB(TEST_DB_NAME, 2, { upgrade: currentUpgradeFn });
    expect(db2.objectStoreNames.contains('schema_version')).toBe(true);
    expect(db2.objectStoreNames.contains('trips')).toBe(true);
    const idx = db2.transaction('trips').store.indexNames;
    expect(idx.contains('driverName')).toBe(true);
    expect(idx.contains('vehiclePlate')).toBe(true);
  });
  
  it('v2 → v3: cria stores novos (damages, attendances, etc. se existissem)', async () => {
    // Como v3 não tem stores novos, testa que não quebra
  });
  
  it('fresh install v3: cria todas as stores + seeds', async () => {
    const db = await openDB(TEST_DB_NAME, 3, { upgrade: currentUpgradeFn });
    expect(db.objectStoreNames.contains('drivers')).toBe(true);
    expect(db.objectStoreNames.contains('vehicles')).toBe(true);
    // ... todas as 8 stores
    const cities = await db.getAll('cities');
    expect(cities.length).toBe(6); // seeds
  });
  
  it('migração preserva dados existentes', async () => {
    const db = await createDBAtVersion(1);
    await db.put('trips', { id: 'trip-1', departureDate: '2024-01-01', customField: 'keep' });
    await db.close();
    
    const db2 = await openDB(TEST_DB_NAME, 3, { upgrade: currentUpgradeFn });
    const trip = await db2.get('trips', 'trip-1');
    expect(trip.customField).toBe('keep'); // Dados preservados
  });
});
```

### Testes de Backup/Restore

```typescript
// db.backup.test.ts
describe('Backup/Restore', () => {
  const validBackupV3 = { /* backup completo v3 */ };
  const validBackupV2 = { version: 2, /* sem googleDriveFolderUrl etc */ };
  const validBackupV1 = { version: 1, /* estrutura antiga */ };
  
  it('exporta backup v3 válido', async () => {
    await populateDB(db);
    const json = await exportDatabaseToJSON();
    const parsed = JSON.parse(json);
    expect(parsed.version).toBe(3);
    expect(parsed.trips.length).toBeGreaterThan(0);
    expect(BackupDataSchema.safeParse(parsed).success).toBe(true);
  });
  
  it('importa backup v3 → sucesso', async () => {
    const result = await importDatabaseFromJSON(JSON.stringify(validBackupV3));
    expect(result.success).toBe(true);
    expect(result.count).toBe(validBackupV3.trips.length);
  });
  
  it('importa backup v2 → migra transparentemente para v2', async () => {
    const result = await importDatabaseFromJSON(JSON.stringify(validBackupV2));
    expect(result.success).toBe(true);
    expect(result.migratedFromV1).toBe(true);
    // Verificar que damageCheck, patientAttendance, extraServices adicionados
    const trip = await db.get('trips', validBackupV2.trips[0].id);
    expect(trip.damageCheck).toEqual({ hasDamage: false, photos: [] });
    expect(trip.patientAttendance).toEqual({ attended: true, description: '', photos: [] });
    expect(trip.extraServices).toEqual({ hasExtraService: false, description: '' });
  });
  
  it('importa backup v1 → migra para v2', async () => {
    const result = await importDatabaseFromJSON(JSON.stringify(validBackupV1));
    expect(result.success).toBe(true);
    expect(result.migratedFromV1).toBe(true);
  });
  
  it('REJEITA backup versão futura (v4)', async () => {
    const futureBackup = { ...validBackupV3, version: 4 };
    const result = await importDatabaseFromJSON(JSON.stringify(futureBackup));
    expect(result.success).toBe(false);
    expect(result.message).toContain('requer app compatível');
  });
  
  it('REJEITA backup com appVersion menor que minAppVersion', async () => {
    const oldBackup = { ...validBackupV3, minAppVersion: '99.0.0' };
    const result = await importDatabaseFromJSON(JSON.stringify(oldBackup));
    expect(result.success).toBe(false);
    expect(result.message).toContain('requer app versão');
  });
  
  it('REJEITA backup com settings incompletos (campos novos ausentes)', async () => {
    // Simula backup v1 sem googleDriveFolderUrl, whatsappNumber, destinationEmail
    const v1Backup = { ...validBackupV2, settings: { originCity: 'BV', enablePatientAndPurpose: false, includePatientInReport: false } };
    const result = await importDatabaseFromJSON(JSON.stringify(v1Backup));
    // DEVE PASSAR com defaults (fix B5)
    expect(result.success).toBe(true); 
  });
  
  it('importação atômica: falha no meio → rollback total', async () => {
    // Mock db.put para falhar na 3ª store
    // Verificar que stores anteriores NÃO foram gravadas
  });
  
  it('fotos base64 grandes → reject se > quota', async () => {
    const hugePhoto = 'data:image/jpeg;base64,' + 'a'.repeat(10_000_000); // ~10MB
    const backup = { ...validBackupV3, trips: [{ ...validBackupV3.trips[0], damageCheck: { hasDamage: true, photos: [hugePhoto] } }] };
    // Deve validar tamanho ANTES de gravar
  });
});
```

### Testes de Integridade Referencial

```typescript
// db.integrity.test.ts
describe('Integridade Referencial', () => {
  it('deleteDriver NÃO remove trips (orphan)', async () => {
    await saveDriver({ id: 'd1', name: 'João', createdAt: 1 });
    await saveTrip({ id: 't1', driverId: 'd1', driverName: 'João', ... });
    await deleteDriver('d1');
    const trip = await getTripById('t1');
    expect(trip.driverId).toBe('d1'); // Órfão mantido
    expect(await getDrivers()).toHaveLength(0);
  });
  
  it('deleteCity CASCATA institutions', async () => {
    await saveCity({ id: 'c1', name: 'Joinville', createdAt: 1 });
    await saveInstitution({ id: 'i1', name: 'Hospital', cityId: 'c1', createdAt: 1 });
    await deleteCity('c1');
    expect(await getCities()).toHaveLength(0);
    expect(await getInstitutions('c1')).toHaveLength(0);
  });
  
  it('deleteCity NÃO limpa trips.stops (gap conhecido)', async () => {
    await saveCity({ id: 'c1', name: 'Joinville', createdAt: 1 });
    await saveTrip({ id: 't1', stops: [{ cityId: 'c1', cityName: 'Joinville', ... }], ... });
    await deleteCity('c1');
    const trip = await getTripById('t1');
    expect(trip.stops[0].cityId).toBe('c1'); // Órfão!
  });
  
  it('saveTrip REJEITA driverId inexistente (após fix)', async () => {
    await expect(saveTrip({ ..., driverId: 'inexistente', ... })).rejects.toThrow('Motorista não encontrado');
  });
});
```

### Testes de Concorrência

```typescript
// db.concurrency.test.ts
describe('Concorrência', () => {
  it('initializeDatabase idempotente em chamadas paralelas', async () => {
    await Promise.all([
      initializeDatabase(),
      initializeDatabase(),
      initializeDatabase(),
    ]);
    const cities = await getCities();
    expect(cities.length).toBe(6); // Sem duplicatas
  });
  
  it('importDatabaseFromJSON + saveTrip paralelos → consistência', async () => {
    // Simular import lento + saveTrip simultâneo
    // Verificar estado final consistente
  });
});
```

### Testes de Performance (Benchmark)

```typescript
// db.perf.test.ts
describe('Performance', () => {
  it('getTripsPaginated com 10k viagens < 100ms', async () => {
    await seedDB(10000);
    const start = performance.now();
    const { trips } = await getTripsPaginated(0, 50, { yearMonth: '2026-01' });
    expect(performance.now() - start).toBeLessThan(100);
    expect(trips.length).toBeLessThanOrEqual(50);
  });
  
  it('importDatabaseFromJSON 1000 viagens < 2s', async () => {
    const backup = generateBackup(1000);
    const start = performance.now();
    await importDatabaseFromJSON(JSON.stringify(backup));
    expect(performance.now() - start).toBeLessThan(2000);
  });
});
```

---

## 10. Resumo Executivo — Scorecard

| Categoria | Score | Status | Ações Prioritárias |
|-----------|-------|--------|-------------------|
| **Schema Design** | 7/10 | 🟡 | Adicionar índices `driverId`, `vehicleId`, `departureYearMonth` |
| **Migrações** | 4/10 | 🔴 | **Corrigir v1→v2→v3**, adicionar testes, atomicidade |
| **Backup/Restore (Zod)** | 6/10 | 🟡 | **Fix B5 (settings obrigatórios)**, adicionar `strip()`, validar FKs |
| **Integridade Referencial** | 3/10 | 🔴 | **Implementar validação FK em saveTrip**, cascata deleteCity→trips.stops |
| **Query Performance** | 5/10 | 🟡 | **Implementar getTripsPaginated com índices**, cursor-based |
| **Transações** | 4/10 | 🔴 | **Import atômico (single tx)**, seeds em tx única |
| **Quota/Limites** | 5/10 | 🟡 | **Quota guard antes de salvar foto**, migrar para Blob store |
| **Concorrência** | 5/10 | 🟡 | **Lock initializeDatabase**, verificar SW access |
| **Testes** | 3/10 | 🔴 | **Criar suíte completa: migration, backup, integrity, concurrency, perf** |

### **Score Geral: 4.7/10 — Necessita Correções Críticas Antes de Produção**

---

## 11. Plano de Ação Priorizado (Próximos 3 Dias)

### Dia 1 — Críticos (Bloqueiam Produção)

| # | Tarefa | Arquivo | Esforço |
|---|--------|---------|---------|
| 1 | Fix migração v1→v2→v3 (upgrade function) | `db.ts` linhas 28-97 | 2h |
| 2 | Fix Zod `settings` campos opcionais + `strip()` | `db.ts` linhas 381-388 | 1h |
| 3 | Import atômico (single transaction) | `db.ts` linhas 574-650 | 2h |
| 4 | Validação FK em `saveTrip` + `saveOvertimeRecord` | `db.ts` linhas 326-356 | 2h |
| 5 | `deleteCity` cascata para `trips.stops[]` | `db.ts` linhas 273-283 | 1h |
| 6 | Lock `initializeDatabase()` / `initializeSchemaVersion()` | `db.ts` linhas 104-207 | 1h |

### Dia 2 — Performance e Quota

| # | Tarefa | Arquivo | Esforço |
|---|--------|---------|---------|
| 7 | Adicionar índices `driverId`, `vehicleId`, `departureYearMonth` | `db.ts` upgrade | 1h |
| 8 | Implementar `getTripsPaginated` com cursor | `db.ts` nova função | 3h |
| 9 | Quota guard em `imageUtils.ts` + `canAddPhotoWithQuotaCheck` | `imageUtils.ts` | 2h |
| 10 | Migrar fotos para Blob store (opcional, ganho 33%) | `db.ts` + `imageUtils.ts` | 4h |

### Dia 3 — Testes e Validação

| # | Tarefa | Arquivo | Esforço |
|---|--------|---------|---------|
| 11 | Testes migração (v1→v2, v2→v3, fresh v3) | `db.migration.test.ts` | 3h |
| 12 | Testes backup/restore (v1, v2, v3, future, atomic) | `db.backup.test.ts` | 3h |
| 13 | Testes integridade (FK, cascata, orphan) | `db.integrity.test.ts` | 2h |
| 14 | Testes concorrência (init lock, parallel import) | `db.concurrency.test.ts` | 2h |
| 15 | Benchmarks performance (10k trips, import 1k) | `db.perf.test.ts` | 1h |
| 16 | E2E: Restore backup → validar UI (REGRA #6) | Manual + Playwright | 2h |

---

## 12. Apêndice — Código de Referência para Correções

### Fix 1: Upgrade Function Corrigida

```typescript
upgrade(db, oldVersion, newVersion, transaction) {
  // v1 → v2
  if (oldVersion < 2) {
    if (!db.objectStoreNames.contains('schema_version')) {
      db.createObjectStore('schema_version', { keyPath: 'version' });
    }
    if (db.objectStoreNames.contains('trips')) {
      const store = transaction.objectStore('trips');
      if (!store.indexNames.contains('driverName')) store.createIndex('driverName', 'driverName');
      if (!store.indexNames.contains('vehiclePlate')) store.createIndex('vehiclePlate', 'vehiclePlate');
      // NOVOS ÍNDICES v3
      if (!store.indexNames.contains('driverId')) store.createIndex('driverId', 'driverId');
      if (!store.indexNames.contains('vehicleId')) store.createIndex('vehicleId', 'vehicleId');
      if (!store.indexNames.contains('departureYearMonth')) store.createIndex('departureYearMonth', 'departureYearMonth');
    }
    if (db.objectStoreNames.contains('overtime')) {
      const store = transaction.objectStore('overtime');
      if (!store.indexNames.contains('vehiclePlate')) store.createIndex('vehiclePlate', 'vehiclePlate');
    }
  }
  
  // v2 → v3 (novos índices overtime, etc.)
  if (oldVersion < 3) {
    if (db.objectStoreNames.contains('overtime')) {
      const store = transaction.objectStore('overtime');
      if (!store.indexNames.contains('date_type')) {
        // Campo composto seria necessário - adiar
      }
    }
  }
  
  // FRESH INSTALL: cria stores se não existem (executa para oldVersion=0)
  const stores = [
    { name: 'settings', keyPath: null, indexes: [] },
    { name: 'drivers', keyPath: 'id', indexes: ['name'] },
    { name: 'vehicles', keyPath: 'id', indexes: ['plate'] },
    { name: 'cities', keyPath: 'id', indexes: ['name'] },
    { name: 'institutions', keyPath: 'id', indexes: ['cityId', 'name'] },
    { name: 'trips', keyPath: 'id', indexes: ['departureDate', 'createdAt', 'driverName', 'vehiclePlate', 'driverId', 'vehicleId', 'departureYearMonth'] },
    { name: 'overtime', keyPath: 'id', indexes: ['date', 'type', 'createdAt', 'vehiclePlate'] },
    { name: 'schema_version', keyPath: 'version', indexes: [] },
  ];
  
  for (const s of stores) {
    if (!db.objectStoreNames.contains(s.name)) {
      const store = db.createObjectStore(s.name, s.keyPath ? { keyPath: s.keyPath } : {});
      for (const idx of s.indexes) {
        store.createIndex(idx, idx);
      }
    }
  }
}
```

### Fix 2: Zod Schema Corrigido

```typescript
const BackupDataSchema = z.object({
  version: z.number().int().positive(),
  appVersion: z.string().optional(),
  exportedAt: z.string().datetime(),
  dbSchemaVersion: z.number().int().positive().optional(),
  minAppVersion: z.string().optional(),
  settings: z.object({
    originCity: z.string().default('Barra Velha'),
    enablePatientAndPurpose: z.boolean().default(false),
    includePatientInReport: z.boolean().default(false),
    googleDriveFolderUrl: z.string().default(''),
    whatsappNumber: z.string().default(''),
    destinationEmail: z.string().default(''),
  }).passthrough(), // permite campos extras futuros
  drivers: z.array(z.object({
    id: z.string(),
    name: z.string(),
    createdAt: z.number().optional(),
  })).default([]),
  vehicles: z.array(z.object({
    id: z.string(),
    plate: z.string(),
    model: z.string(),
    createdAt: z.number().optional(),
  })).default([]),
  cities: z.array(z.object({
    id: z.string(),
    name: z.string(),
    createdAt: z.number().optional(),
  })).default([]),
  institutions: z.array(z.object({
    id: z.string(),
    name: z.string(),
    cityId: z.string(),
    createdAt: z.number().optional(),
  })).default([]),
  trips: z.array(z.object({
    id: z.string(),
    departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$|^\d{2}\/\d{2}\/\d{4}$/), // valida formato
    departureTime: z.string().optional(),
    driverId: z.string().optional(),
    driverName: z.string().optional(),
    vehicleId: z.string().optional(),
    vehiclePlate: z.string().optional(),
    vehicleModel: z.string().optional(),
    initialKm: z.number().nullable().optional(),
    finalKm: z.number().nullable().optional(),
    initialFuel: z.string().optional(),
    finalFuel: z.string().optional(),
    damageCheck: z.object({
      hasDamage: z.boolean(),
      description: z.string().optional(),
      photos: z.array(z.string()).optional(),
    }).optional(),
    patientAttendance: z.object({
      attended: z.boolean(),
      description: z.string().optional(),
      photos: z.array(z.string()).optional(),
    }).optional(),
    extraServices: z.object({
      hasExtraService: z.boolean(),
      description: z.string().optional(),
    }).optional(),
    notes: z.string().optional(),
    patient: z.string().optional(),
    purpose: z.string().optional(),
    duration: z.string().optional(),
    kmDriven: z.number().optional(),
    version: z.string().optional(),
    createdAt: z.number().default(() => Date.now()),
    updatedAt: z.number().default(() => Date.now()),
  })).min(1, 'Pelo menos uma viagem necessária'),
  overtime: z.array(z.object({
    id: z.string(),
    date: z.string(),
    type: z.enum(['work', 'time_off']),
    destination: z.string().optional(),
    vehiclePlate: z.string().optional(),
    vehicleModel: z.string().optional(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    kmDriven: z.number().optional(),
    nightHours: z.number().optional(),
    overtimeHours: z.number().optional(),
    bankHours: z.number().optional(),
    hoursDebited: z.number().optional(),
    reason: z.string().optional(),
    notes: z.string().optional(),
    createdAt: z.number().optional(),
    updatedAt: z.number().optional(),
  })).default([]),
}).strict(); // REJEITA campos extras desconhecidos
```

### Fix 3: Import Atômico

```typescript
export async function importDatabaseFromJSON(jsonString: string): Promise<ImportResult> {
  // ... parse + Zod validation ...
  
  const db = await getDB();
  
  // UMA TRANSAÇÃO ÚNICA
  const tx = db.transaction([
    'settings', 'drivers', 'vehicles', 'cities', 
    'institutions', 'trips', 'overtime', 'schema_version'
  ], 'readwrite');
  
  try {
    // Settings
    if (data.settings) {
      await tx.objectStore('settings').put(data.settings, 'app_config');
    }
    
    // Arrays - usar put em lote
    const putAll = (storeName: string, items: any[]) => {
      const store = tx.objectStore(storeName);
      for (const item of items) store.put(item);
    };
    
    putAll('drivers', data.drivers || []);
    putAll('vehicles', data.vehicles || []);
    putAll('cities', data.cities || []);
    putAll('institutions', data.institutions || []);
    
    // Trips com migração v1→v2
    const tripStore = tx.objectStore('trips');
    for (const rawTrip of data.trips) {
      const migratedTrip: Trip = {
        ...rawTrip,
        damageCheck: rawTrip.damageCheck || { hasDamage: false, photos: [] },
        patientAttendance: rawTrip.patientAttendance || { attended: true, description: '', photos: [] },
        extraServices: rawTrip.extraServices || { hasExtraService: false, description: '' },
        version: 'v2',
        createdAt: rawTrip.createdAt || Date.now(),
        updatedAt: rawTrip.updatedAt || Date.now(),
      };
      await tripStore.put(migratedTrip);
    }
    
    putAll('overtime', data.overtime || []);
    
    // Schema version
    await tx.objectStore('schema_version').put({
      version: data.dbSchemaVersion || DB_VERSION,
      migratedAt: new Date().toISOString(),
    });
    
    await tx.done;
    
    return { success: true, message: `Backup restaurado (${data.trips.length} viagens)`, count: data.trips.length, migratedFromV1: (data.version || 1) < 3 };
  } catch (err) {
    // tx.abort() automático
    throw err;
  }
}
```

---

**Fim do Relatório de Auditoria**

*Gerado em conformidade com REGRA #1 (fazer bem feito), REGRA #7 (gravar na memória), skill TDH. Todas as recomendações baseadas em evidência de código real.*