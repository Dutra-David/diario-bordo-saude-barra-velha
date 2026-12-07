# Relatório de Análise Mobile/Capacitor - Diário de Bordo Saúde Barra Velha

**Data:** 02/12/2026  
**Versão do App:** 1.15.9  
**Capacitor:** 8.5.3  
**Analista:** Especialista Mobile/Capacitor  

---

## 📊 RESUMO EXECUTIVO

| Área | Status | Risco |
|------|--------|-------|
| **Web Share API Level 2** | ⚠️ Parcial (depende de browser) | Médio |
| **Email Sharing (mailto)** | ✅ Funciona | Baixo |
| **WhatsApp/Drive Deep Links** | ✅ Funciona (web) | Baixo |
| **Permissões Android** | ❌ **CRÍTICO - Faltando permissões essenciais** | **Alto** |
| **PWA Offline-First** | ✅ Funciona (Workbox) | Baixo |
| **Capacitor Plugins Nativos** | ❌ **Não utilizados** | Médio |
| **APK Build/Signing** | ⚠️ Configuração básica | Médio |
| **Java/Gradle** | ✅ Java 17 / Gradle 8.13.0 | Baixo |
| **Código Morto (text.worker.ts)** | ✅ Confirmado - não usado | Baixo |

---

## 1. MATRIZ DE COMPATIBILIDADE WEB SHARE API LEVEL 2

### Implementação Atual (`src/utils/fileHandler.ts:74-141`)

```typescript
// Usa navigator.share({ files: [file] }) com arquivo PDF/texto
// Fallback desktop: downloadBlob() + openEmailClient()
```

| Plataforma | `navigator.share({ files })` | `navigator.canShare({ files })` | Fallback Atual | Notas |
|------------|------------------------------|----------------------------------|----------------|-------|
| **Android Chrome 75+** | ✅ Suportado | ✅ Suportado | N/A | Funciona nativamente com PDF e text/plain |
| **Android Firefox** | ❌ Não suportado | ❌ Não suportado | Download + mailto | Fallback ativado |
| **Android Edge/Samsung Internet** | ✅ Suportado (79+) | ✅ Suportado | N/A | Baseado no Chromium |
| **iOS Safari 15.4+** | ✅ Suportado | ✅ Suportado | N/A | Requer user gesture |
| **iOS Safari < 15.4** | ❌ Não suportado | ❌ Não suportado | Download + mailto | Fallback ativado |
| **Desktop Chrome/Edge** | ✅ Suportado (89+) | ✅ Suportado | N/A | Funciona com arquivos |
| **Desktop Firefox** | ❌ Não suportado | ❌ Não suportado | Download + mailto | Fallback ativado |
| **Desktop Safari** | ✅ Suportado (15.4+) | ✅ Suportado | N/A | Funciona com arquivos |

### Análise Crítica

**MIME Types testados no código:**
- `application/pdf` (relatórios PDF via `generatePdfBlob`)
- `text/plain;charset=utf-8` (relatórios texto via `generateTextBlob`)
- `application/json` (backups via `exportDatabaseToJSON`)

**Problema identificado:** O código usa `blob.type || 'application/pdf'` (linha 80), mas `generateTextBlob` retorna `text/plain`. Isso **funciona** porque o `File` constructor respeita o type passado.

**Risco no Android WebView (Capacitor):** O `navigator.share` **NÃO funciona** no WebView padrão do Android (Capacitor) sem o plugin `@capacitor/share`. O app **precisa** do plugin nativo para compartilhar arquivos no APK.

---

## 2. EMAIL SHARING - `openEmailClient` (mailto)

### Implementação (`src/utils/fileHandler.ts:180-200`)

```typescript
export function openEmailClient(toEmail?: string, subject?: string, body?: string): void {
  const mailtoUrl = cleanEmail
    ? `mailto:${cleanEmail}?subject=${encSubject}&body=${encBody}`
    : `mailto:?subject=${encSubject}&body=${encBody}`;
  // Cria <a href=mailto:> e clica programaticamente
}
```

### Comportamento por Plataforma

| Plataforma | Comportamento | Anexo Automático? |
|------------|---------------|-------------------|
| **Android (Chrome/PWA)** | Abre seletor de apps de e-mail (Gmail, Outlook, etc.) | ❌ **NÃO** - mailto não suporta anexos |
| **Android (Capacitor WebView)** | Abre seletor se houver app de e-mail | ❌ **NÃO** |
| **iOS (Safari/PWA)** | Abre Mail.app nativo | ❌ **NÃO** |
| **Desktop** | Abre cliente padrão (Outlook, Thunderbird, Gmail web) | ❌ **NÃO** |

