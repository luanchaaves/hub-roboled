# ROBOLED PARTNER — HUB CENTRAL & GESTÃO OPERACIONAL
## Diretrizes de Engenharia e Operação de Agentes (RoboLed Shield)

### 1. Papel do Repositório
O `hub-roboled` é o portal unificado de operações de campo, inventário de equipamentos de LED, baterias, uniformes, escalas de artistas e operadores de robôs.

### 2. Regras de Segurança & Autorização
- **Company Scope**: O escopo `ROBOLED_PARTNER` é inegociável. Qualquer token emitido para escopos estranhos ou pessoais deve ser rejeitado com HTTP 401.
- **RBAC Hierárquico**: `SUPER_ADMIN`, `ADMIN`, `OPERACIONAL`, `FINANCEIRO`. Operações críticas (ex: configurações do sistema) são restritas a administradores; relatórios financeiros a perfis financeiros/admin.
- **Modo Estrito**: Em produção (`NODE_ENV === 'production'` ou `STRICT_AUTH === 'true'`), o bypass de autenticação é permanentemente desativado.
- **Telemetria NEXUS**: O endpoint `GET /telemetry/nexus` fornece métricas de saúde, contagem de baterias e status para o NEXUS Security Center.

### 3. Quality Gate
- Executar `npm test` antes de qualquer alteração (17 testes automatizados de segurança e RBAC devem passar com 100% de sucesso).
