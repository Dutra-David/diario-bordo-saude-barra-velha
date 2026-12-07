# ANALYSIS_OUTPUT/01_ARCHITECTURE_MAP.md

**Projeto:** Diário de Bordo - Transporte Sanitário Barra Velha  
**Versão:** 1.15.9 (2026-03-31)  
**Data da Análise:** 2026-12-02  
**Responsável:** Arquiteto de Sistemas - Equipe de Análise  

---

## 1. DIAGRAMA MERMAID - ARQUITETURA GERAL

```mermaid
graph TB
    %% ================================
    %% CAMADA DE APRESENTAÇÃO (Presentation)
    %% ================================
    subgraph Presentation["📱 CAMADA DE APRESENTAÇÃO"]
        direction TB
        
        subgraph EntryPoints["Entry Points"]
            MainTSX["main.tsx\n🔵 Bootstrap React + SW"]
            AppTSX["App.tsx\n🔵 Root + State + Lazy Tabs"]
        end
        
        subgraph Layout["Layout & Navigation"]
            Header["Header.tsx\n🟢 Version badge + Offline indicator"]
            BottomNav["BottomNav.tsx\n🟢 5-tab navigation"]
        end
        
        subgraph Tabs["Lazy-Loaded Tabs (5)"]
            Tab1["TripForm.tsx\n🟡 Form 6 seções + fotos"]
            Tab2["TripsList.tsx\n🟡 Lista + busca + edit/delete"]
            Tab3["OvertimeControl.tsx\n🟡 Banco de horas + dashboard"]
            Tab4["Registrations.tsx\n🟡 CRUD Motoristas/Veículos/Cidades"]
            Tab5["SettingsAndBackup.tsx\n🟡 Config + Backup LGPD"]
            MonthlyReport["MonthlyReport.tsx\n🟡 Relatório mensal + PDF/Excel"]
        end
        
        subgraph Modals["Modals & Overlays"]
            ExportChoice["ExportChoiceModal.tsx\n🟡 Share/Download/Drive/Email/WhatsApp"]
            PdfViewer["PdfViewerModal.tsx\n🟡 Visualizador PDF (blob + canvas)"]
            PhotoViewer["PhotoViewerModal.tsx\n🟡 Galeria fotos + delete"]
            QuickAdd["QuickAddModal.tsx\n🟡 Quick add Driver/Vehicle/City/Inst"]
        end
        
        subgraph Components["Shared Components"]
            PdfCanvas["PdfCanvasViewer.tsx\n🟢 pdfjs-dist canvas renderer"]
            PWAToast["PWAUpdateToast.tsx\n🟢 Update/Install prompts"]
            ErrorBoundary["ErrorBoundary.tsx\n🟢 Error catch + correlation ID"]
        end
    end
    
    %% ================================
    %% CAMADA DE NEGÓCIO (Business Logic)
    %% ================================
    subgraph Business["⚙️ CAMADA DE NEGÓCIO"]
        direction TB
        
        subgraph Services["Services"]
            DBService["db.ts (380 lines)\n🔵 IndexedDB Service v3\n• 7 stores\n• Migrations v1→v2→v3\n• Zod BackupDataSchema\n• Export/Import compat"]
            ExportService["exportService.ts\n🔵 Excel/Text/PDF generation\n• generateExcelBlob\n• generateTextBlob\n• generatePdfBlob (fallback)\n• generateOvertimePdfBlob"]
            PDFWorker["pdf.worker.ts\n🟡 jsPDF worker (mobile issues)"]
            TextWorker["text.worker.ts\n🟡 Text worker"]
        end
        
        subgraph Hooks["Custom Hooks"]
            UsePWA["usePWAUpdate.ts\n🟢 PWA update/install detection"]
            UseTrips["useTrips.ts\n🟡 Trip CRUD + state"]
            UseOvertime["useOvertime.ts\n🟡 Overtime CRUD + dashboard"]
            UseRegistrations["useRegistrations.ts\n🟡 Driver/Vehicle/City/Inst CRUD"]
            UseSettings["useSettings.ts\n🟡 Settings persistence"]
        end
        
        subgraph Utils["Utilities"]
            FileHandler["fileHandler.ts\n🟢 Web Share API + fallback\n• downloadBlob\n• openPdfBlobInNewTabOrApp\n• shareFileOnly\n• openEmailClient\n• openWhatsAppChatDirect\n• openGoogleDriveDirect"]
            ImageUtils["imageUtils.ts\n🟢 Canvas compression\n• compressImageFile (1200px, 0.7q, 2MB)\n• validateImageFile\n• checkStorageQuota (80%/100%)\n• countTripPhotos\n• MAX_PHOTOS_PER_TRIP=50"]
            Formatters["formatters.ts\n🟢 maskDate, maskTime\ngetTodayFormatted, getNowTimeFormatted"]
            Logger["logger.ts\n🟢 Structured Logger singleton\n• correlationId tracking\n• levels: debug/info/warn/error\n• trackAsync + sessionStorage persistence"]
        end
    end
    
    %% ================================
    %% CAMADA DE DADOS (Data Layer)
    %% ================================
    subgraph Data["💾 CAMADA DE DADOS"]
        direction TB
        
        subgraph IndexedDB["IndexedDB (idb v8.0.3)"]
            StoreSettings["settings\n🔵 AppSettings (single record)"]
            StoreDrivers["drivers\n🔵 Driver[]"]
            StoreVehicles["vehicles\n🔵 Vehicle[]"]
            StoreCities["cities\n🔵 City[]"]
            StoreInstitutions["institutions\n🔵 Institution[]"]
            StoreTrips["trips\n🔵 Trip[] (v1/v2)"]
            StoreOvertime["overtime\n🔵 OvertimeRecord[]"]
        end
        
        subgraph Types["Type Definitions (types/index.ts)"]
            TypeTrip["Trip\n• 6 seções form\n• damageCheck, stops\n• patientAttendance, extraServices"]
            TypeOvertime["OvertimeRecord\n• work | time_off\n• hours calc + bank"]
            TypeSettings["AppSettings\n• originCity, LGPD toggles\n• Drive/Email/WhatsApp config"]
            TypeSupport["Driver, Vehicle, City\nInstitution, Stop\nTripDamage, PatientAttendance\nExtraServices, FuelLevel"]
        end
        
        subgraph Validation["Runtime Validation"]
            ZodSchema["Zod BackupDataSchema\n🔵 Version compatibility\n• v1→v2→v3 migration\n• Safe parsing"]
        end
    end
    
    %% ================================
    %% CAMADA DE INFRAESTRUTURA (Infrastructure)
    %% ================================
    subgraph Infra["🏗️ CAMADA DE INFRAESTRUTURA"]
        direction TB
        
        subgraph Build["Build & Bundling"]
            ViteConfig["vite.config.ts\n🔵 PWA + 8 manual chunks\n• react-vendor, router-vendor\n• ui-vendor, pdf-vendor\n• excel-vendor, db-vendor\n• pdfjs-vendor, vendor\n• esbuild minify (drop console)\n• cssCodeSplit: true"]
            TSConfig["tsconfig.json\n🔵 Strict mode + composite"]
        end
        
        subgraph PWA["PWA (vite-plugin-pwa v2)"]
            SWRegister["Service Worker\n🔵 Workbox autoUpdate\n• registerType: 'autoUpdate'\n• manifest: name/icons/shortcuts"]
            SWManifest["Web App Manifest\n• 5 shortcuts (Nova Viagem, etc.)"]
        end
        
        subgraph Capacitor["Capacitor 8 (Android)"]
            CapConfig["capacitor.config.ts\n🔵 appId: com.barrassaude.diario\nwebDir: dist"]
            AndroidBuild["android/\n🔵 Gradle 8.13 + Java 17\n• signingConfigs\n• manifest permissions"]
        end
        
        subgraph External["External APIs"]
            WebShare["Web Share API\n🟢 Native share sheet\n• Files: PDF/Excel/Text"]
            Email["mailto: protocol\n🟢 Email client fallback"]
            WhatsApp["wa.me links\n🟢 WhatsApp direct chat"]
            Drive["drive.google.com\n🟢 Google Drive folder"]
        end
    end
    
    %% ================================
    %% CONEXÕES E FLUXOS
    %% ================================
    MainTSX --> AppTSX
    AppTSX --> Header
    AppTSX --> BottomNav
    AppTSX -.->|Lazy Import| Tab1
    AppTSX -.->|Lazy Import| Tab2
    AppTSX -.->|Lazy Import| Tab3
    AppTSX -.->|Lazy Import| Tab4
    AppTSX -.->|Lazy Import| Tab5
    AppTSX -.->|Lazy Import| MonthlyReport
    
    AppTSX --> DBService
    AppTSX --> ExportService
    AppTSX --> FileHandler
    AppTSX --> ImageUtils
    AppTSX --> Formatters
    AppTSX --> Logger
    
    Tab1 --> DBService
    Tab1 --> ImageUtils
    Tab1 --> Formatters
    Tab1 --> QuickAdd
    Tab1 --> PhotoViewer
    
    Tab2 --> DBService
    Tab2 --> ExportService
    Tab2 --> ExportChoice
    Tab2 --> PhotoViewer
    
    Tab3 --> DBService
    Tab3 --> ExportService
    Tab3 --> ExportChoice
    
    Tab4 --> DBService
    
    Tab5 --> DBService
    Tab5 --> ExportService
    Tab5 --> ExportChoice
    
    MonthlyReport --> DBService
    MonthlyReport --> ExportService
    MonthlyReport --> ExportChoice
    MonthlyReport --> PdfViewer
    
    DBService --> StoreSettings
    DBService --> StoreDrivers
    DBService --> StoreVehicles
    DBService --> StoreCities
    DBService --> StoreInstitutions
    DBService --> StoreTrips
    DBService --> StoreOvertime
    
    DBService --> ZodSchema
    DBService --> TypeTrip
    DBService --> TypeOvertime
    DBService --> TypeSettings
    DBService --> TypeSupport
    
    ExportService --> FileHandler
    ExportService --> TypeTrip
    ExportService --> TypeOvertime
    
    FileHandler --> WebShare
    FileHandler --> Email
    FileHandler --> WhatsApp
    FileHandler --> Drive
    
    PWAToast --> UsePWA
    AppTSX --> ErrorBoundary
    
    ViteConfig --> SWRegister
    ViteConfig --> SWManifest
    CapConfig --> AndroidBuild
```

