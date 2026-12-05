---
title: ویب ہکس
sidebar_position: 5
description: Rent Party ویب ہکس آپ کے سرور کو کھیل ختم ہونے، بیج ملنے، یا محفوظ کھیل کے بننے اور ہٹنے پر بتاتے ہیں۔ Standard Webhooks دستخط، ایک دن سے کچھ زیادہ کی دوبارہ کوششیں، اور Node، Python اور PHP میں جانچ کا کوڈ۔
topics: [account]
last_update:
  date: 2026-12-05
---

ویب ہک Rent Party کی طرف سے آپ کے پتے پر بھیجی گئی دستخط شدہ `POST` درخواست ہے، جو آپ کے اکاؤنٹ پر کوئی واقعہ ہوتے ہی بھیجی جاتی ہے۔ آخری کھلاڑی دیوالیہ ہوا تو آپ کے سرور کو فاتح کی خبر ملتی ہے۔ **سیٹنگز ← دوسری ایپس ← ویب ہکس** میں پتہ شامل کریں، واقعات چنیں، اور ہر درخواست کے دستخط جانچیں تاکہ یقین ہو کہ یہ ہماری طرف سے آئی ہے۔

## کون سے واقعات ہیں؟ {#events}

| واقعہ | کب بھیجا جاتا ہے |
|---|---|
| `game.finished` | آپ کے کھیلے ہوئے کھیل کا اختتام |
| `achievement.earned` | آپ کو بیج ملنا |
| `saved_game.created` | کھیل آپ کے اکاؤنٹ میں محفوظ ہونا |
| `saved_game.deleted` | آپ کا محفوظ کھیل ہٹنا |
| `webhook.test` | آپ کا **آزمائشی واقعہ بھیجیں** دبانا |