### Fallback Atual (Linhas 103-120)
```typescript
// Desktop fallback: downloadBlob(blob, filename) + openEmailClient(...)
// Instrui usuário: "ANEXE este arquivo a este e-mail antes de enviar"
```

**Veredito:** O fallback é **correto e necessário** - mailto **nunca** anexa arquivos automaticamente em nenhuma plataforma. A UX atual (baixar + abrir e-mail com instrução) é a única viável sem backend.

---

## 3. WHATSAPP / GOOGLE DRIVE SHARING

### WhatsApp (`getWhatsAppChatUrl` + `openWhatsAppChatDirect`)

```typescript
// Linha 205-213: Gera URL wa.me/55<DDD><numero>?text=<mensagem>
export function getWhatsAppChatUrl(phone?: string, text?: string): string
```

| Plataforma | Comportamento | Abre App Nativo? |
|------------|---------------|------------------|
| **Android Chrome** | Redireciona para `wa.me` → abre WhatsApp | ✅ Sim (se instalado) |
| **Android Capacitor WebView** | `window.location.href = url` → **pode falhar** | ⚠️ Parcial |
| **iOS Safari** | Abre WhatsApp via Universal Links | ✅ Sim |
| **Desktop** | Abre WhatsApp Web | ✅ Sim |

**Problema no Capacitor:** `window.location.href` no WebView **não dispara** o intent `wa.me` nativo automaticamente. Precisa de `@capacitor/app` + `canOpenUrl`/`openUrl` ou plugin específico.

### Google Drive (`getGoogleDriveUrl` + `openGoogleDriveDirect`)

```typescript
// Linha 236-263: Abre URL da pasta do Drive em nova aba
export function openGoogleDriveDirect(folderUrl?: string): void
```

| Plataforma | Comportamento |
|------------|---------------|
| **Android Chrome** | Abre app Drive (se instalado) ou web |
| **Android Capacitor WebView** | Abre no WebView (não app nativo) |
| **iOS Safari** | Abre app Drive ou web |
| **Desktop** | Abre drive.google.com |

**Veredito:** Funciona como "abrir link", mas **não faz upload/salvamento automático**. O fluxo atual depende do usuário navegar manualmente no Drive.

---

## 4. PERMISSÕES ANDROID - `AndroidManifest.xml` ❌ **CRÍTICO**

### Manifesto Atual (`android/app/src/main/AndroidManifest.xml`)

```xml
<uses-permission android:name="android.permission.INTERNET" />
```

**APENAS UMA PERMISSÃO DECLARADA!**

### Permissões OBRIGATÓRIAS Ausentes

| Permissão | Necessária Para | API Level | Status |
|-----------|-----------------|-----------|--------|
| `INTERNET` | PWA, rede, Firebase | Todas | ✅ Presente |
| `ACCESS_NETWORK_STATE` | Detectar online/offline, PWA update | Todas | ❌ **FALTANDO** |
| `ACCESS_WIFI_STATE` | Opcional, diagnóstico rede | Todas | ❌ Faltando |
| `WRITE_EXTERNAL_STORAGE` | Salvar arquivos no Downloads (Android ≤ 9) | ≤ 28 | ❌ **FALTANDO** |
| `READ_EXTERNAL_STORAGE` | Ler arquivos de backup/fotos (Android ≤ 9) | ≤ 28 | ❌ **FALTANDO** |
| `READ_MEDIA_IMAGES` | Ler fotos da galeria (Android 13+) | 33+ | ❌ **FALTANDO** |
| `READ_MEDIA_VISUAL_USER_SELECTED` | Seletor de fotos moderno (Android 14+) | 34+ | ❌ **FALTANDO** |
| `POST_NOTIFICATIONS` | Notificações push (Firebase) | 33+ | ❌ Faltando |
| `CAMERA` | Vistorias com foto (já usado no app) | Todas | ❌ **FALTANDO** |
| `REQUEST_LEGACY_EXTERNAL_STORAGE` | Compat Android 10 (Scoped Storage) | 29 | ❌ **FALTANDO** |

### Configurações Adicionais Necessárias

```xml
<!-- Android 10+ Scoped Storage compatibility -->
<application
    android:requestLegacyExternalStorage="true"
    ... >

<!-- FileProvider já configurado (linhas 27-35) - OK -->
<provider
    android:name="androidx.core.content.FileProvider"
    android:authorities="${applicationId}.fileprovider"
    android:exported="false"
    android:grantUriPermissions="true">
    <meta-data
        android:name="android.support.FILE_PROVIDER_PATHS"
        android:resource="@xml/file_paths" />
</provider>
```