---

## 2. DIAGRAMA MERMAID - FLUXO DE DADOS (Data Flow)

```mermaid
flowchart TD
    %% ========================================
    %% FLUXO PRINCIPAL: CRIAÇÃO DE VIAGEM
    %% ========================================
    subgraph TripFlow["🔄 FLUXO: CRIAÇÃO/EDIÇÃO DE VIAGEM"]
        U1[("Usuário")] -->|1. Abre aba "Nova Viagem"| TF1[TripForm.tsx]
        TF1 -->|2. Carrega cadastros| DB1[db.ts → drivers/vehicles/cities/institutions]
        DB1 -->|3. Retorna listas| TF1
        TF1 -->|4. Usuário preenche 6 seções| U1
        note1["
        Seção 1: Saída (data/hora/motorista/veículo/KM/combustível)
        Seção 2: Vistoria (avarias + fotos)
        Seção 3: Paradas (cidade/instituição - múltiplas)
        Seção 4: Comparecimento (sim/não + fotos)
        Seção 5: Serviços Extras (sim/não + descrição)
        Seção 6: Retorno (hora/KM/combustível/obs)
        "]
        TF1 -.->|5. Auto-cálculos| TF1
        note2["KM rodado = final - inicial\nDuração = retorno - saída"]
        TF1 -->|6. Fotos: compressImageFile| IU[imageUtils.ts]
        IU -->|7. Base64 (max 2MB, 1200px, q=0.7)| TF1
        TF1 -->|8. Validações Zod + required| TF1
        TF1 -->|9. saveTrip() → db.ts| DB2[db.ts → trips store]
        DB2 -->|10. IndexedDB write| IDB[(IndexedDB)]
        IDB -->|11. Success callback| TF1
        TF1 -->|12. Toast success + limpa form| U1
    end
    
    %% ========================================
    %% FLUXO: RELATÓRIO MENSAL + EXPORT
    %% ========================================
    subgraph ReportFlow["📊 FLUXO: RELATÓRIO MENSAL"]
        U2[("Usuário")] -->|1. Aba "Relatório" + seleciona mês| MR[MonthlyReport.tsx]
        MR -->|2. getTripsByMonth()| DB3[db.ts → trips store]
        DB3 -->|3. Trips[] filtrados| MR
        MR -->|4. Calcula métricas| MR
        note3["• Total viagens\n• KM total\n• Viagens com avaria\n• Comparecimentos"]
        MR -->|5. Render cards + preview| U2
        U2 -->|6. Clica Exportar| EC[ExportChoiceModal.tsx]
        EC -->|7. Escolhe formato| U2
        note4["• Excel (.xlsx)\n• Texto (.txt)\n• PDF (.pdf - text fallback)"]
        alt Format
        EC -->|Excel| ES1[exportService.generateExcelBlob]
        EC -->|Texto| ES2[exportService.generateTextBlob]
        EC -->|PDF| ES3[exportService.generatePdfBlob]
        end
        ES1 -->|Blob| FH[fileHandler.ts]
        ES2 -->|Blob| FH
        ES3 -->|Blob| FH
        FH -->|shareFileOnly / downloadBlob| U2
        note5["Mobile: Web Share API\nDesktop: Download + mailto"]
    end
    
    %% ========================================
    %% FLUXO: HORAS EXTRAS / BANCO DE HORAS
    %% ========================================
    subgraph OvertimeFlow["⏱️ FLUXO: HORAS EXTRAS"]
        U3[("Usuário")] -->|1. Aba "Horas Extras"| OC[OvertimeControl.tsx]
        OC -->|2. loadRecords()| DB4[db.ts → overtime store]
        DB4 -->|4. Records[]| OC
        OC -->|5. Calcula dashboard| OC
        note6["• Saldo banco\n• Total extras\n• Total noturnas\n• Total folga"]
        U3 -->|6. Novo registro (Trabalho/Folga)| OC
        OC -->|7. Modal com cálculos auto| OC
        note7["Duração = fim - início\nExtras/Banco/Noturnas manuais"]
        OC -->|8. saveRecord()| DB5[db.ts → overtime store]
        DB5 -->|9. IndexedDB| IDB
        U3 -->|10. Export PDF| EC2[ExportChoiceModal]
        EC2 --> ES4[exportService.generateOvertimePdfBlob]
        ES4 --> FH2[fileHandler.ts]
        FH2 --> U3
    end
    
    %% ========================================
    %% FLUXO: CADASTROS (CRUD)
    %% ========================================
    subgraph CRUDFlow["📝 FLUXO: CADASTROS"]
        U4[("Usuário")] -->|1. Aba "Cadastros" + tab| REG[Registrations.tsx]
        REG -->|2. loadAll()| DB6[db.ts → 4 stores]
        DB6 -->|3. Lists| REG
        U4 -->|4. Add/Edit/Delete inline| REG
        REG -->|5. CRUD ops| DB7[db.ts]
        DB7 --> IDB
        U4 -->|6. QuickAdd from TripForm| QM[QuickAddModal.tsx]
        QM --> DB8[db.ts]
        DB8 --> IDB
    end
    
    %% ========================================
    %% FLUXO: CONFIGURAÇÕES + BACKUP
    %% ========================================
    subgraph SettingsFlow["⚙️ FLUXO: AJUSTES + BACKUP"]
        U5[("Usuário")] -->|1. Aba "Ajustes"| SB[SettingsAndBackup.tsx]
        SB -->|2. loadSettings()| DB9[db.ts → settings store]
        DB9 -->|3. AppSettings| SB
        U5 -->|4. Edita: cidade origem, LGPD, Drive, Email, WhatsApp| SB
        SB -->|5. saveSettings()| DB10[db.ts]
        DB10 --> IDB
        U5 -->|6. Exportar Backup| SB
        SB -->|7. exportBackup() → Zod| DB11[db.ts]
        DB11 -->|8. BackupDataSchema| FH3[fileHandler → downloadBlob]
        FH3 -->|9. .json file| U5
        U5 -->|10. Importar Backup| SB
        SB -->|11. FileReader + Zod parse| SB
        SB -->|12. importBackup() → migrations| DB12[db.ts]
        DB12 -->|13. v1→v2→v3| IDB
    end
    
    %% ========================================
    %% FLUXO: PWA UPDATE / INSTALL
    %% ========================================
    subgraph PWAFlow["📱 FLUXO: PWA UPDATE"]
        SW["Service Worker"] -->|detecta update| PU[usePWAUpdate hook]
        PU -->|updateAvailable/isInstallable| PT[PWAUpdateToast.tsx]
        PT -->|UI: Atualizar / Instalar| U6[("Usuário")]
        U6 -->|clica Atualizar| PU -->|applyUpdate()| SW
        SW -->|reload| U6
        U6 -->|clica Instalar| PU -->|installApp()| SW
        SW -->|beforeinstallprompt| U6
    end
    
    %% ========================================
    %% FLUXO: ERROS + LOGGING
    %% ========================================
    subgraph ErrorFlow["🔴 FLUXO: ERROR BOUNDARY"]
        App[App.tsx] -->|wrapped by| EB[ErrorBoundary.tsx]
        EB -->|componentDidCatch| Log[logger.ts]
        Log -->|correlationId + context| SS[sessionStorage.error_logs]
        EB -->|fallback UI| U7[("Usuário")]
        U7 -->|Recarregar| App
        U7 -->|Reportar (mailto)| Email
        U7 -->|Dispensar| EB -->|reset state| App
    end
```