ہر واقعے کا پورا payload [OpenAPI فائل](./api.md#reference) میں ہے۔ ہم اسے یہاں نقل نہیں کرتے تاکہ دونوں کی معلومات الگ نہ ہو جائیں۔

## کون سے پتے قبول ہوتے ہیں؟ {#addresses}

- صرف `https://`، پورٹ 443 یا 8443 پر، پتے میں صارف نام یا پاس ورڈ کے بغیر۔
- نجی یا مقامی پتہ کبھی نہیں: `localhost`، `127.0.0.1`، `10.x.x.x`، `192.168.x.x`، link-local پتے، یا ان کی طرف اشارہ کرنے والا نام۔ پتہ محفوظ کرتے وقت اور ہر بار بھیجنے سے پہلے جانچ ہوتی ہے۔ نجی پتے کی طرف redirect بھی رد ہوتا ہے۔
- جواب دینے کے لیے آپ کے سرور کو 10 سیکنڈ ملتے ہیں۔

## درخواست میں کیا آتا ہے؟ {#headers}

Rent Party [Standard Webhooks](https://www.standardwebhooks.com/) کے مطابق بھیجتا ہے۔ ہر درخواست میں تین headers ہیں:

| Header | اس میں کیا ہے |
|---|---|
| `webhook-id` | واقعے کی شناخت۔ ہر دوبارہ کوشش پر یہی رہتی ہے، اس لیے دہرائی ہوئی درخواست پہچان سکتے ہیں۔ |
| `webhook-timestamp` | بھیجنے کا وقت، 1970 سے سیکنڈوں میں۔ |
| `webhook-signature` | `v1,` کے ساتھ base64 HMAC-SHA256 دستخط۔ کئی دستخط ہوں تو خالی جگہ سے جدا ہوتے ہیں۔ |

دستخط کی خفیہ کلید `whsec_` سے شروع ہوتی ہے۔ رسائی کی کلید کی طرح یہ بھی اسی [10 منٹ کے قاعدے](./authentication.md#reveal) کے تحت دوبارہ دیکھی جا سکتی ہے۔ **خفیہ کلید بدلیں** نئی خفیہ کلید جاری کرتا ہے اور 24 گھنٹے دونوں سے دستخط کرتا ہے، تاکہ جو وصول کرنے والا نظام دونوں میں سے کوئی بھی کلید قبول کرے، وہ نئی کلید لگانے کے دوران بھی چلتا رہے۔

## درخواست کیسے جانچیں؟ {#verify}

پہلے دستخط جانچیں، پھر متن پڑھیں؛ اور وصول ہونے والے اصل bytes ہی جانچیں۔ JSON پڑھ کر دوبارہ لکھنے سے اس کے دستخط نہیں ملیں گے۔

نیچے کی libraries Standard Webhooks کی ہیں: npm اور PyPI پر `standardwebhooks` 1.3.0، اور Packagist پر `standard-webhooks/standard-webhooks` 1.3.0، جنہیں 19 نومبر 2026 کو جانچا گیا۔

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

### کوئی بھی زبان {#any-language}

1. `secret = base64decode(the whsec value without its "whsec_" prefix)`۔
2. `signed = webhook-id + "." + webhook-timestamp + "." + raw body`؛ یعنی موصول ہونے والے عین bytes۔
3. `expected = base64(HMAC_SHA256(secret, signed))`۔
4. `expected` کو `webhook-signature` کی ہر `v1,` قدر سے constant time میں ملائیں۔ کوئی ایک مل جائے تو درخواست درست ہے۔
5. `|now − webhook-timestamp| > 300` ہو تو درخواست رد کریں۔

## سرور جواب نہ دے تو؟ {#retries}

کوئی بھی `2xx` جواب ترسیل کی کامیابی ہے۔ دوسرا status، وقت ختم ہونا یا کنکشن رد ہونا ناکام کوشش ہے؛ Rent Party پھر کوشش کرتا ہے:

| کوشش | کب |
|---|---|
| 1 | فوراً |
| 2 | 5 سیکنڈ بعد |
| 3 | 5 منٹ بعد |
| 4 | 30 منٹ بعد |
| 5 | 2 گھنٹے بعد |
| 6 | 5 گھنٹے بعد |
| 7 | 10 گھنٹے بعد |
| 8 | مزید 10 گھنٹے بعد |

دو صورتوں میں پتہ بند ہوتا ہے:

- **`410 Gone`،** فوراً۔ جان بوجھ کر پتہ بند کیا ہو تو یہی جواب دیں۔
- **اسی پتے پر مسلسل 5 دن ترسیل ناکام** رہے۔

جس ترسیل کی آٹھوں کوششیں ناکام ہو جائیں، وہ ریکارڈ میں **کوششیں ختم** دکھاتی ہے، اور پتہ چالو رہتا ہے۔ بند پتے کو کچھ نہیں بھیجا جاتا، اور اس کے بند رہنے کے دوران کے واقعات اس کے لیے نہیں رکھے جاتے۔ پتہ بند ہونے پر Rent Party آپ کو آخری خرابی اور اسے دوبارہ فعال کرنے کے لنک کے ساتھ ای میل بھیجتا ہے۔

## آزمائش کیسے کریں، دوبارہ کیسے بھیجیں اور کیسے روکیں؟ {#test-and-replay}

- **آزمائشی واقعہ بھیجیں** ابھی اسی پتے پر `webhook.test` بھیجتا ہے، ایک گھنٹے میں زیادہ سے زیادہ 10 بار۔
- ہر پتے کے **حالیہ درخواستیں** والے حصے میں اس کی تازہ ترین ترسیلیں درج ہوتی ہیں: واقعہ، نتیجہ، کون سی کوشش چل رہی ہے، آپ کے سرور کا جواب، کتنا وقت لگا، کب بھیجی گئی اور اگلی کوشش کب ہو گی۔ یہ حصہ ترسیل کے ساتھ خود تازہ ہوتا ہے، صفحہ دوبارہ کھولنے کی ضرورت نہیں۔
- **دوبارہ بھیجیں** ایک ترسیل کو اسی `webhook-id` کے ساتھ دوبارہ بھیجتا ہے، چاہے وہ پہنچ چکی ہو، ناکام ہوئی ہو یا اس کی کوششیں ختم ہو چکی ہوں۔ یہ ایک گھنٹے میں 30 بار استعمال ہو سکتا ہے۔
- **روکیں** اس پتے پر ترسیل اس وقت تک بند رکھتا ہے جب تک آپ **دوبارہ فعال کریں** نہ چنیں۔ رکے رہنے کے دوران کے واقعات اس کے لیے نہیں رکھے جاتے۔ جو ترسیلیں پہلے سے انتظار میں تھیں، وہ دوبارہ فعال کرنے پر بھیج دی جاتی ہیں، سوائے ان کے جو 30 دن سے زیادہ پرانی ہوں۔
