# Auditoria Build/Deploy/CI - Diário de Bordo Saúde Barra Velha

**Data:** 02/12/2026 | **Versão analisada:** 1.15.9 | **Stack:** React 19 + Vite 8 + Capacitor 8 + Gradle 8.13

---

## ✅ RESUMO EXECUTIVO

| Área | Status | Criticidade |
|------|--------|-------------|
| Vite Build Production | ✅ Funcionando | Baixa |
| Capacitor Sync Android | ✅ Funcionando | Baixa |
| Gradle/Android Config | ✅ Configurado | Baixa |
| **Assinatura APK (Release)** | ❌ **NÃO CONFIGURADO** | **CRÍTICA** |
| Versionamento (sync) | ⚠️ Parcial (versionCode) | Média |
| **PWA Icons/Assets** | ❌ **ÍCONES AUSENTES** | **ALTA** |
| TypeScript/ESLint | ⚠️ TS OK / ESLint ausente | Média |
| CI/CD GitHub Actions | ⚠️ Parcial (falta Android build) | Média |

**Veredito:** Build roda localmente, mas **NÃO está pronto para release em loja** (assinatura + ícones PWA faltando).

---

## 1. VITE BUILD PRODUCTION

### Configuração (`vite.config.ts`)
```typescript
build: {
  target: 'es2022'        // ✅ Moderno
  minify: 'esbuild'       // ✅ Rápido
  cssCodeSplit: true      // ✅ CSS separado
  sourcemap: false        // ✅ Produção limpa
  chunkSizeWarningLimit: 1000
  rollupOptions: {
    output: {
      manualChunks: 8 chunks definidos  // ✅ Code splitting agressivo
      chunkFileNames: 'assets/js/[name]-[hash].js'
      entryFileNames: 'assets/js/[name]-[hash].js'
      assetFileNames: 'assets/[ext]/[name]-[hash].[ext]'
    }
  }
  esbuild: { drop: ['console', 'debugger'], pure: ['console.log'] }  // ✅ Limpeza
}
```

### Chunks Gerados (Build Real)
| Chunk | Tamanho | Gzip | Categoria |
|-------|---------|------|-----------|
| react-vendor | 233.90 kB | 74.55 kB | React core |
| pdfjs-vendor | 436.89 kB | 132.83 kB | **MAIOR - PDF.js** |
| vendor | 91.84 kB | 27.09 kB | Demais vendors |
| router-vendor | (incluso) | - | React Router |
| ui-vendor | (incluso) | - | Lucide + Motion |
| pdf-vendor | (incluso) | - | jsPDF |
| excel-vendor | (incluso) | - | xlsx |
| db-vendor | 3.32 kB | 1.37 kB | idb |

### ✅ Pontos Positivos
- Build em **857ms** (muito rápido)
- 19 entries precacheados pelo Workbox (1005 KiB)
- Service Worker gerado (`sw.js` + `workbox-*.js`)
- Hash nos filenames para cache busting
- Console/debugger removidos em produção

### ⚠️ Observações
- `pdfjs-vendor` com **437 kB** (133 kB gzip) - considerar lazy load do PDF viewer
- `target: 'es2022'` exige Android 10+ (API 29) para WebView nativo; app usa minSdk 24 → **OK, Capacitor usa WebView atualizável**

---

## 2. CAPACITOR SYNC ANDROID

### `capacitor.config.ts`
```typescript
{
  appId: 'com.barrassaude.diario',
  appName: 'Diário Saúde BV',
  webDir: 'dist'  // ✅ Correto
}
```

### Verificação Pós-Sync (`npx cap sync android`)
| Item | Status | Detalhes |
|------|--------|----------|
| `webDir: 'dist'` | ✅ | Copiado para `android/app/src/main/assets/public` |
| Assets públicos | ✅ | index.html, manifest.webmanifest, sw.js, workbox.js |
| `capacitor.config.json` | ✅ | Gerado em assets |
| `capacitor.plugins.json` | ✅ | Gerado (vazio - sem plugins nativos) |
| Cordova plugins | ✅ | `capacitor-cordova-android-plugins` linkado |

### ⚠️ Ausente
- **Plugins Capacitor nativos** (Camera, Filesystem, Share, etc.) - não instalados
- `server.androidScheme: 'https'` - não configurado (padrão `http`)

---

## 3. GRADLE / ANDROID CONFIG

### Versões (`android/variables.gradle`)
```groovy
minSdkVersion = 24           // Android 7.0 ✅
compileSdkVersion = 36       // Android 14 ✅ (latest)
targetSdkVersion = 36        // Android 14 ✅
```