---

## 3. DIAGRAMA MERMAID - COMPONENTES (Component Hierarchy)

```mermaid
graph TD
    %% ========================================
    %% HIERARQUIA DE COMPONENTES REACT
    %% ========================================
    ReactDOM["ReactDOM.createRoot"] --> Main["main.tsx"]
    Main --> ErrorBoundary["ErrorBoundary\n(class component)"]
    ErrorBoundary --> App["App.tsx"]
    
    App --> Header["Header.tsx"]
    App --> BottomNav["BottomNav.tsx"]
    App --> PWAToast["PWAUpdateToast.tsx"]
    
    %% Lazy Tabs (Suspense boundaries)
    App -.->|React.lazy + Suspense| TripForm["TripForm.tsx"]
    App -.->|React.lazy + Suspense| TripsList["TripsList.tsx"]
    App -.->|React.lazy + Suspense| OvertimeControl["OvertimeControl.tsx"]
    App -.->|React.lazy + Suspense| Registrations["Registrations.tsx"]
    App -.->|React.lazy + Suspense| SettingsBackup["SettingsAndBackup.tsx"]
    App -.->|React.lazy + Suspense| MonthlyReport["MonthlyReport.tsx"]
    
    %% TripForm children
    TripForm --> QuickAddModal["QuickAddModal.tsx"]
    TripForm --> PhotoViewerModal["PhotoViewerModal.tsx"]
    TripForm --> CameraCapture["Camera/Gallery\n(native input)"]
    
    %% TripsList children
    TripsList --> ExportChoiceModal["ExportChoiceModal.tsx"]
    TripsList --> PhotoViewerModal
    TripsList --> TripForm["TripForm (edit mode)"]
    
    %% MonthlyReport children
    MonthlyReport --> ExportChoiceModal
    MonthlyReport --> PdfViewerModal["PdfViewerModal.tsx"]
    
    %% OvertimeControl children
    OvertimeControl --> ExportChoiceModal
    OvertimeControl --> WorkModal["WorkRecordModal (interno)"]
    OvertimeControl --> TimeOffModal["TimeOffRecordModal (interno)"]
    
    %% SettingsAndBackup children
    SettingsBackup --> ExportChoiceModal
    
    %% PdfViewerModal children
    PdfViewerModal --> PdfCanvasViewer["PdfCanvasViewer.tsx\n(pdfjs-dist)"]
    
    %% PhotoViewerModal children
    PhotoViewerModal --> FullscreenViewer["Fullscreen (interno)"]
    PhotoViewerModal --> DeleteConfirm["DeleteConfirmModal (interno)"]
    
    %% Shared hooks (used by multiple components)
    App --> usePWAUpdate["usePWAUpdate.ts"]
    TripForm --> useTrips["useTrips.ts"]
    TripsList --> useTrips
    MonthlyReport --> useTrips
    OvertimeControl --> useOvertime["useOvertime.ts"]
    Registrations --> useRegistrations["useRegistrations.ts"]
    SettingsBackup --> useSettings["useSettings.ts"]
    
    %% Services (singletons / static)
    useTrips --> DBService["db.ts\n(IndexedDB Service)"]
    useOvertime --> DBService
    useRegistrations --> DBService
    useSettings --> DBService
    ExportChoiceModal --> ExportService["exportService.ts"]
    MonthlyReport --> ExportService
    OvertimeControl --> ExportService
    SettingsBackup --> ExportService
    TripForm --> ImageUtils["imageUtils.ts"]
    PhotoViewerModal --> ImageUtils
    ExportChoiceModal --> FileHandler["fileHandler.ts"]
    PdfViewerModal --> FileHandler
    MonthlyReport --> FileHandler
    OvertimeControl --> FileHandler
    SettingsBackup --> FileHandler
    App --> Logger["logger.ts"]
    ErrorBoundary --> Logger
    DBService --> Logger
    ExportService --> Logger
    
    %% Types
    DBService --> Types["types/index.ts"]
    ExportService --> Types
    useTrips --> Types
    useOvertime --> Types
    useRegistrations --> Types
    useSettings --> Types
    TripForm --> Types
    AllComponents["..."] --> Types
```

