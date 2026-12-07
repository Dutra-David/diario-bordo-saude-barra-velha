# Relatório de Análise de Performance — Diário de Bordo Saúde Barra Velha v6

**Data:** 02/12/2026  
**Engenheiro:** Performance Engineer  
**Versão do App:** 1.15.9  
**Build Tool:** Vite 8.3.0 + esbuild

---

## 📊 1. Bundle Analysis — Manual Chunks (vite.config.ts)

### Configuração Declarada (8 chunks)
| Chunk | Módulos Alvo | Tamanho (KB) | Gzipped (KB) |
|-------|--------------|--------------|--------------|
| `react-vendor` | react, react-dom | 233.90 | **74.55** |
| `router-vendor` | react-router-dom | *merged* | *merged* |
| `pdf-vendor` | jspdf, jspdf-autotable | *merged* | *merged* |
| `excel-vendor` | xlsx | *merged* | *merged* |
| `db-vendor` | idb | 3.32 | **1.37** |
| `pdfjs-vendor` | pdfjs-dist | 436.89 | **132.83** |
| `ui-vendor` | lucide-react, motion | *merged* | *merged* |
| `vendor` | demais node_modules | 91.84 | **27.09** |

### Chunks Lazy-Loaded (Code Splitting Real)
| Chunk | Componente | Tamanho (KB) | Gzipped (KB) |
|-------|------------|--------------|--------------|
| `index` | App principal | 43.31 | **11.80** |
| `TripForm` | Formulário de viagem | 45.01 | **9.42** |
| `OvertimeControl` | Horas extras | 35.82 | **7.59** |
| `MonthlyReport` | Relatório mensal | 17.01 | **4.75** |
| `SettingsAndBackup` | Configurações/Backup | 14.90 | **4.21** |
| `Registrations` | Cadastros | 13.25 | **2.73** |
| `PdfViewerModal` | Visualizador PDF | 14.47 | **4.90** |
| `ExportChoiceModal` | Modal exportação | 12.33 | **3.32** |
| `PhotoViewerModal` | Galeria fotos | 4.31 | **1.46** |

### Métricas Críticas
- **Initial Load (gzipped): ~259 KB** ✅ **ABAIXO DO TARGET 500 KB**
  - react-vendor: 74.55 KB
  - pdfjs-vendor: 132.83 KB ⚠️ **CARREGADO ANTECIPADAMENTE**
  - vendor: 27.09 KB
  - index: 11.80 KB
  - CSS: 9.82 KB
  - runtime + db-vendor + fileHandler: ~3.14 KB

- **pdfjs-vendor (132.83 KB gzipped)** é o **maior chunk único** — 51% do initial load
  - **Problema:** PdfViewerModal importa PdfCanvasViewer que importa `pdfjs-dist` **diretamente** (não lazy)
  - MonthlyReport e OvertimeControl importam PdfViewerModal **estaticamente**
  - Quando usuário abre aba "Relatório" ou "Horas Extras", carrega pdfjs-vendor inteiro

---

## ⚡ 2. Code Splitting & Lazy Loading — Análise Real

### Implementação Atual (App.tsx)
```tsx
// ✅ CORRETO — 5 tabs com lazy loading
const TripForm = lazy(() => import('./components/TripForm'));
const MonthlyReport = lazy(() => import('./components/MonthlyReport'));
const Registrations = lazy(() => import('./components/Registrations'));
const SettingsAndBackup = lazy(() => import('./components/SettingsAndBackup'));
const OvertimeControl = lazy(() => import('./components/OvertimeControl'));
```

### Waterfall de Carregamento por Tab

| Tab | Chunks Carregados | Total Gzipped | Tempo Estimado (3G) |
|-----|-------------------|---------------|---------------------|
| **Viagens** (inicial) | index + react-vendor + vendor + db-vendor | ~115 KB | ~1.2s |
| **+ Nova Viagem** | + TripForm | +9 KB | +100ms |
| **Horas Extras** | + OvertimeControl + **pdfjs-vendor** | +140 KB | +1.5s ⚠️ |
| **Relatório** | + MonthlyReport + **pdfjs-vendor** | +138 KB | +1.5s ⚠️ |
| **Cadastros** | + Registrations | +3 KB | +50ms |
| **Ajustes** | + SettingsAndBackup + ExportChoiceModal | +8 KB | +100ms |

