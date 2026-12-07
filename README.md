# 🚑 Diário de Bordo - Saúde Barra Velha (SC)

> **Aplicativo Oficial de Registro de Viagens e Controle de Frotas do Transporte Sanitário Municipal de Barra Velha - SC**  
> **Versão:** `1.15.13` | **Arquitetura:** `Offline-First PWA & Android Nativo (Capacitor)`

---

## 📌 Visão Geral do Sistema

O **Diário de Bordo - Saúde Barra Velha** é um aplicativo móvel e PWA desenvolvido sob medida para os motoristas e coordenadores da Secretaria Municipal de Saúde de Barra Velha (SC). Ele digitaliza completamente a prancheta física de viagens do transporte sanitário, permitindo que os condutores registrem saídas, paradas, abastecimentos, odômetro, vistorias de avarias com fotos, presença de pacientes e controle de horas extras de forma **100% offline**, com sincronização transparente e exportação imediata.

---

## ✨ Funcionalidades Principais

### 🚐 1. Registro Completo de Viagens (Diário de Bordo)
- **Informações do Condutor e Veículo**: Seleção rápida de motorista, veículo e placa.
- **Odômetro e Combustível**: Registro do KM inicial, KM final, KM rodados e nível de combustível (Vazio, 1/4, 1/2, 3/4, Cheio).
- **Itinerário e Paradas Múltiplas**: Adição de cidades e instituições de saúde visitadas (ex: PA 24h, CEPON, Hospital São José, etc.).
- **Vistoria de Avarias com Fotos**: Registro visual de avarias pré-existentes ou ocorridas durante o trajeto, com captura de câmera/galeria.
- **Comparecimento do Paciente**: Marcação caso o paciente não compareça no ponto determinado, com justificativa e foto do local.
- **Serviços Extras**: Registro de ocorrências ou atendimentos complementares no trajeto.
- **Privacidade e LGPD**: Opção ativável para registro seguro de nome de paciente e finalidade médica.

### ⏱️ 2. Controle de Horas Extras e Banco de Horas
- Lançamento de viagens em horários extraordinários, plantões e folgas.
- Cálculo automático de horas trabalhadas, horas extras (50%/100%), horas noturnas e débitos de banco de horas.
- Apuração mensal e relatório sintético para a coordenação.

### 📄 3. Geração e Exportação de Relatórios Inteligentes
- **Relatório em Texto Formatado (`.txt`)**: Gerador em UTF-8 BOM (`\uFEFF`) que produz um documento visualmente estruturado, 100% compatível com Android, iOS e Windows sem erros de acentuação (*mojibake*).
- **Planilha Excel Oficial (`.xlsx`)**: Exportação tabulada completa de dados mensais para auditoria administrativa.
- **Envio Direto via WhatsApp e Google Drive**: Compartilhamento pelo seletor nativo do Android (`@capacitor/share`) com anexo direto para a coordenação ou salvamento automático na pasta `Documents` do aparelho (`@capacitor/filesystem`).

### ⚙️ 4. Cadastros Permanentes e Backup
- **Gerenciador de Cadastros**: Adição e edição de Motoristas, Veículos, Cidades e Instituições de Saúde.
- **Backup e Restauração em JSON**: Exportação e importação completa de dados locais para troca de aparelho ou prevenção de perdas.
- **Painel de Diagnóstico em Tempo Real**: Módulo de testes na aba *Ajustes* para verificar saúde do IndexedDB, permissão de gravação em disco e conexões.

---

## 🛠️ Tecnologias Utilizadas

- **Core**: [React 19](https://react.dev/), [TypeScript](https://www.typescriptlang.org/)
- **Build & Bundle**: [Vite](https://vitejs.dev/)
- **Estilização**: [Tailwind CSS v4](https://tailwindcss.com/)
- **Mobile Runtime**: [Capacitor 8](https://capacitorjs.com/) (`@capacitor/android`, `@capacitor/filesystem`, `@capacitor/share`)
- **Banco de Dados Local**: [IndexedDB](https://developer.mozilla.org/pt-BR/docs/Web/API/IndexedDB_API) via [idb](https://github.com/jakearchibald/idb)
- **Ícones**: [Lucide React](https://lucide.dev/)
- **Geração de Planilhas**: [SheetJS (xlsx)](https://sheetjs.com/)
- **Validação de Schemas**: [Zod](https://zod.dev/)

---

## 🚀 Como Executar e Compilar o Projeto

### Pré-requisitos
- **Node.js**: `v20+`
- **JDK**: `Java 17` (configurado no ambiente do Android Studio)
- **Android Studio / SDK**: Android SDK Build-Tools

### 1. Instalar Dependências
```bash
npm install
```

### 2. Executar em Modo de Desenvolvimento (Web / PWA)
```bash
npm run dev
```
O aplicativo estará disponível em `http://localhost:3000`.

### 3. Compilar Projeto Web para Produção
```bash
npm run build
```

### 4. Sincronizar Assets com o Projeto Android (Capacitor)
```bash
npx cap sync android
```

### 5. Compilar APK Nativo Android via Gradle
```bash
cd android
.\gradlew assembleDebug
```
O arquivo APK gerado estará em:
`android/app/build/outputs/apk/debug/app-debug.apk`

*(O APK da versão estável `Diario_Saude_BV_v1.15.13.apk` também se encontra salvo na raiz do repositório).*

---

## 📱 Estrutura do Repositório

```text
├── android/                   # Projeto nativo Android (Capacitor & Gradle)
├── src/                       # Código-fonte da aplicação React/TypeScript
│   ├── components/            # Componentes de UI (Formulários, Relatórios, Modais)
│   ├── services/              # Serviços de Banco de Dados (IndexedDB) e Exportação
│   ├── utils/                 # Manipuladores de Arquivos Nativos, Formatadores e Logger
│   ├── types/                 # Definições de Tipos TypeScript e Constantes de Versão
│   ├── App.tsx                # Componente Principal e Carregamento do Sistema
│   └── main.tsx               # Ponto de Entrada da Aplicação
├── Diario_Saude_BV_v1.15.13.apk # APK pré-compilado para testes diretos no celular
├── capacitor.config.json      # Configurações do Capacitor
├── vite.config.ts             # Configurações do Vite e PWA
├── package.json               # Dependências e scripts do projeto
└── README.md                  # Documentação do Projeto
```

---

## 📄 Licença e Uso

Desenvolvido para uso exclusivo no âmbito da **Secretaria Municipal de Saúde de Barra Velha - SC**.  
Todos os direitos reservados.