---

## 4. 100% USER JOURNEYS TABLE

| # | User Journey (Ação do Usuário) | Componente Inicial | Hook/Service | Camada de Dados (Store) | Saída / Resultado |
|---|---|---|---|---|---|
| 1 | **Abrir app (cold start)** | main.tsx → App.tsx | usePWAUpdate, db.ts init | settings, drivers, vehicles, cities, institutions, trips, overtime | UI carregada, SW registrado, IndexedDB v3 pronto |
| 2 | **Navegar entre abas** | BottomNav.tsx | App.tsx state (activeTab) | — | Tab lazy-loaded renderizada |
| 3 | **Criar nova viagem** | TripForm.tsx (aba "Nova Viagem") | useTrips, imageUtils, formatters | trips (write) | Trip salva com ID, timestamp, fotos Base64 |
| 4 | **Editar viagem existente** | TripsList.tsx → TripForm.tsx (edit) | useTrips | trips (read + write) | Trip atualizada, updatedAt renovado |
| 5 | **Excluir viagem** | TripsList.tsx (botão delete) | useTrips.deleteTrip | trips (delete) | Viagem removida, lista atualizada |
| 6 | **Visualizar lista de viagens** | TripsList.tsx | useTrips.getTrips | trips (read) | Lista paginada/filtravel renderizada |
| 7 | **Buscar viagens (filtro)** | TripsList.tsx (search input) | useTrips.filterTrips | trips (read) | Lista filtrada por motorista/data/placa |
| 8 | **Ver fotos de uma viagem** | TripsList.tsx/TripForm.tsx → PhotoViewerModal | imageUtils | trips (read photos) | Galeria fullscreen com delete individual |
| 9 | **Gerar relatório mensal** | MonthlyReport.tsx (seletor mês) | useTrips.getTripsByMonth | trips (read) | 4 cards métricas + preview tabular |
| 10 | **Exportar relatório Excel** | MonthlyReport → ExportChoiceModal | exportService.generateExcelBlob | trips (read) | .xlsx baixado/compartilhado |
| 11 | **Exportar relatório Texto** | MonthlyReport → ExportChoiceModal | exportService.generateTextBlob | trips (read) | .txt baixado/compartilhado |
| 12 | **Exportar relatório PDF** | MonthlyReport → ExportChoiceModal | exportService.generatePdfBlob (fallback) | trips (read) | .pdf (texto) baixado/compartilhado |
| 13 | **Incluir/excluir dados paciente (LGPD)** | MonthlyReport (toggle) + Settings | useSettings | settings (write) | Relatório com/sem colunas paciente/purpose |
| 14 | **Registrar horas extras (trabalho)** | OvertimeControl.tsx → WorkModal | useOvertime.addRecord | overtime (write) | Registro tipo 'work' com cálculos auto |
| 15 | **Registrar folga (time_off)** | OvertimeControl.tsx → TimeOffModal | useOvertime.addRecord | overtime (write) | Registro tipo 'time_off' debitado do banco |
| 16 | **Ver dashboard horas extras** | OvertimeControl.tsx | useOvertime.getDashboard | overtime (read) | Cards: Saldo, Extras, Noturnas, Folga |
| 17 | **Exportar horas extras PDF** | OvertimeControl → ExportChoiceModal | exportService.generateOvertimePdfBlob | overtime (read) | .pdf baixado/compartilhado |
| 18 | **Cadastrar motorista** | Registrations.tsx (tab Motoristas) | useRegistrations.addDriver | drivers (write) | Motorista salvo, disponível em TripForm |
| 19 | **Cadastrar veículo** | Registrations.tsx (tab Veículos) | useRegistrations.addVehicle | vehicles (write) | Veículo salvo, disponível em TripForm |
| 20 | **Cadastrar cidade** | Registrations.tsx (tab Cidades/Instituições) | useRegistrations.addCity | cities (write) | Cidade salva, disponível em paradas |
| 21 | **Cadastrar instituição** | Registrations.tsx (tab Cidades/Instituições) | useRegistrations.addInstitution | institutions (write) | Instituição vinculada à cidade |
| 22 | **Editar/excluir cadastros** | Registrations.tsx (ações inline) | useRegistrations.update/delete | drivers/vehicles/cities/institutions | Cadastro atualizado/removido |
| 23 | **Quick-add motorista/veículo/cidade/inst** | TripForm.tsx → QuickAddModal | useRegistrations | respective stores | Cadastro criado sem sair do formulário |
| 24 | **Alterar cidade de origem padrão** | SettingsAndBackup.tsx | useSettings | settings (write) | originCity atualizado, reflete em TripForm |
| 25 | **Toggle LGPD (patient/purpose)** | SettingsAndBackup.tsx | useSettings | settings (write) | enablePatientAndPurpose / includePatientInReport |
| 26 | **Configurar Google Drive folder** | SettingsAndBackup.tsx | useSettings | settings (write) | googleDriveFolderUrl salvo |
| 27 | **Configurar WhatsApp coordenação** | SettingsAndBackup.tsx | useSettings | settings (write) | whatsappNumber salvo |
| 28 | **Configurar e-mail destino** | SettingsAndBackup.tsx | useSettings | settings (write) | destinationEmail salvo |
| 29 | **Exportar backup completo** | SettingsAndBackup.tsx → ExportChoiceModal | db.ts.exportBackup + Zod | all stores (read) | .json (BackupDataSchema v3) baixado |
| 30 | **Importar backup (com migração)** | SettingsAndBackup.tsx (file input) | db.ts.importBackup + Zod parse | all stores (write + migrate) | Dados restaurados v1→v2→v3 compatíveis |
| 31 | **Receber notificação de update PWA** | PWAUpdateToast.tsx (auto) | usePWAUpdate | — | Toast "Nova versão disponível" |
| 32 | **Aplicar update PWA** | PWAUpdateToast → botão "Atualizar" | usePWAUpdate.applyUpdate | — | App recarregado com nova versão |
| 33 | **Instalar PWA (Add to Home Screen)** | PWAUpdateToast → botão "Instalar" | usePWAUpdate.installApp | — | Ícone na tela inicial, funciona offline |
| 34 | **Compartilhar arquivo via Web Share** | ExportChoiceModal → Share | fileHandler.shareFileOnly | blob (memory) | Native share sheet (Drive/Email/WhatsApp) |
| 35 | **Fallback desktop: download + email** | ExportChoiceModal → Share (desktop) | fileHandler.downloadBlob + openEmailClient | blob (memory) | Arquivo baixado + mailto aberto |
| 36 | **Abrir WhatsApp direto** | ExportChoiceModal / Settings | fileHandler.openWhatsAppChatDirect | settings.whatsappNumber | wa.me link aberto |
| 37 | **Abrir Google Drive direto** | ExportChoiceModal / Settings | fileHandler.openGoogleDriveDirect | settings.googleDriveFolderUrl | drive.google.com aberto |
| 38 | **Capturar foto (câmera/galeria)** | TripForm.tsx (input type=file capture) | imageUtils.compressImageFile | blob → Base64 (trip.photos) | Foto comprimida anexada à viagem |
| 39 | **Validar armazenamento (quota)** | TripForm (antes de add foto) | imageUtils.checkStorageQuota | IndexedDB quota | Warning 80% / Block 100% |
| 40 | **Erro não capturado → Error Boundary** | Qualquer componente | ErrorBoundary.componentDidCatch | sessionStorage.error_logs | UI fallback + correlation ID + mailto report |
| 41 | **Visualizar PDF gerado (canvas)** | PdfViewerModal → PdfCanvasViewer | pdfjs-dist (worker) | blob (memory) | PDF renderizado página a página em canvas |
| 42 | **Acesso via shortcut PWA** | main.tsx (URL params) | App.tsx handleShortcut | trips (read) | Deep link: nova viagem, relatório, etc. |
| 43 | **Login/Autenticação** | N/A (app local-first) | — | — | Sem auth - dados locais apenas |
| 44 | **Sincronização cloud** | N/A (não implementado) | — | — | Futuro: PowerSync / backend |
| 45 | **Modo offline completo** | Service Worker (Workbox) | SW cache + IndexedDB | all stores | 100% funcional sem rede |

