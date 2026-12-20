---
title: Developer changelog
sidebar_position: 7
description: What changed in the Rent Party API, the MCP server, access keys and webhooks, newest first. Every entry has its date, and the list goes back to November 2026.
topics: [account]
last_update:
  date: 2026-12-11
---

Every change to the API, the MCP server and webhooks goes here, newest first. The API’s version is part of its address, `/v1`, and the [OpenAPI file](./api.md#reference) always describes the version it sits under.

Changes to the docs themselves are on [What’s new](/blog).

## 11 December 2026 {#2026-12-11}

- [Pause](./webhooks.md#test-and-replay) stops sends to an address until you choose **Turn back on**. Calls for it wait for up to 3 days. When you turn it back on, they go out at once; any older than 3 days are dropped and show **Gave up**.
- [Send failed calls again](./webhooks.md#test-and-replay) puts every delivery that failed or gave up in the last hour, 24 hours, 7 days or 30 days back in the queue and sends it now, oldest first, up to 1,000 at once. Test events aren’t included.
- [Access keys](./authentication.md#expiry): Rent Party emails you 7 days before a key ends, unless you’ve already replaced it.

## 19 November 2026 {#2026-11-19}

- Access keys under Settings → Other apps, the `/v1` API with its OpenAPI file, the MCP server for AI assistants, webhooks for finished games, badges and saved games, and two-step sign-in under Settings → Security.
