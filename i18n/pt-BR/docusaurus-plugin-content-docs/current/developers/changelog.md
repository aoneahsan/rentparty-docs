---
title: Histórico de alterações para desenvolvedores
sidebar_position: 7
description: Todas as alterações da API, do servidor MCP e dos webhooks do Rent Party, das mais recentes para as mais antigas.
topics: [account]
last_update:
  date: 2026-12-11
---

Todas as alterações da API, do servidor MCP e dos webhooks aparecem aqui, das mais recentes para as mais antigas. A versão da API faz parte do seu endereço, `/v1`, e o [arquivo OpenAPI](./api.md#reference) sempre descreve a versão em que está disponível.

As alterações da própria documentação estão em [Novidades](/blog).

## 11 de dezembro de 2026 {#2026-12-11}

- [Pausar](./webhooks.md#test-and-replay) interrompe os envios a um endereço até você escolher **Ativar novamente**. As chamadas para ele esperam por até três dias. Quando você o ativa novamente, elas são enviadas imediatamente; as que tiverem mais de três dias são descartadas e aparecem como **Desistiu**.
- [Enviar novamente as chamadas com falha](./webhooks.md#test-and-replay) devolve à fila todas as entregas que falharam ou terminaram em **Desistiu** na última hora, nas últimas 24 horas, nos últimos 7 dias ou nos últimos 30 dias e as envia imediatamente, das mais antigas às mais recentes, até 1.000 por vez. Eventos de teste ficam de fora.
- [Chaves de acesso](./authentication.md#expiry): o Rent Party envia um e-mail para você sete dias antes da data de término de uma chave, a menos que você já a tenha substituído.

## 19 de novembro de 2026 {#2026-11-19}

- Chaves de acesso em Configurações → Outros aplicativos; API `/v1` com arquivo OpenAPI; servidor MCP para assistentes de IA; webhooks para partidas concluídas, conquistas e partidas salvas; verificação em duas etapas em Configurações → Segurança.