---

## 5. MAPA DE ENTRY POINTS

| Entry Point | Arquivo | Tipo | Descrição |
|---|---|---|---|
| **Main Bootstrap** | `src/main.tsx` | 🔵 Principal | `ReactDOM.createRoot`, registra SW, render `<App />` dentro de `<ErrorBoundary>` |
| **Root App** | `src/App.tsx` | 🔵 Root Component | Estado global (tabs, trips, drivers, etc.), lazy imports 5 tabs + MonthlyReport, URL param handling para shortcuts PWA, init IndexedDB |
| **Service Worker** | `vite-plugin-pwa` (auto) | 🔵 SW | Workbox `autoUpdate`, precache manifest, offline fallback, 5 shortcuts no manifest |
| **PDF Worker** | `src/services/pdf.worker.ts` | 🟡 Web Worker | jsPDF generation (offloaded) - **known mobile issues** |
| **Text Worker** | `src/services/text.worker.ts` | 🟡 Web Worker | Text generation offloaded |
| **Capacitor Bridge** | `android/` + `capacitor.config.ts` | 🔵 Native | Android build: `appId: com.barrassaude.diario`, `webDir: dist`, Gradle 8.13, Java 17 |
| **Vite Dev Server** | `vite.config.ts` | 🔵 Dev | Port 3000, host 0.0.0.0, PWA plugin, 8 manual chunks, esbuild minify |
| **TypeScript Entry** | `tsconfig.json` | 🔵 Config | Strict mode, composite, JSX react-jsx, module ESNext |