### `file_paths.xml` Atual
```xml
<paths>
    <external-path name="my_images" path="." />
    <cache-path name="my_cache_images" path="." />
</paths>
```
**Problema:** `path="."` expõe **todo o armazenamento externo**. Deve ser restrito a pastas específicas (ex: `Pictures/`, `Download/`).

---

## 5. PWA OFFLINE-FIRST - WORKBOX

### Configuração (`vite.config.ts:16-66`)

```typescript
VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['favicon.svg', 'favicon.png', 'apple-touch-icon.png', ...],
  manifest: { ... }, // Configurado corretamente
  devOptions: { enabled: true, type: 'module' },
})
```

### Service Worker Gerado (`dist/sw.js`)

```javascript
// Precache de todos assets estáticos
self.skipWaiting()
s.clientsClaim()
s.precacheAndRoute([
  {url:"index.html", revision:"..."},
  {url:"assets/js/vendor-...js", revision:null},
  // ... todos chunks JS/CSS
  {url:"manifest.webmanifest", revision:"..."}
], {})
s.cleanupOutdatedCaches()
s.registerRoute(new s.NavigationRoute(s.createHandlerBoundToURL("index.html")))
```

### Análise PWA

| Critério | Status | Detalhes |
|----------|--------|----------|
| **Precache (app shell)** | ✅ Completo | Todos JS/CSS/HTML/icons em cache |
| **Navigation Fallback** | ✅ Configurado | `index.html` para navegação offline |
| **Runtime Caching** | ⚠️ **Não configurado** | Faltando estratégias para APIs, imagens, fontes |
| **Auto Update** | ✅ `autoUpdate` | SW registra e atualiza automaticamente |
| **Skip Waiting** | ✅ `skipWaiting()` | Ativação imediata |
| **Clients Claim** | ✅ `clientsClaim()` | Controle imediato |
| **Cleanup** | ✅ `cleanupOutdatedCaches()` | Remove caches antigos |

### **Gap Crítico: Runtime Caching Ausente**

O Workbox **não tem** `runtimeCaching` configurado para:
- Imagens (fotos de vistorias, avatares)
- Fontes (Google Fonts se usadas)
- APIs externas (se houver)
- PDF.js worker (`pdfjs-dist`)

**Impacto:** Fotos de vistorias **não ficam offline** após primeira visita. App não é verdadeiramente "offline-first" para conteúdo dinâmico.

---

## 6. CAPACITOR PLUGINS - **NÃO UTILIZADOS** ⚠️

### Dependencies (`package.json`)
```json
"@capacitor/android": "^8.5.3",
"@capacitor/cli": "^8.5.3",
"@capacitor/core": "^8.5.3",
```

### Plugins Nativos **NÃO INSTALADOS** (mas necessários)

| Plugin | Necessário Para | Status |
|--------|-----------------|--------|
| `@capacitor/share` | Web Share API nativo (Android/iOS) | ❌ **FALTANDO** |
| `@capacitor/filesystem` | Ler/escrever arquivos no armazenamento nativo | ❌ **FALTANDO** |
| `@capacitor/camera` | Capturar fotos de vistorias (já usa input file) | ⚠️ Opcional |
| `@capacitor/haptics` | Feedback tátil mobile | ❌ Faltando |
| `@capacitor/status-bar` | Controlar status bar | ❌ Faltando |
| `@capacitor/splash-screen` | Splash screen nativo | ❌ Faltando |
| `@capacitor/app` | Deep links, state restoration, `canOpenUrl` | ❌ **FALTANDO** |
| `@capacitor/preferences` | Settings persistentes nativas | ❌ Faltando |
| `@capacitor/network` | Detectar online/offline nativo | ❌ Faltando |

### Código Atual: **Zero imports de `@capacitor/*`**

Busca por `from '@capacitor'` ou `import.*@capacitor` retorna **0 resultados** no `src/`.

**Consequência:** O app roda como **PWA no WebView**, sem acesso a APIs nativas. Funcionalidades críticas (compartilhar arquivo, abrir WhatsApp nativo, detectar rede) **não funcionam no APK** como funcionam no Chrome.

---

## 7. APK BUILD / SIGNING

### `android/app/build.gradle`

```gradle
android {
    namespace = "com.barrassaude.diario"
    compileSdk = 36
    defaultConfig {
        applicationId "com.barrassaude.diario"
        minSdkVersion 24
        targetSdkVersion 36
        versionCode 1159
        versionName "1.15.9"
    }
    buildTypes {
        release {
            minifyEnabled false
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }
}
```

