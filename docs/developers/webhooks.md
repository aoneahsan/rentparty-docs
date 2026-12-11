---
title: Webhooks
sidebar_position: 5
description: Rent Party webhooks tell your own server when a game finishes, a badge is earned or a saved game comes and goes. Signed with Standard Webhooks, retried for just over a day, with checking code for Node, Python and PHP.
topics: [account]
last_update:
  date: 2026-12-11
---

A webhook is a signed `POST` from Rent Party to an address you own, sent the moment something happens on your account. The last bankruptcy lands, and your server hears who won. Add the address under **Settings → Other apps → Webhooks**, pick its events, and check the signature on every request so you know it really came from us.

## Which events are there? {#events}

| Event | Sent when |
|---|---|
| `game.finished` | A game you played in ends |
| `achievement.earned` | You earn a badge |
| `saved_game.created` | A game is saved to your account |
| `saved_game.deleted` | One of your saved games is removed |
| `webhook.test` | You press **Send a test event** |

Each event’s full payload is in the [OpenAPI file](./api.md#reference). This page doesn’t copy it, so it can’t fall behind.

## Which addresses are accepted? {#addresses}

- `https://` only, on port 443 or 8443, with no user name or password in the address.
- Never a private or local address: `localhost`, `127.0.0.1`, `10.x.x.x`, `192.168.x.x`, link-local addresses, or a name that points at any of them. The check runs when you save the address and again before every send. A redirect to a private address is refused too.
- Your server gets 10 seconds to answer.

## What does a request carry? {#headers}

Rent Party follows the [Standard Webhooks](https://www.standardwebhooks.com/) spec. Every request has three headers:

| Header | Holds |
|---|---|
| `webhook-id` | The event’s id. It stays the same on every retry, so use it to skip a repeat |
| `webhook-timestamp` | When it was sent, in seconds since 1970 |
| `webhook-signature` | `v1,` and a base64 HMAC-SHA256 signature. There can be more than one, separated by spaces |

The signing secret starts `whsec_`. You can see it again under the same [10-minute rule](./authentication.md#reveal) as an access key. **Replace the secret** issues a new one and signs with both for 24 hours, so a receiver that accepts either keeps working while you swap it in.

## How do you check a request? {#verify}

Check first, parse second, and check the exact bytes you received. JSON that’s been parsed and written out again won’t match its signature.

The libraries below are the Standard Webhooks ones: `standardwebhooks` 1.3.0 on npm and PyPI, and `standard-webhooks/standard-webhooks` 1.3.0 on Packagist, as checked on 19 November 2026.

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

### Any language {#any-language}

1. `secret = base64decode(the whsec value without its "whsec_" prefix)`.
2. `signed = webhook-id + "." + webhook-timestamp + "." + raw body` (the exact bytes received).
3. `expected = base64(HMAC_SHA256(secret, signed))`.
4. Compare `expected` with each `v1,` value in `webhook-signature`, in constant time. Any match passes.
5. Refuse it when `|now − webhook-timestamp| > 300`.

## What if your server doesn’t answer? {#retries}

Any `2xx` counts as delivered. Anything else, whether another status, a timeout or a refused connection, is a missed attempt, and Rent Party tries again:

| Attempt | Sent |
|---|---|
| 1 | Right away |
| 2 | 5 seconds later |
| 3 | 5 minutes later |
| 4 | 30 minutes later |
| 5 | 2 hours later |
| 6 | 5 hours later |
| 7 | 10 hours later |
| 8 | 10 hours later |

Two things switch an address off:

- **`410 Gone`**, at once. Answer with it when you’ve retired the address on purpose.
- **5 days of missed deliveries** in a row on the address.

A delivery that misses all eight attempts shows **Gave up** in the log, and the address stays on. Nothing is sent to an address while it’s off, and events from that time aren’t kept for it. When an address is switched off, Rent Party emails you its last error and a link to turn it back on.

## How do you test, send again and pause? {#test-and-replay}

- **Send a test event** sends `webhook.test` to the address now, up to 10 times an hour.
- **Recent calls** on each address lists its latest deliveries: the event, the result, which attempt it’s on, your server’s answer, how long it took, when it went out and when the next try is due. A call waiting for a paused address shows **Waiting**. It updates as deliveries happen, no reload needed.
- **Send again** sends one delivery again, with the same `webhook-id`, whether it was delivered, failed or gave up. It works 30 times an hour.
- **Send failed calls again** puts every delivery that failed or gave up in the last hour, 24 hours, 7 days or 30 days back in the queue and sends it now, oldest first, up to 1,000 at once. Test events aren’t included. It shares the 30 an hour with **Send again**.
- **Pause** stops sends to an address until you choose **Turn back on**. Calls for it wait for up to 3 days. When you turn it back on, they go out at once; any older than 3 days are dropped and show **Gave up**.
