---
title: Webhook
sidebar_position: 5
description: Rent Party 通过 Webhook 通知你的服务器游戏结束、获得徽章或存档增删。请求使用 Standard Webhooks 签名，失败后重试一天多，并提供 Node、Python 和 PHP 验证示例。
topics: [account]
last_update:
  date: 2026-12-11
---

Webhook 是 Rent Party 在你的账号发生事件时，向你自己的地址发送的带签名 `POST` 请求。最后一位玩家破产，你的服务器就会得知赢家。请在**设置 → 其他应用 → Webhook** 中添加地址、选择事件，并验证每次请求的签名，确认确实由我们发出。

## 有哪些事件？ {#events}

| 事件 | 发送时机 |
|---|---|
| `game.finished` | 你参加的一局游戏结束 |
| `achievement.earned` | 你获得徽章 |
| `saved_game.created` | 游戏保存到你的账号 |
| `saved_game.deleted` | 你的一份存档被删除 |
| `webhook.test` | 你按下**发送测试事件** |

各事件的完整载荷见 [OpenAPI 文件](./api.md#reference)。本页不复制它们，以免内容过时。

## 接受哪些地址？ {#addresses}

- 只接受 `https://`，端口为 443 或 8443，地址中不能包含用户名或密码。
- 不能使用私有或本地地址，例如 `localhost`、`127.0.0.1`、`10.x.x.x`、`192.168.x.x`、链路本地地址，或解析到这些地址的域名。保存地址时及每次发送前都会检查；重定向到私有地址也会被拒绝。
- 你的服务器须在 10 秒内响应。

## 请求包含什么？ {#headers}

Rent Party 遵循 [Standard Webhooks](https://www.standardwebhooks.com/) 规范。每次请求都有三个标头：

| 标头 | 内容 |
|---|---|
| `webhook-id` | 事件 ID。重试时保持相同，可用于跳过重复事件 |
| `webhook-timestamp` | 发送时间，以 1970年起的秒数表示 |
| `webhook-signature` | 以 `v1,` 开头的 base64 HMAC-SHA256 签名。可能有多个，用空格分隔 |

签名密钥以 `whsec_` 开头。和访问密钥一样，你可以按同样的[十分钟规则](./authentication.md#reveal)重新查看它。**更换签名密钥**会签发新的签名密钥，并在 24 小时内同时用新旧两个密钥签名，因此只要接收端接受其中任意一个，切换期间就能照常工作。

## 怎样验证请求？ {#verify}

先验证，再解析；验证时使用收到的原始字节。把 JSON 解析后重新序列化，签名就不会匹配。

以下使用 Standard Webhooks 的库：npm 和 PyPI 上的 `standardwebhooks` 1.3.0，以及 Packagist 上的 `standard-webhooks/standard-webhooks` 1.3.0；版本于 2026年11月19日核查。

### Node {#node}

```js
import { Webhook } from 'standardwebhooks';

const wh = new Webhook(process.env.RENTPARTY_WEBHOOK_SECRET); // the whsec_… value

app.post('/hooks/rentparty', express.raw({ type: 'application/json' }), (req, res) => {
  let event;
  try {
    event = wh.verify(req.body, req.headers); // throws on a bad signature or a stale timestamp
  } catch {
    return res.sendStatus(400);
  }
  if (seenBefore(req.headers['webhook-id'])) return res.sendStatus(200);
  queue.add(event); // answer quickly, do the work afterwards
  res.sendStatus(200);
});
```

### Python {#python}

```python
from standardwebhooks.webhooks import Webhook
wh = Webhook(os.environ["RENTPARTY_WEBHOOK_SECRET"])
payload = wh.verify(request.get_data(), dict(request.headers))
```

### PHP {#php}

```php
$wh = new \StandardWebhooks\Webhook(getenv('RENTPARTY_WEBHOOK_SECRET'));
$payload = $wh->verify(file_get_contents('php://input'), getallheaders());
```

### 任何语言 {#any-language}

1. `secret = base64decode(the whsec value without its "whsec_" prefix)`。
2. `signed = webhook-id + "." + webhook-timestamp + "." + raw body`（收到的原始字节）。
3. `expected = base64(HMAC_SHA256(secret, signed))`。
4. 以恒定时间将 `expected` 与 `webhook-signature` 中的每个 `v1,` 值比较。任一匹配即验证通过。
5. 当 `|now − webhook-timestamp| > 300` 时拒绝请求。

## 服务器没有响应怎么办？ {#retries}

任何 `2xx` 都算送达。其他状态码、超时或拒绝连接都算本次未送达，Rent Party 会重试：

| 次数 | 发送时间 |
|---|---|
| 1 | 立即 |
| 2 | 5 秒后 |
| 3 | 5 分钟后 |
| 4 | 30 分钟后 |
| 5 | 2 小时后 |
| 6 | 5 小时后 |
| 7 | 10 小时后 |
| 8 | 再过 10 小时 |

以下两种情况会关闭这个地址：

- **返回 `410 Gone` 时**立即关闭。若你主动停用了地址，可以用它响应。
- 该地址连续 **5 天未能送达**。

如果某次投递的八次尝试全部失败，日志会显示**重试已停止**，地址仍保持开启。地址关闭期间不会向它发送任何内容，这段时间的事件也不会为它保留。地址被关闭时，Rent Party 会发邮件告知最后一次错误，并附上重新开启的链接。

## 怎样测试、重新发送和暂停？ {#test-and-replay}

- **发送测试事件**会立即向该地址发送 `webhook.test`，每小时最多 10 次。
- 每个地址的**最近的请求**会列出它最近的投递：事件、结果、当前是第几次尝试、你的服务器返回的响应、耗时、发出时间，以及下次重试时间。地址暂停时，等待发出的请求会显示**等待中**。列表会随投递实时更新，无需刷新页面。
- **重新发送**会沿用相同的 `webhook-id`，把某次投递再发一次，无论它已送达、失败还是已停止重试。每小时最多可用 30 次。
- **重新发送失败的请求**会把最近 1 小时、24 小时、7 天或 30 天内失败或已停止重试的投递全部放回队列并立即发送，从最早的开始，单次上限为 1,000 次投递。测试事件不包括在内。它与**重新发送**共用每小时 30 次的额度。
- **暂停**会停止向该地址发送，直到你选择**重新开启**。发往该地址的请求最多等待 3 天。重新开启后，这些请求会立即发出；超过 3 天的会被丢弃，并显示**重试已停止**。