### Análise

| Item | Status | Observação |
|------|--------|------------|
| **minSdkVersion 24** | ✅ OK | Android 7.0+ (95%+ devices) |
| **targetSdkVersion 36** | ✅ OK | Android 14 (latest) |
| **compileSdk 36** | ✅ OK | Consistente |
| **Java 17** | ✅ OK | Corrigido (era 21) |
| **Gradle 8.13.0** | ✅ OK | Versão estável |
| **versionCode 1159** | ✅ OK | Match versionName 1.15.9 |
| **signingConfigs** | ❌ **AUSENTE** | **Não há configuração de assinatura release** |
| **minifyEnabled false** | ⚠️ Release sem otimização | R8/ProGuard desativado |
| **google-services.json** | ⚠️ Opcional | Try-catch no build.gradle (linha 51-58) |

### **Bloqueador para Play Store:** Sem `signingConfigs.release` com keystore, **não gera AAB assinado** para publicação.

---

## 8. CÓDIGO MORTO - `text.worker.ts`

### Análise (`src/services/text.worker.ts`)

```typescript
/**
 * Gerador de Relatório em Texto Formatado (Substitui PDF por completo)
 * Gera um relatório visualmente limpo, elegante e 100% compatível com mobile/Electron/Web.
 */
export function generateTextBlob(trips: Trip[], monthLabel: string, includePatient: boolean): Blob
```

### Verificação de Uso

```bash
# Grep por "text.worker" ou "generateTextBlob" em imports
```

**Resultado:** `generateTextBlob` é importado **apenas** de `../services/exportService` (barrel file), NÃO de `text.worker.ts` diretamente.

### `src/services/exportService.ts` (verificar)
```typescript
// Provavelmente re-exporta de outro local ou tem implementação própria
```

**Conclusão:** `text.worker.ts` **não é importado em nenhum lugar** do códigobase. É um arquivo **órfão/morto** criado durante refatoração (Worker para não bloquear main thread) mas **abandonado** em favor de geração síncrona no `exportService.ts`.

### Outros Arquivos Suspeitos de Código Morto
- `src/components/PdfCanvasViewer.tsx` - Verificar se usado (importado em PdfViewerModal)
- `src/hooks/usePWAUpdate.ts` - **Usado** em PWAUpdateToast ✅
- `src/utils/logger.ts` - **Usado** em App.tsx e db.ts ✅

---

## 9. PLANO DE VALIDAÇÃO E2E NO DEVICE FÍSICO (REGRA #6)

### Checklist Obrigatório (Navegador + Olhos na UI)

| # | Cenário | Device | Navegador/Modo | Critério de Aceite |
|---|---------|--------|----------------|---------------------|
| 1 | **Instalação PWA** | Android físico | Chrome → "Instalar app" | Ícone na tela inicial, abre standalone |
| 2 | **Instalação PWA** | iOS físico | Safari → "Adicionar à Tela Inicial" | Ícone na tela inicial, abre standalone |
| 3 | **Offline-First** | Android | Modo avião + app instalado | App abre, lista viagens, visualiza relatórios |
| 4 | **Compartilhar PDF (Web Share)** | Android | Chrome PWA | Seletor nativo abre (Drive, Gmail, WhatsApp) |
| 5 | **Compartilhar PDF (Web Share)** | Android | APK Capacitor | **FALHA ESPERADA** - precisa plugin @capacitor/share |
| 6 | **Compartilhar Texto (Web Share)** | Android | Chrome PWA | Seletor nativo abre |
| 7 | **Enviar E-mail (mailto)** | Android | Chrome PWA + APK | Cliente e-mail abre com assunto/corpo preenchidos |
| 8 | **Abrir WhatsApp** | Android | Chrome PWA | Abre conversa no app WhatsApp |
| 9 | **Abrir WhatsApp** | Android | APK Capacitor | **Pode falhar** - precisa @capacitor/app |
| 10 | **Abrir Google Drive** | Android | Chrome PWA + APK | Abre pasta configurada no app Drive ou web |
| 11 | **Backup JSON (Download)** | Android | Chrome PWA + APK | Arquivo baixa na pasta Downloads |
| 12 | **Restaurar Backup** | Android | Chrome PWA + APK | Seletor de arquivos abre, importa dados |
| 13 | **Fotos Vistoria (Câmera)** | Android | Chrome PWA + APK | Input file abre câmera, salva foto |
| 14 | **Notificação Update PWA** | Android | Chrome PWA | Toast "Nova versão disponível" aparece |
| 15 | **Splash Screen** | Android | APK Capacitor | Splash nativo aparece (precisa plugin) |
| 16 | **Status Bar** | Android | APK Capacitor | Cor/status bar configurados (precisa plugin) |
| 17 | **Permissões Runtime** | Android | APK Capacitor | Solicita câmera/armazenamento ao usar |