### Problemas Identificados
1. **pdfjs-vendor NÃO é lazy de verdade** — carregado quando MonthlyReport/OvertimeControl montam
2. **router-vendor e ui-vendor** foram merged no `vendor` (não chunks separados)
3. **ExportChoiceModal** importado estaticamente em SettingsAndBackup e MonthlyReport
4. **PdfViewerModal** importado estaticamente em 3 componentes (MonthlyReport, OvertimeControl, SettingsAndBackup)

### Recomendação: Lazy Loading Real do pdfjs
```tsx
// Em PdfViewerModal.tsx — separar visualizador Canvas
const PdfCanvasViewer = lazy(() => import('./PdfCanvasViewer'));

// Em MonthlyReport/OvertimeControl — lazy do modal
const PdfViewerModal = lazy(() => import('./PdfViewerModal'));
```

---

## 🗄️ 3. IndexedDB Queries — db.ts Analysis

### Índices Criados (Schema v3)
| Store | Índices | Uso |
|-------|---------|-----|
| `trips` | `departureDate`, `createdAt`, `driverName`, `vehiclePlate` | ✅ Bem indexado |
| `overtime` | `date`, `type`, `createdAt`, `vehiclePlate` | ✅ Bem indexado |
| `institutions` | `cityId`, `name` | ✅ cityId usado em getInstitutions(cityId) |
| `drivers` | `name` | ✅ |
| `vehicles` | `plate` | ✅ |
| `cities` | `name` | ✅ |

### Queries Atuais — Problemas de Performance

```typescript
// ❌ PROBLEMA 1: getAll() SEM paginação — carrega TODAS as viagens na inicialização
export async function getTrips(): Promise<Trip[]> {
  const db = await getDB();
  const list = await db.getAll('trips');  // TODAS as viagens
  return list.sort((a, b) => ...);        // Sort em memória
}

// ❌ PROBLEMA 2: loadAllData() em App.tsx — Promise.all carrega tudo de uma vez
const [loadedSettings, loadedDrivers, loadedVehicles, loadedCities, loadedInsts, loadedTrips] =
  await Promise.all([getSettings(), getDrivers(), getVehicles(), getCities(), getInstitutions(), getTrips()]);

// ⚠️ PROBLEMA 3: N+1 implícito — filtra em JS após buscar tudo
const monthlyTrips = trips.filter(t => extractMonthYear(t.departureDate) === selectedMonth);
```

### Cenários de Carga
| Registros | getTrips() Tempo | Memória (base64 photos) |
|-----------|------------------|-------------------------|
| 100 viagens | ~5-10ms | ~5-15 MB |
| 1.000 viagens | ~50-100ms | ~50-150 MB ⚠️ |
| 5.000 viagens | ~200-500ms | ~250-750 MB 🚨 **CRASH RISCO** |

### Recomendações
1. **Paginação por Cursor** para `getTrips()`:
```typescript
export async function getTripsPaginated(cursor?: number, limit = 50): Promise<{trips: Trip[], nextCursor?: number}> {
  const db = await getDB();
  const tx = db.transaction('trips', 'readonly');
  const store = tx.objectStore('trips');
  const index = store.index('departureDate');
  
  let range: IDBKeyRange | undefined;
  if (cursor) range = IDBKeyRange.upperBound(cursor, true);
  
  const trips: Trip[] = [];
  for await (const cursor of index.iterate(range, 'prev')) {
    trips.push(cursor.value);
    if (trips.length >= limit) break;
  }
  return { trips, nextCursor: trips.length === limit ? trips[trips.length-1].departureDate : undefined };
}
```

2. **Lazy Load de Viagens** — Carregar apenas mês atual no startup, resto sob demanda
3. **Índice Compuesto** para queries frequentes: `['departureDate', 'driverName']`

---

## 🧠 4. Memory Leaks — Análise Detalhada

### TripForm.tsx — Base64 Photos em Estado (CRÍTICO)
```typescript
// Linha 110: fotos de avaria em estado (base64 strings)
const [damagePhotos, setDamagePhotos] = useState<string[]>(initialTrip?.damageCheck?.photos || []);

// Linha 138: fotos de paciente não compareceu
const [patientPhotos, setPatientPhotos] = useState<string[]>(initialTrip?.patientAttendance?.photos || []);

// Cada foto base64 ~100-200 KB → 50 fotos = 5-10 MB APENAS NO ESTADO DO COMPONENTE
```