### Java Toolchain
| Arquivo | sourceCompatibility | targetCompatibility | Status |
|---------|---------------------|---------------------|--------|
| `android/app/build.gradle` | JavaVersion.VERSION_17 | JavaVersion.VERSION_17 | ✅ |
| `android/app/capacitor.build.gradle` | JavaVersion.VERSION_17 | JavaVersion.VERSION_17 | ✅ |
| `android/capacitor-cordova-android-plugins/build.gradle` | JavaVersion.VERSION_17 | JavaVersion.VERSION_17 | ✅ |

### AGP (Android Gradle Plugin)
- `com.android.tools.build:gradle:8.13.0` ✅ (latest stable)
- `com.google.gms:google-services:4.4.4` ✅ (para FCM - opcional)

### `android/app/build.gradle` - Pontos Críticos
```groovy
buildTypes {
    release {
        minifyEnabled false           // ⚠️ R8/ProGuard DESABILITADO
        proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
    }
}
```

**⚠️ `minifyEnabled false`** - Código não ofuscado/otimizado no release. Recomendado: `true` + regras ProGuard.

---

## 4. ASSINATURA APK (RELEASE) - ❌ CRÍTICO

### Estado Atual
| Item | Status |
|------|--------|
| `signingConfigs` no `build.gradle` | ❌ **AUSENTE** |
| Arquivo `.keystore` / `.jks` | ❌ **NÃO ENCONTRADO** |
| `storePassword` / `keyPassword` / `keyAlias` | ❌ **NÃO CONFIGURADO** |
| `gradle.properties` com credenciais | ❌ **AUSENTE** |
| CI/CD com keystore | ❌ **NÃO PREPARADO** |

### Impacto
- **Impossível gerar AAB/APK assinado para Play Store**
- Build `./gradlew assembleRelease` gera APK **não assinado** (`app-release-unsigned.apk`)
- Debug usa chave debug padrão (`debug.keystore` gerado automaticamente)

### Ação Requerida
```bash
# 1. Gerar keystore (executar UMA vez, guardar com segurança)
keytool -genkeypair -v -keystore release.keystore -alias diariosaude \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass <STORE_PASS> -keypass <KEY_PASS> \
  -dname "CN=Diário Saúde, O=Barra Velha, C=BR"
```

```groovy
// 2. Adicionar em android/app/build.gradle
android {
    signingConfigs {
        release {
            storeFile file("../release.keystore")
            storePassword System.getenv("KEYSTORE_STORE_PASS") ?: project.findProperty("keystoreStorePass")
            keyAlias "diariosaude"
            keyPassword System.getenv("KEYSTORE_KEY_PASS") ?: project.findProperty("keystoreKeyPass")
        }
    }
    buildTypes {
        release {
            minifyEnabled true
            signingConfig signingConfigs.release
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }
    }
}
```

```properties
# 3. CI/CD - GitHub Secrets (NUNCA commitar)
KEYSTORE_STORE_PASS=***
KEYSTORE_KEY_PASS=***
KEYSTORE_BASE64=<base64 do release.keystore>
```

---

## 5. VERSIONAMENTO - ⚠️ PARCIAL

### Sincronia Atual
| Fonte | versionName | versionCode | Notas |
|-------|-------------|-------------|-------|
| `package.json` | `1.15.9` | - | Fonte de verdade |
| `android/app/build.gradle` | `"1.15.9"` | `1159` | **Divergente** |

### Problema do `versionCode`
```
package.json: 1.15.9  →  esperado: 1015009 (1*1M + 15*1K + 9)
build.gradle:          →  atual:     1159 (apenas remove pontos)
```
**Risco:** Play Store rejeita versionCode menor que anterior. Próximo patch (1.15.10) → 11510 < 1159? **NÃO**, mas 1.16.0 → 1160 > 1159 OK. Porém semântica quebrada.

### Recomendação: Script de Sync Automático
```json
// package.json - adicionar script
"version:android": "node scripts/sync-version.js"
```

```javascript
// scripts/sync-version.js
const fs = require('fs');
const pkg = JSON.parse(fs.readFileSync('package.json'));
const [major, minor, patch] = pkg.version.split('.').map(Number);
const versionCode = major * 1000000 + minor * 1000 + patch;

let gradle = fs.readFileSync('android/app/build.gradle', 'utf8');
gradle = gradle.replace(/versionCode \d+/, `versionCode ${versionCode}`);
gradle = gradle.replace(/versionName "[\d.]+"/, `versionName "${pkg.version}"`);
fs.writeFileSync('android/app/build.gradle', gradle);
console.log(`Synced: ${pkg.version} → versionCode ${versionCode}`);
```

---

## 6. PWA ASSETS - ❌ ÍCONES AUSENTES