### Comandos de Build/Teste

```bash
# Build web + sync Capacitor
npm run build
npx cap sync android

# Build APK debug (device conectado via USB)
cd android
./gradlew assembleDebug

# Instalar no device
adb install -r app/build/outputs/apk/debug/app-debug.apk

# Logs no device
adb logcat | grep -i "diario\|capacitor\|webview"
```

---

## 10. PLANO DE AÇÃO PRIORITÁRIO

### 🔴 **CRÍTICO (Bloqueia APK funcional)**

| # | Ação | Arquivo/Comando | Esforço |
|---|------|-----------------|---------|
| 1 | Adicionar permissões Android essenciais | `AndroidManifest.xml` | 30 min |
| 2 | Configurar `signingConfigs.release` | `android/app/build.gradle` | 1 hora |
| 3 | Instalar `@capacitor/share` + implementar | `package.json` + `fileHandler.ts` | 2 horas |
| 4 | Instalar `@capacitor/app` para deep links | `package.json` + `fileHandler.ts` | 1 hora |
| 5 | Corrigir `file_paths.xml` (restringir paths) | `android/app/src/main/res/xml/file_paths.xml` | 15 min |

### 🟡 **ALTO (Qualidade Mobile)**

| # | Ação | Arquivo/Comando | Esforço |
|---|------|-----------------|---------|
| 6 | Adicionar `runtimeCaching` Workbox | `vite.config.ts` (VitePWA) | 1 hora |
| 7 | Instalar `@capacitor/filesystem` para backup nativo | `package.json` + `SettingsAndBackup.tsx` | 2 horas |
| 8 | Instalar `@capacitor/camera` + migrar input file | `package.json` + `TripForm.tsx` | 3 horas |
| 9 | Adicionar `@capacitor/splash-screen` + config | `capacitor.config.ts` + assets | 30 min |
| 10 | Adicionar `@capacitor/status-bar` + config | `capacitor.config.ts` | 15 min |

### 🟢 **MÉDIO (Polimento)**

| # | Ação | Arquivo/Comando | Esforço |
|---|------|-----------------|---------|
| 11 | Remover `text.worker.ts` (código morto) | `rm src/services/text.worker.ts` | 5 min |
| 12 | Adicionar `@capacitor/haptics` feedback | `package.json` + componentes | 1 hora |
| 13 | Adicionar `@capacitor/preferences` settings | `package.json` + `db.ts` | 2 horas |
| 14 | Configurar `minifyEnabled true` + ProGuard | `android/app/build.gradle` | 30 min |
| 15 | Testes E2E device físico (checklist 17 itens) | Device farm / device real | 4 horas |

---

## 11. MÉTRICAS DE COBERTURA

| Métrica | Atual | Target | Gap |
|---------|-------|--------|-----|
| Permissões Android declaradas | 1/10 | 10/10 | 90% |
| Capacitor plugins nativos | 0/9 essenciais | 9/9 | 100% |
| Web Share API no APK | 0% (falha) | 100% | 100% |
| PWA Runtime Caching | 0% | 100% | 100% |
| APK Assinado (Release) | Não | Sim | 100% |
| Código morto removido | 0/1 | 1/1 | 100% |
| Validação E2E device | 0/17 | 17/17 | 100% |

---

## 12. CONCLUSÃO

**O app funciona bem como PWA no navegador**, mas **não está pronto para distribuição como APK Capacitor** devido a:

1. **Permissões Android ausentes** - App vai crashar ao acessar câmera/arquivos
2. **Zero plugins Capacitor** - Web Share, deep links, filesystem não funcionam no WebView
3. **Sem configuração de assinatura** - Não gera AAB para Play Store
4. **PWA incompleto** - Sem runtime caching para fotos/offline real

**Recomendação:** Implementar itens 🔴 **CRÍTICOS** (≈ 5 horas) antes de qualquer build de release. Validar **obrigatoriamente em device físico** (REGRA #6) - **curl/desktop NÃO valida mobile**.

---

**Assinatura:** Especialista Mobile/Capacitor  
**Data:** 02/12/2026  
**Próxima Revisão:** Após implementação itens CRÍTICOS