**Problemas:**
- Fotos mantidas em React state durante edição inteira
- `PhotoGalleryWithViewer` renderiza thumbnails com `src={base64}` → decode em memória
- Sem cleanup ao desmontar (ex: navegar para outra tab sem salvar)
- `StorageQuotaIndicator` roda `setInterval` a cada 30s (linha 184) — **não limpo no unmount**

### MonthlyReport.tsx — Preview de Relatórios Grandes
```typescript
// Linhas 506-631: Renderiza TODAS as viagens do mês sem virtualização
{monthlyTrips.map((trip, idx) => (
  <div key={trip.id} className="...">...</div>  // Cada trip com PhotoGalleryWithViewer!
))}
```
- Para 100 viagens/mês com fotos: **100+ PhotoGalleryWithViewer** montados simultaneamente
- Cada galeria cria `<img src="base64">` → decode browser

### pdf.worker.ts — Nome Enganoso (NÃO É WORKER)
```typescript
// Linha 57: Função síncrona no MAIN THREAD
export function generatePdfBlob(trips, monthLabel, includePatient): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
      // ... autoTable com TODOS os dados
      const blob = doc.output('blob');  // Blocking main thread!
      resolve(blob);
    } catch (err) { reject(err); }
  });
}
```
- **Não usa Web Worker** — bloqueia UI durante geração
- jsPDF + autoTable para 500+ viagens = **2-5 segundos de main thread blocked**

### Vazamentos de Object URL
| Arquivo | Linha | Cleanup? |
|---------|-------|----------|
| `PdfViewerModal.tsx` | 54-63, 67-73 | ✅ `URL.revokeObjectURL` no useEffect cleanup |
| `TripForm.tsx` | `PhotoGalleryWithViewer` | ❌ Thumbnails base64 não revogados |
| `MonthlyReport.tsx` | Preview photos | ❌ Mesmo problema |

### Intervalo Não Limpado — TripForm.tsx:184
```typescript
const interval = setInterval(loadQuota, 30000);
// ❌ FALTA: return () => clearInterval(interval); no useEffect cleanup
```

---

## 🎨 5. Render Performance — Listas Longas

### Componentes com Render de Listas Grandes

| Componente | Lista | Virtualização? | Itens Típicos | Problema |
|------------|-------|----------------|---------------|----------|
| `TripsList` | `filteredTrips` | ❌ Não | 50-500 | Re-render full list on search |
| `MonthlyReport` | `monthlyTrips` | ❌ Não | 20-200 | + PhotoGallery por item |
| `Registrations` | drivers/vehicles/cities/institutions | ❌ Não | 10-100 | OK (pequeno) |
| `OvertimeControl` | `filteredRecords` | ❌ Não | 20-200 | OK |

### Otimizações Ausentes
- ❌ `React.memo` em itens de lista (TripItem, OvertimeItem)
- ❌ `useMemo` para cálculos derivados (já usado em alguns casos)
- ❌ Virtualização (`react-window`, `tanstack-virtual`) para listas > 50 itens
- ❌ `key` estável (usa `trip.id` ✅ mas PhotoGallery keys são index-based)

### Exemplo: TripsList Item Otimizado
```tsx
// Atual: re-renderiza todo item a cada busca
// Recomendado:
const TripItem = React.memo(({trip, onEdit, onDelete}) => (
  <div className="...">{/* render */}</div>
), (prev, next) => prev.trip.id === next.trip.id && prev.trip.updatedAt === next.trip.updatedAt);
```

---

## 📱 6. PWA / Service Worker — Workbox Config

### Configuração Atual (vite.config.ts + vite-plugin-pwa)
```typescript
VitePWA({
  registerType: 'autoUpdate',
  manifest: { ... },
  devOptions: { enabled: true, type: 'module' },
  // ❌ SEM workbox config customizado!
})
```

### Service Worker Gerado (sw.js) — Análise
```javascript
// Apenas precache + NavigationRoute
s.precacheAndRoute([19 entries, 1005 KB], {});
s.cleanupOutdatedCaches();
s.registerRoute(new s.NavigationRoute(s.createHandlerBoundToURL("index.html")));
```

### Gaps Críticos
| Feature | Status | Impacto |
|---------|--------|---------|
| **Runtime Caching** (API, imagens) | ❌ Ausente | Tudo vai para rede |
| **Stale-While-Revalidate** (assets) | ❌ Ausente | Sem cache inteligente |
| **Cache-First** (fonts, icons) | ❌ Ausente | Re-download desnecessário |
| **Network-First** (dados dinâmicos) | ❌ Ausente | Offline não funciona para dados |
| **Background Sync** | ❌ Ausente | Backup offline não sincroniza |
| **Precache Size** | 1005 KB | Alto mas aceitável |

