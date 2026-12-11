---
title: Registro de cambios para desarrolladores
sidebar_position: 7
description: Los cambios de la API, el servidor MCP y los webhooks de Rent Party, del más reciente al más antiguo.
topics: [account]
last_update:
  date: 2026-12-11
---

Aquí aparecen los cambios de la API, el servidor MCP y los webhooks, empezando por el más reciente. La versión de la API forma parte de su dirección, `/v1`, y el [archivo OpenAPI](./api.md#reference) siempre describe la versión bajo la que se publica.

Los cambios de la documentación se publican en [Novedades](/blog).

## 11 de diciembre de 2026 {#2026-12-11}

- [Pausar](./webhooks.md#test-and-replay) detiene los envíos a una dirección hasta que elijas **Volver a activar**. Sus llamadas esperan hasta 3 días. Cuando la vuelves a activar, salen de inmediato; las que tengan más de 3 días se descartan y aparecen como **Sin más intentos**.
- [Enviar de nuevo las llamadas fallidas](./webhooks.md#test-and-replay) vuelve a poner en cola todas las entregas que fallaron o quedaron sin más intentos en la última hora, las últimas 24 horas, los últimos 7 días o los últimos 30 días, y las envía de inmediato, empezando por la más antigua, hasta 1,000 a la vez. No incluye los eventos de prueba.
- [Claves de acceso](./authentication.md#expiry): Rent Party te envía un correo 7 días antes de que venza una clave, salvo que ya la hayas reemplazado.

## 19 de noviembre de 2026 {#2026-11-19}

- Se añadieron claves de acceso en Ajustes → Otras apps; la API `/v1` y su archivo OpenAPI; el servidor MCP para asistentes de IA; webhooks para partidas terminadas, insignias y partidas guardadas; y la verificación en dos pasos en Ajustes → Seguridad.