### Referenciados mas Inexistentes
| Arquivo | Referenciado em | Existe em `public/` | Existe em `dist/` |
|---------|-----------------|---------------------|-------------------|
| `icon-192.png` | `vite.config.ts` + `manifest.json` | ❌ | ❌ |
| `icon-512.png` | `vite.config.ts` + `manifest.json` | ❌ | ❌ |
| `icon-maskable-512.png` | `vite.config.ts` + `manifest.json` | ❌ | ❌ |
| `apple-touch-icon.png` | `vite.config.ts` + `manifest.json` | ❌ | ❌ |
| `favicon.svg` | Ambos | ✅ | ✅ |

### `public/manifest.json` - Completo ✅
- Shortcuts definidos (Nova Viagem, Relatório, Horas Extras)
- Icons array completo com purposes `any` + `maskable`
- `display: standalone`, `orientation: portrait`

### `vite.config.ts` PWA Plugin
```typescript
VitePWA({
  registerType: 'autoUpdate',
  includeAssets: ['favicon.svg', 'favicon.png', 'apple-touch-icon.png', 
                  'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'],
  manifest: { ... },  // Duplicado com public/manifest.json
  devOptions: { enabled: true, type: 'module' }
})
```

### Ação Requerida
```bash
# Gerar ícones PWA (usar ferramenta como pwa-asset-generator)
npx pwa-asset-generator public/favicon.svg public \
  --icon-only --manifest public/manifest.json \
  --opaque true --background "#1e3a8a" \
  --sizes "192,512" --maskable
```
Ou criar manualmente: 192×192, 512×512 (maskable + any), 180×180 (apple-touch-icon).

---

## 7. TYPESCRIPT / ESLINT