### Recomendação: workbox config completo
```typescript
VitePWA({
  registerType: 'autoUpdate',
  workbox: {
    maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5MB para fotos base64
    runtimeCaching: [
      {
        urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
        handler: 'CacheFirst',
        options: { cacheName: 'google-fonts', expiration: { maxEntries: 20, maxAgeSeconds: 365 * 24 * 60 * 60 } }
      },
      {
        urlPattern: /^https:\/\/unpkg\.com\/pdfjs-dist\/.*/i,
        handler: 'CacheFirst',
        options: { cacheName: 'pdfjs-cdn', expiration: { maxEntries: 10, maxAgeSeconds: 30 * 24 * 60 * 60 } }
      },
      {
        urlPattern: /\.(?:png|jpg|jpeg|svg|webp)$/,
        handler: 'CacheFirst',
        options: { cacheName: 'images', expiration: { maxEntries: 100, maxAgeSeconds: 30 * 24 * 60 * 60 } }
      }
    ]
  }
})
```

---

## 📱 7. Mobile Performance — Android WebView / Capacitor

### Configuração Capacitor
```typescript
// capacitor.config.ts — MÍNIMO
const config: CapacitorConfig = {
  appId: 'com.barrassaude.diario',
  appName: 'Diário Saúde BV',
  webDir: 'dist'  // ✅ Correto
};
```

### Métricas Estimadas (Android WebView Chrome 120+)

| Métrica | Target | Estimado Atual | Status |
|---------|--------|----------------|--------|
| **TTI (Time to Interactive)** | < 3s | ~2.5s (initial) / ~4s (com pdfjs) | ⚠️ Parcial |
| **Bundle JS (gzipped)** | < 500 KB | 259 KB initial | ✅ |
| **RAM Usage (startup)** | < 100 MB | ~80-120 MB | ⚠️ Borderline |
| **RAM Usage (com fotos)** | < 150 MB | 150-400 MB+ | 🚨 **RISCO CRASH** |
| **Startup (cold)** | < 2s | ~1.8s | ✅ |
| **Tab Switch (Relatório)** | < 500ms | ~1.5s (pdfjs load) | ❌ |

### Problemas Mobile Específicos
1. **pdfjs-vendor (132 KB gz)** carrega na thread principal WebView → jank
2. **Base64 photos no IndexedDB** → quota exceeded em dispositivos 4GB RAM
3. **Sem `android:hardwareAccelerated="true"`** no AndroidManifest (padrão true no Capacitor 8)
4. **Sem configuração de WebView** para otimização (cache, mixed content, etc.)

### AndroidManifest.xml Recomendações
```xml
<!-- Em android/app/src/main/AndroidManifest.xml -->
<application
    android:hardwareAccelerated="true"
    android:largeHeap="true"
    android:usesCleartextTraffic="true"
    android:networkSecurityConfig="@xml/network_security_config">
    ...
</application>
```

---

## 🎯 8. Recomendações Priorizadas

### 🔴 CRÍTICO (Fazer Agora — Impacto Alto, Esforço Baixo)

| # | Ação | Arquivo | Esforço | Impacto |
|---|------|---------|---------|---------|
| 1 | **Fixar interval leak** no `StorageQuotaIndicator` | `TripForm.tsx:184` | 5 min | Para memory leak contínuo |
| 2 | **Lazy load real do PdfCanvasViewer** | `PdfViewerModal.tsx` | 15 min | Evita carregar pdfjs (132 KB) no initial |
| 3 | **Lazy load do PdfViewerModal** em MonthlyReport/OvertimeControl | `MonthlyReport.tsx:35`, `OvertimeControl.tsx:34` | 10 min | Code splitting real |
| 4 | **Adicionar cleanup de Object URLs** no PhotoGalleryWithViewer | `PhotoViewerModal.tsx` | 10 min | Libera memória de thumbnails |

### 🟡 QUICK WINS (1-2 dias — Impacto Médio)

