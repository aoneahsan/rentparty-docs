---
title: 开发者更新记录
sidebar_position: 7
description: Rent Party API、MCP 服务器和 Webhook 的全部变化，按时间从近到远排列。
topics: [account]
last_update:
  date: 2026-12-11
---

API、MCP 服务器和 Webhook 的变化都记在这里，最新的排在最前。API 版本是地址中的 `/v1`；[OpenAPI 文件](./api.md#reference)始终描述其所在版本。

文档本身的变化请看[最新消息](/blog)。

## 2026年12月11日 {#2026-12-11}

- [暂停](./webhooks.md#test-and-replay)会停止向地址发送请求，直到你选择**重新开启**。发往该地址的请求最多等待 3 天。重新开启后，这些请求会立即发出；超过 3 天的会被丢弃，并显示**重试已停止**。
- [重新发送失败的请求](./webhooks.md#test-and-replay)会把最近 1 小时、24 小时、7 天或 30 天内失败或已停止重试的投递全部放回队列并立即发送，从最早的开始，单次上限为 1,000 次投递。测试事件不包括在内。
- [访问密钥](./authentication.md#expiry)：密钥到期前 7 天，Rent Party 会发邮件提醒你，已经更换过的密钥除外。

## 2026年11月19日 {#2026-11-19}

- 在“设置 → 其他应用”中管理访问密钥；推出带 OpenAPI 文件的 `/v1` API、供 AI 助手使用的 MCP 服务器、用于游戏结束、徽章和存档事件的 Webhook，以及“设置 → 安全”中的两步登录。