### Rotas / Navegação (SPA - Single Page App)
| Rota Virtual | Componente | Lazy? |
|---|---|---|
| `/` (aba Viagens) | `TripForm.tsx` | ✅ Sim |
| `/` (aba Lista) | `TripsList.tsx` | ✅ Sim |
| `/` (aba Horas Extras) | `OvertimeControl.tsx` | ✅ Sim |
| `/` (aba Cadastros) | `Registrations.tsx` | ✅ Sim |
| `/` (aba Ajustes) | `SettingsAndBackup.tsx` | ✅ Sim |
| `/report` (parâmetro URL) | `MonthlyReport.tsx` | ✅ Sim |
| PWA Shortcut: `/?shortcut=new-trip` | `TripForm.tsx` | Via App.tsx |
| PWA Shortcut: `/?shortcut=report` | `MonthlyReport.tsx` | Via App.tsx |

---

## 6. CATÁLOGO DE ARQUIVOS POR CAMADA

### 📁 PRESENTATION LAYER (Camada de Apresentação) - 21 arquivos

| Arquivo | Tipo | Linhas | Descrição |
|---|---|---|---|
| `src/main.tsx` | Entry Point | ~30 | Bootstrap React 19, SW registration, ErrorBoundary wrapper |
| `src/App.tsx` | Root Component | ~450 | State management, 5 lazy tabs, URL params, DB init |
| `src/components/Header.tsx` | Layout | ~80 | Version badge, offline indicator, sticky |
| `src/components/BottomNav.tsx` | Navigation | ~120 | 5-tab fixed bottom nav, active state |
| `src/components/PWAUpdateToast.tsx` | Toast/Notification | ~130 | Update available + Install prompts, header indicator |
| `src/components/ErrorBoundary.tsx` | Error Boundary | ~180 | Class component, correlationId, sessionStorage logs, mailto report |
| `src/components/TripForm.tsx` | Form (Main) | ~650 | 6 sections, photo capture, auto-calc, validation, QuickAdd |
| `src/components/TripsList.tsx` | List/CRUD | ~350 | Search, edit/delete, badges avaria/paciente, export trigger |
| `src/components/MonthlyReport.tsx` | Report | ~400 | Month selector, 4 metric cards, LGPD toggle, preview, export |
| `src/components/OvertimeControl.tsx` | Feature | ~500 | Dashboard, work/time-off modals, calculations, PDF export |
| `src/components/Registrations.tsx` | CRUD | ~300 | 3 tabs inline forms: Drivers, Vehicles, Cities/Institutions |
| `src/components/SettingsAndBackup.tsx` | Settings | ~350 | Origin city, LGPD toggles, Drive/Email/WhatsApp, backup I/O |
| `src/components/ExportChoiceModal.tsx` | Modal | ~250 | Share/Download/Drive/Email/WhatsApp options |
| `src/components/PdfViewerModal.tsx` | Modal | ~200 | Blob URL + PdfCanvasViewer, action bar (Drive, DL, Share, WA, Email) |
| `src/components/PdfCanvasViewer.tsx` | Viewer | ~150 | pdfjs-dist canvas renderer, multi-page |
| `src/components/PhotoViewerModal.tsx` | Modal | ~200 | Gallery fullscreen, delete confirmation modal |
| `src/components/QuickAddModal.tsx` | Modal | ~150 | Quick add Driver/Vehicle/City/Institution from TripForm |