| # | Ação | Esforço | Impacto |
|---|------|---------|---------|
| 5 | **Paginação no getTrips()** com cursor | 2h | Escala para 5k+ viagens |
| 6 | **Workbox runtime caching** config | 1h | Offline-first real, menos rede |
| 7 | **React.memo nos itens de lista** (TripsList, OvertimeControl) | 1h | Re-renders desnecessários |
| 8 | **Mover jsPDF para Web Worker** real (`pdf.worker.ts`) | 3h | Non-blocking PDF generation |
| 9 | **Virtualização listas longas** (react-window) | 4h | 60fps scroll com 500+ itens |

### 🟢 ESTRUTURAL (Próxima Sprint — Impacto Alto)

| # | Ação | Esforço | Impacto |
|---|------|---------|---------|
| 10 | **Migrar fotos base64 → Blob/File System Access API** | 1-2 dias | -90% RAM, evita quota exceeded |
| 11 | **Lazy load por rota** (React Router v7 + lazy) | 4h | Bundle splitting granular |
| 12 | **Service Worker background sync** para backup offline | 1 dia | Resiliência offline total |
| 13 | **IndexedDB cursor pagination + busca por índice** | 4h | Queries O(log n) vs O(n) |

---

## 📈 9. Targets Mobile — Status Atual vs Meta

| Métrica | Meta | Atual | Gap | Ação Principal |
|---------|------|-------|-----|----------------|
| **TTI (cold start)** | < 3.0s | ~2.5s | ✅ OK | — |
| **TTI (aba Relatório)** | < 3.0s | ~4.0s | -1.0s | Lazy pdfjs (#2, #3) |
| **Initial JS (gz)** | < 500 KB | 259 KB | ✅ OK | — |
| **RAM Startup** | < 100 MB | ~90 MB | ✅ OK | — |
| **RAM Com Fotos (50)** | < 150 MB | ~300 MB | -150 MB | Blob migration (#10) |
| **Bundle Total (gz)** | < 1 MB | ~450 KB | ✅ OK | — |
| **60fps Scroll (100 itens)** | 100% | ~30fps | -70% | Virtualização (#9) |
| **PDF Gen (500 trips)** | < 2s (non-blocking) | ~4s (blocking) | -2s | Web Worker (#8) |
| **Offline Functional** | 100% | ~60% | -40% | Workbox config (#6) |

---

## 📋 10. Plano de Ação Sugerido (Próximos 5 Dias)

```
DIA 1 (Críticos + Quick Wins)
├── [ ] Fix interval leak TripForm (5min)
├── [ ] Lazy PdfCanvasViewer + PdfViewerModal (25min)
├── [ ] React.memo TripsList/Overtime items (1h)
├── [ ] Workbox runtime caching config (1h)
└── [ ] Paginação getTrips() cursor-based (2h)

DIA 2 (Memory + PDF)
├── [ ] Cleanup Object URLs PhotoGallery (10min)
├── [ ] jsPDF → Web Worker real (3h)
├── [ ] Teste carga 1000 viagens + memory profile (1h)
└── [ ] Virtualização react-window lista viagens (4h)

DIA 3 (Mobile + Offline)
├── [ ] AndroidManifest largeHeap + hardwareAccel (15min)
├── [ ] Service Worker background sync (4h)
├── [ ] Teste offline-first completo (1h)
└── [ ] Benchmark mobile (TTI, RAM, FPS) (1h)

DIA 4-5 (Estrutural - Opcional)
├── [ ] Migração base64 → Blob/OPFS (2 dias)
├── [ ] IndexedDB composite indices (4h)
└── [ ] Documentação + CI performance budgets (1h)
```

---

## 📎 Apêndice: Arquivos-Chave para Revisão

| Arquivo | Linhas Críticas | Prioridade |
|---------|-----------------|------------|
| `src/components/TripForm.tsx` | 110, 138, 175-207, 184 | 🔴 |
| `src/components/MonthlyReport.tsx` | 35, 506-631 | 🔴 |
| `src/components/PdfViewerModal.tsx` | 15, 277-280 | 🔴 |
| `src/services/pdf.worker.ts` | 57-162 (todo) | 🟡 |
| `src/services/db.ts` | 309-319, 286-294 | 🟡 |
| `src/components/TripsList.tsx` | 126-276 | 🟡 |
| `vite.config.ts` | 75-89, 16-66 | 🟡 |
| `capacitor.config.ts` | 1-9 | 🟢 |

---

**Fim do Relatório**  
*Análise baseada em build de produção (vite build) e inspeção de código estático. Recomenda-se validação com Chrome DevTools Performance + Memory tabs em dispositivo real Android.*