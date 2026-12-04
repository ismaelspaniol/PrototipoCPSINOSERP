# SRP Vale — Sistema de Gestão de Atas de Registro de Preços (CPVALES)

Protótipo navegável de um **Sistema de Gestão de Atas de Registro de Preços (SRP)** desenvolvido em React, TypeScript e Tailwind CSS para um Consórcio Público do **Vale do Sinos / Vale Germânico (RS)**, conforme diretrizes da **Lei nº 14.133/2021**, **Decreto nº 11.462/2023**, **LGPD** e transparência pública (PNCP / LicitaCon TCE-RS).

---

## Resumo Completo de Funcionalidades

### 1. Identidade Institucional, Acessibilidade e Acesso
- **Barra Superior de Utilidades e Acessibilidade:**
  - Controles funcionais de tamanho de fonte (`A-`, `Padrão`, `A+`).
  - Alternância real para o tema de **Alto Contraste** em toda a interface.
  - Acesso rápido ao **Portal da Transparência** e ao aviso institucional de **LGPD** (modais interativos).
  - Filete decorativo tricolor regional (preto, vermelho e dourado) mantendo o restante da interface sóbria e corporativa.
- **Tela de Login Institucional com 2FA:**
  - Autenticação com e-mail/senha, segundo passo visual de verificação em duas etapas (código de 6 dígitos) e aviso de privacidade (LGPD).
  - Botão **Entrar direto (Modo Demo)** para apresentações rápidas.
- **Seletor Rápido "Simular Perfil" e Notificações:**
  - Alternância instantânea entre **Consórcio**, **Município**, **Fornecedor** e **Administrador**, adaptando menus, ações e permissões em tempo real.
  - Sino de notificações com alertas de atas a vencer, saldos baixos e status de reservas, com navegação direta ao recurso.

### 2. Dashboard Gerencial
- **Indicadores (KPIs):** Atas Vigentes, Reservas Pendentes, Atas a Vencer em 30 dias e Volume Executado.
- **Consumo por Município:** gráfico comparativo de execução financeira dos 9 municípios consorciados da região (*Novo Hamburgo, São Leopoldo, Campo Bom, Estância Velha, Dois Irmãos, Ivoti, Nova Hartz, Morro Reuter e Lindolfo Collor*).
- **Painel de Alertas Recentes:** lista de eventos prioritários com atalho direto para a ata ou fila correspondente.

### 3. Atas de Registro de Preços e Controle de Saldos
- **Lista de Atas:** busca textual e filtros por status (*Vigente*, *A Vencer*, *Encerrada* e *Cancelada*).
- **Cadastro e Importação do PNCP:**
  - Modal **Nova Ata** para cadastro manual.
  - Modal **Importar do PNCP** que simula a consulta por número de contratação no Portal Nacional de Contratações Públicas e preenche a ata automaticamente.
- **Detalhe da Ata em 4 Abas:**
  - **Dados Gerais:** número do processo, pregão eletrônico, vigência, fornecedores e anexos em PDF simulados com visualização e download.
  - **Lotes e Itens:** catálogo, unidade de medida, valor unitário, quantidade registrada e consumida.
  - **Aditivos, Prorrogações e Cancelamentos:** linha do tempo cronológica de eventos e modal para registrar novo aditivo, prorrogação, reequilíbrio ou cancelamento.
  - **Saldos por Município:** tabela com Quantidade Registrada, Consumida e Saldo Disponível em tempo real por ente consorciado, barra de progresso visual e modal **Remanejar Saldo** entre municípios com atualização imediata.
- **Módulo de Controle de Saldos:** visão consolidada de saldos por ata e município, com histórico completo de remanejamentos efetuados.

### 4. Reservas, Autorizações de Fornecimento (AF) e Adesões (Carona)
- **Área do Município:** visão dedicada no perfil *Município* com atas vigentes, saldo disponível por item, histórico de consumo, documentos e botão **Solicitar Reserva de Quantitativo** (com reserva automática de saldo).
- **Fila do Consórcio:** aprovação, rejeição e opção **Cancelar / Devolver Saldo**, restituindo automaticamente o quantitativo ao município na tabela de saldos.
- **Autorização de Fornecimento (AF) Timbrada:** reservas aprovadas habilitam o botão **Emitir / Visualizar AF**, exibindo documento oficial timbrado com cabeçalho institucional, dados de empenho/município, tabela de itens e botão **Imprimir / Salvar PDF**.
- **Pedidos de Adesão (Órgãos Não Participantes / Carona):**
  - Listagem de solicitações externas e modal para protocolo de novo pedido.
  - Medidores visuais validando automaticamente os limites legais da **Lei nº 14.133/2021**: máximo de **50% por item** para cada órgão aderente e **200% no total acumulado de adesões**, com destaque em vermelho e bloqueio de envio caso o limite seja ultrapassado.

### 5. Cadastros Institucionais (4 Sub-abas)
- **Municípios Consorciados:** lista dos 9 municípios com linhas expansíveis exibindo secretarias vinculadas, responsáveis, centros de custo e unidades receptoras.
- **Fornecedores:** busca, filtro por situação fiscal (*Regular*, *Certidão a vencer*, *Pendente*), CNPJ, razão social, volume contratado, SLA de entrega e modal para cadastro de novo fornecedor.
- **Catálogo de Itens e Unidades de Medida:** catálogo padronizado do consórcio com busca, filtro por categoria, inclusão de novos itens e tabela oficial de unidades de medida.
- **Usuários e Permissões por Município:** listagem de usuários por ente com indicador e gestão de **2FA ativo/pendente** e matriz simplificada de permissões por perfil (RBAC).

### 6. Relatórios Gerenciais
- **Filtros Combinados:** recorte por **Período**, **Município**, **Item** e **Fornecedor**.
- **Consolidação em Tempo Real:** indicadores dinâmicos, tabela consolidada de consumo e saldos por ente e painel de **Atas a Vencer**.
- **Exportação:** botões **Exportar PDF** e **Exportar Excel** com geração de arquivo e notificação *toast* confirmando a emissão.

### 7. Auditoria (Logs do Sistema)
- **Trilha Completa:** registro imutável com data/hora, usuário, perfil, município/ente, tipo de ação, recurso, IP mascarado, base legal LGPD e **resumo comparativo Antes → Depois**.
- **Atualização em Tempo Real e Filtros:** todas as operações realizadas na aplicação (criação/alteração de ata, aprovação/cancelamento de reserva, remanejamento de saldo, adesão, cadastros e 2FA) geram novos registros filtráveis por tipo de ação, município ou busca textual, além de exportação em CSV.

---

## Como Executar Localmente

```bash
npm install
npm run dev
```

Para gerar o build de produção:

```bash
npm run build
```