### ⚙️ BUSINESS LOGIC LAYER (Camada de Negócio) - 12 arquivos

| Arquivo | Tipo | Linhas | Descrição |
|---|---|---|---|
| `src/services/db.ts` | Service (Core) | ~380 | IndexedDB v3, 7 stores, migrations, Zod BackupDataSchema, export/import |
| `src/services/exportService.ts` | Service | ~280 | Excel (xlsx), Text, PDF (fallback), Overtime PDF generation |
| `src/services/pdf.worker.ts` | Worker | ~100 | jsPDF worker (mobile issues known) |
| `src/services/text.worker.ts` | Worker | ~80 | Text generation worker |
| `src/hooks/usePWAUpdate.ts` | Hook | ~60 | PWA update/install detection via SW events |
| `src/hooks/useTrips.ts` | Hook | ~200 | Trip CRUD, filters, month queries, state management |
| `src/hooks/useOvertime.ts` | Hook | ~180 | Overtime CRUD, dashboard calculations |
| `src/hooks/useRegistrations.ts` | Hook | ~150 | Driver/Vehicle/City/Institution CRUD |
| `src/hooks/useSettings.ts` | Hook | ~80 | Settings persistence, defaults |
| `src/utils/fileHandler.ts` | Utility | ~270 | Web Share API, downloadBlob, openPdf, email, WhatsApp, Drive |
| `src/utils/imageUtils.ts` | Utility | ~180 | Canvas compression (1200px, q=0.7, 2MB), quota check, photo limits |
| `src/utils/formatters.ts` | Utility | ~60 | maskDate, maskTime, getTodayFormatted, getNowTimeFormatted |
| `src/utils/logger.ts` | Utility | ~120 | Structured Logger singleton, correlationId, levels, sessionStorage persistence |

### 💾 DATA LAYER (Camada de Dados) - 3 arquivos

| Arquivo | Tipo | Linhas | Descrição |
|---|---|---|---|
| `src/types/index.ts` | Types | ~140 | Trip, OvertimeRecord, AppSettings, Driver, Vehicle, City, Institution, Stop, TripDamage, PatientAttendance, ExtraServices, FuelLevel, APP_VERSION |
| `src/services/db.ts` | Schema + Migrations | (incluído acima) | 7 stores: settings, drivers, vehicles, cities, institutions, trips, overtime |
| `src/services/db.ts` | Validation (Zod) | (incluído acima) | BackupDataSchema v3 com migração v1→v2→v3 |

### 🏗️ INFRASTRUCTURE LAYER (Camada de Infraestrutura) - 10 arquivos

| Arquivo | Tipo | Descrição |
|---|---|---|
| `vite.config.ts` | Build Config | PWA plugin, 8 manualChunks, esbuild minify (drop console/debugger), cssCodeSplit |
| `tsconfig.json` | TS Config | Strict, composite, ESNext, React JSX |
| `capacitor.config.ts` | Capacitor Config | appId, appName, webDir |
| `package.json` | Dependencies | React 19, Vite 8, Capacitor 8, idb 8, pdfjs-dist, xlsx, jspdf, zod, lucide-react, motion, Tailwind 4 |
| `index.html` | HTML Entry | Meta tags, PWA manifest link, theme-color |
| `public/manifest.webmanifest` | PWA Manifest | Name, icons, shortcuts (5), display standalone |
| `android/build.gradle` | Android Build | Gradle 8.13, namespace, signingConfigs |
| `android/app/build.gradle` | App Gradle | minSdk 24, targetSdk 34, versionCode/Name |
| `android/app/src/main/AndroidManifest.xml` | Manifest | Permissions: INTERNET, CAMERA, STORAGE, etc. |
| `android/gradle.properties` | Gradle Props | JVM args, AndroidX, namespace |

