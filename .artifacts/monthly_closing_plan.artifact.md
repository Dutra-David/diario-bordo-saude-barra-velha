# 📅 Plano de Implementação: Fechamento Mensal & Sincronização Automática

**Objetivo:** Criar um fluxo automatizado e seguro de fechamento de mês para o Diário de Bordo, permitindo backup na nuvem, envio de relatório consolidado (E-mail/WhatsApp/Drive) e opção de limpeza/arquivamento de dados antigos após o encerramento do mês.

---

## 🧭 Visão Geral do Fluxo de Fechamento

```mermaid
graph TD
    Start["🚀 App inicia ou usuário acessa Relatório"] --> CheckMonth["🔍 Verifica meses anteriores com viagens cadastradas"]

    CheckMonth --> IsComplete{"Mês anterior já foi fechado?"}

    IsComplete -->|"Não (Ex: Passaram 10 dias do mês novo)"| Alert["🔔 Alerta de Fechamento Pendente\n'Deseja fazer o backup e fechar o mês [Nome]?'"]
    IsComplete -->|"Sim ou em dia"| Normal["Operação normal"]

    Alert --> UserAction{"Escolha do Motorista"}

    UserAction -->|"Fazer Backup e Enviar"| Send["📤 Gera Relatório .txt + Backup JSON\n• Envia via WhatsApp / E-mail / Drive"]
    Send --> AskClear["🧹 Deseja limpar as viagens deste mês do aparelho para liberar espaço?"]

    AskClear -->|"Sim"| ClearDB["Deleta viagens do mês fechado localmente (mantendo backup externo)"]
    AskClear -->|"Não"| Keep["Mantém tudo armazenado localmente"]
```

---

## 📋 Especificação Técnica por Módulo

### 1. Serviço de Detecção de Fechamento (`src/services/monthlyClosingService.ts`)
- Analisa a lista de viagens cadastradas (`trips`).
- Identifica meses anteriores que possuem registros.
- Retorna uma lista de "Meses Pendentes de Fechamento" (ex: se estamos em abril, identifica viagens de março que ainda não tiveram fechamento registrado).

### 2. Componente de Alerta de Fechamento (`src/components/MonthlyClosingBanner.tsx`)
- Um banner elegante e não-intrusivo exibido na tela inicial (`TripsList.tsx`) quando há um mês anterior pendente de fechamento.
- Oferece o botão: **"🚀 Fazer Fechamento e Backup de [Mês]"**.

### 3. Modal de Opções de Fechamento (`src/components/MonthlyClosingModal.tsx`)
- Mostra o resumo do mês (Total de viagens, KM rodado).
- Botões de envio rápido:
  - 📤 Enviar Relatório via WhatsApp
  - ✉️ Enviar para E-mail da Coordenação
  - 💾 Salvar Backup Completo no Google Drive / Aparelho
- Botão final: **"Concluir Fechamento e Limpar Aparelho"** (com confirmação dupla para segurança).

---

## 🧪 Critérios de Aceitação e Testes (QA)
1. **Detecção Precisa**: O app identifica corretamente quando há viagens de meses passados sem fechamento.
2. **Segurança contra Perda de Dados**: O sistema obriga o motorista a realizar o download/backup do relatório antes de permitir qualquer limpeza de dados locais.
3. **Persistência**: O estado de "Mês Fechado" é salvo no IndexedDB para que o alerta não reapareça para o mesmo mês.