### TypeScript (`tsconfig.json`)
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "noEmit": true,
    "strict": true,          // ⚠️ IMPLÍCITO (não explícito)
    "skipLibCheck": true,
    "jsx": "react-jsx"
  }
}
```

### Resultado `npm run lint` (tsc --noEmit)
```
✅ PASSOU - 0 erros
```

### ESLint - ❌ NÃO CONFIGURADO
| Item | Status |
|------|--------|
| `eslint.config.js` (flat config) | ❌ **ARQUIVO NÃO EXISTE** |
| `package.json` script `lint` | Executa `tsc --noEmit` (não ESLint) |
| `eslint` nos devDependencies | ❌ Ausente |
| `@typescript-eslint/*` | ❌ Ausente |

### Recomendação: Adicionar ESLint Flat Config
```bash
pnpm add -D eslint @eslint/js typescript-eslint eslint-plugin-react-hooks eslint-plugin-react-refresh
```

```javascript
// eslint.config.js
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'android', 'coverage'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': 'warn',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
    },
  }
);
```

```json
// package.json
"scripts": {
  "lint": "eslint . --ext .ts,.tsx",
  "lint:fix": "eslint . --ext .ts,.tsx --fix",
  "typecheck": "tsc --noEmit"
}
```

---

## 8. CI/CD PIPELINE - GITHUB ACTIONS

### Workflow Atual (`.github/workflows/ci.yml`)
```yaml
jobs:
  lint-and-typecheck:  # ✅ TS check
  build:               # ✅ Vite build + upload dist
  test:                # ✅ Vitest + coverage + PR comment
  accessibility:       # ✅ axe-core tests
  all-checks:          # ✅ Gate final
```

### ✅ Pontos Fortes
- Matrix jobs paralelos (lint, build, test, a11y)
- Cache pnpm + Node 20
- Coverage comentado no PR
- Gate `all-checks` obrigatório

### ❌ Lacunas Críticas para Release
| Lacuna | Impacto |
|--------|---------|
| **Android Build job** | Não gera AAB/APK no CI |
| **Assinatura no CI** | Keystore não configurado nos secrets |
| **Version bump automático** | Manual, propenso a erro |
| **Release workflow** | Não existe (tag → build → artifact → Play Store) |
| **Dependabot/renovate** | Não configurado |

### Pipeline Recomendado (Adicionar `.github/workflows/release.yml`)
```yaml
name: Release Android
on:
  workflow_dispatch:
    inputs:
      version:
        description: 'Version (ex: 1.16.0)'
        required: true
      track:
        description: 'Play Store track'
        type: choice
        options: [internal, alpha, beta, production]
        default: internal

jobs:
  build-android:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      id-token: write
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'pnpm' }
      - uses: pnpm/action-setup@v4
        with: { version: 9, run_install: false }
      - run: pnpm install --frozen-lockfile
      - run: pnpm build
      - run: pnpm version:android  # Sync versionCode
      
      - name: Setup Java 17
        uses: actions/setup-java@v4
        with: { distribution: 'temurin', java-version: '17' }
      
      - name: Decode Keystore
        env: { KEYSTORE_BASE64: ${{ secrets.KEYSTORE_BASE64 }} }
        run: echo "$KEYSTORE_BASE64" | base64 -d > android/app/release.keystore
      
      - name: Build AAB
        env:
          KEYSTORE_STORE_PASS: ${{ secrets.KEYSTORE_STORE_PASS }}
          KEYSTORE_KEY_PASS: ${{ secrets.KEYSTORE_KEY_PASS }}
        run: |
          cd android
          ./gradlew bundleRelease
      
      - name: Upload AAB
        uses: actions/upload-artifact@v4
        with: { name: app-release.aab, path: android/app/build/outputs/bundle/release/*.aab }
      
      - name: Deploy to Play Store
        if: inputs.track != 'internal'
        uses: r0adkll/upload-google-play@v1
        with:
          serviceAccountJsonPlainText: ${{ secrets.PLAY_STORE_SERVICE_ACCOUNT }}
          packageName: com.barrassaude.diario
          releaseFiles: android/app/build/outputs/bundle/release/app-release.aab
          track: ${{ inputs.track }}
          status: draft
```

---

## 9. CHECKLIST DE RELEASE (PRÉ-BUILD → PÓS-BUILD)

### 🔴 PRÉ-BUILD (Obrigatório antes de qualquer release)
- [ ] **Keystore existe** em `android/app/release.keystore` (ou CI secrets)
- [ ] `signingConfigs.release` configurado no `build.gradle`
- [ ] `minifyEnabled true` no `buildTypes.release`
- [ ] ProGuard rules em `proguard-rules.pro` (regras para React/Capacitor)
- [ ] **Ícones PWA gerados**: 192, 512, 512-maskable, 180-apple-touch
- [ ] `versionCode` sincronizado com `package.json` (script `version:android`)
- [ ] `CHANGELOG.md` atualizado
- [ ] Testes passando: `npm run lint && npm run typecheck && npm run test`

### 🟡 BUILD (Comandos)
```bash
# Local
npm run build
cd android && ./gradlew clean bundleRelease

# CI (GitHub Actions)
# Trigger: workflow_dispatch com version + track
```

### 🟢 PÓS-BUILD (Validação)
- [ ] AAB gerado em `android/app/build/outputs/bundle/release/app-release.aab`
- [ ] **Validar AAB**: `bundletool validate --bundle=app-release.aab`
- [ ] **Testar instalação**: `bundletool install --bundle=app-release.aab`
- [ ] **Verificar assinatura**: `apksigner verify --print-certs app-release.aab`
- [ ] **Verificar versionCode/versionName**: `aapt dump badging app-release.aab`
- [ ] Upload no Play Console (track interno → alpha → beta → production)

### 🔵 VALIDAÇÃO PÓS-DEPLOY (Regra #6 - Interface do Usuário)
- [ ] Instalar via Play Store (track interno) em dispositivo real
- [ ] Testar fluxos críticos: Login → Nova Viagem → Relatório → Export PDF/Excel
- [ ] Verificar PWA: "Adicionar à tela inicial" funciona, ícones aparecem
- [ ] Verificar Service Worker: Offline-first carrega dados
- [ ] Testar notificações (se FCM configurado)

---

## 10. AÇÕES PRIORITÁRIAS (ORDEM)

| Prioridade | Ação | Esforço | Responsável |
|------------|------|---------|-------------|
| **P0** | Gerar keystore + configurar `signingConfigs` | 30 min | Build/Deploy |
| **P0** | Gerar ícones PWA (192, 512, maskable, apple-touch) | 15 min | Build/Deploy |
| **P1** | Adicionar script `version:android` para sync versionCode | 15 min | Build/Deploy |
| **P1** | Habilitar `minifyEnabled true` + ProGuard rules | 30 min | Build/Deploy |
| **P1** | Criar workflow `release.yml` para Play Store | 1 hora | Build/Deploy |
| **P2** | Configurar ESLint flat config + script `lint` real | 30 min | Build/Deploy |
| **P2** | Adicionar job Android build no CI (sem deploy) | 45 min | Build/Deploy |
| **P3** | Lazy-load PDF.js (reduzir chunk principal) | 1 hora | Performance |

---

## 11. ARQUIVOS MODIFICADOS / CRIADOS NECESSÁRIOS

```
android/app/release.keystore           # NOVO (não commitar - CI secrets)
android/app/proguard-rules.pro         # NOVO (regras R8)
scripts/sync-version.js                # NOVO
.github/workflows/release.yml          # NOVO
eslint.config.js                       # NOVO
public/icon-192.png                    # NOVO
public/icon-512.png                    # NOVO
public/icon-maskable-512.png           # NOVO
public/apple-touch-icon.png            # NOVO
```

---

**Auditoria concluída.** Build roda localmente, mas **release para Play Store bloqueado** por assinatura e ícones PWA. Estimativa para pronto: **2-3 horas** com itens P0+P1.