### 🧪 TEST LAYER (Camada de Testes) - 6 arquivos

| Arquivo | Tipo | Descrição |
|---|---|---|
| `vitest.config.ts` | Test Config | Happy-dom, coverage v8, globals |
| `src/test/setup.ts` | Test Setup | Jest-dom, cleanup, mocks |
| `src/components/*.test.tsx` | Component Tests | TripForm, TripsList, MonthlyReport, OvertimeControl, Registrations, SettingsAndBackup |
| `src/hooks/*.test.ts` | Hook Tests | useTrips, useOvertime, useRegistrations, useSettings |
| `src/services/*.test.ts` | Service Tests | db.ts, exportService.ts |
| `src/utils/*.test.ts` | Utility Tests | fileHandler, imageUtils, formatters, logger |

---

## 7. DEPENDÊNCIAS CRÍTICAS (Critical Dependencies)

| Dependência | Versão | Uso | Risco |
|---|---|---|---|
| `react` | ^19.0.1 | Core UI | Major version - breaking changes possíveis |
| `react-dom` | ^19.0.1 | DOM rendering | Deve estar alinhado com react |
| `vite` | ^8.3.0 | Build tool | Major version - config migration |
| `@vitejs/plugin-react` | ^6.1.1 | React plugin | Compatível com React 19 |
| `idb` | ^8.0.3 | IndexedDB wrapper | Stable |
| `pdfjs-dist` | ^6.4.299 | PDF canvas rendering | Worker setup crítico |
| `xlsx` | ^0.18.5 | Excel generation | SheetJS - license OK |
| `jspdf` | ^4.2.1 | PDF generation (worker) | Mobile issues conhecidos |
| `jspdf-autotable` | ^5.0.8 | PDF tables | Dependente do jsPDF |
| `zod` | ^4.6.7 | Runtime validation | Backup schema validation |
| `lucide-react` | ^0.546.0 | Icons | Tree-shakable |
| `motion` | ^12.23.24 | Animations | Framer Motion successor |
| `@capacitor/android` | ^8.5.3 | Android native | Sync com core/cli |
| `@capacitor/core` | ^8.5.3 | Capacitor core | Bridge JS-Native |
| `@capacitor/cli` | ^8.5.3 | Capacitor CLI | Build commands |
| `vite-plugin-pwa` | ^2.0.0 | PWA | Workbox integration |
| `@tailwindcss/vite` | ^4.3.3 | Tailwind v4 | Nova arquitetura (não PostCSS) |
| `tailwindcss` | ^4.3.3 | CSS Framework | v4 = oxide engine |
| `vitest` | ^3.0.5 | Testing | Happy-dom environment |
| `typescript` | ^7.0.2 | Type checking | Major version |

---

## 8. PONTOS DE ATENÇÃO TÉCNICOS (Technical Debt / Known Issues)

| Item | Severidade | Descrição |
|---|---|---|
| **PDF Generation Mobile** | 🔴 Alta | `pdf.worker.ts` (jsPDF) tem issues conhecidos no mobile; `generatePdfBlob` usa fallback de texto com MIME `application/pdf` |
| **Code Splitting** | 🟡 Média | 8 manual chunks configurados - verificar se otimizados para bundle size |
| **TypeScript Strict** | 🟢 Baixa | Strict mode ativo - bom |
| **PWA Offline** | 🟢 Funcional | Workbox autoUpdate + IndexedDB = 100% offline |
| **Capacitor Sync** | 🟡 Média | `npx cap sync` necessário após mudanças no `dist` |
| **Image Storage** | 🟡 Média | Fotos em Base64 no IndexedDB - pode estourar quota (50 fotos/viagem, 2MB cada) |
| **Backup Migration** | 🟢 Funcional | Zod BackupDataSchema v3 com migração v1→v2→v3 testada |
| **LGPD Compliance** | 🟢 Implementado | Toggle `enablePatientAndPurpose` + `includePatientInReport` default OFF |
| **Error Tracking** | 🟢 Implementado | ErrorBoundary + Logger + sessionStorage + correlationId + mailto report |
| **Web Share Fallback** | 🟢 Implementado | Desktop: download + mailto; Mobile: native share sheet |

---

## 9. MÉTRICAS DO PROJETO

| Métrica | Valor |
|---|---|
| **Total arquivos TypeScript/TSX** | ~35 |
| **Total linhas código (src/)** | ~4.500 |
| **Componentes React** | 17 (7 páginas + 6 modais + 4 shared) |
| **Hooks customizados** | 5 |
| **Services** | 4 (db, export, pdf worker, text worker) |
| **Utils** | 4 (fileHandler, imageUtils, formatters, logger) |
| **IndexedDB Stores** | 7 |
| **Tipos TypeScript** | 15 interfaces/types |
| **Manual Chunks (Vite)** | 8 |
| **PWA Shortcuts** | 5 |
| **Testes (vitest)** | Configurado (cobertura v8) |
| **Android minSdk** | 24 (Android 7.0) |
| **Target SDK** | 34 (Android 14) |

---

**FIM DO DOCUMENTO - ARCHITECTURE MAP v1.0**  
*Gerado em conformidade com skill TDH: direto, numerado, ação primeiro, PT-BR only*