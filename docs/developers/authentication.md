---
title: Access keys and sign-in for apps
sidebar_label: Access keys
sidebar_position: 2
description: How your own code proves it may read your Rent Party records. Access keys and their scopes, the 10-minute rule for seeing one again, end dates, OAuth for apps, rate limits and the error shape.
topics: [account]
last_update:
  date: 2026-12-11
---

An access key is a long secret your code sends with every request, as `Authorization: Bearer <key>`. You make it under **Settings → Other apps**, tick what it can see, choose when it stops working, and remove it whenever you like. An app that connects for you uses OAuth instead, so you never hand it a key.

## How do you make a key? {#make-a-token}

1. Open **Settings → Other apps → Access keys** and choose **Make an access key**.
2. Name it so you’ll know it in a month. *Game night spreadsheet* beats *key 1*.
3. Tick what it can see, and choose when it stops working.
4. Choose **Make the key**. It shows in full, with a copy button. Put it somewhere safe before you close the panel.

The list then shows each key’s name, what it can see, its first few characters, its end date and when it was last used. Never the whole thing. You get an email every time a key is made or replaced, so one you didn’t make won’t slip past you.

## Can you see a key again? {#reveal}

Yes, within **10 minutes of signing in**. Choose **Show** on its row:

| When | What happens |
|---|---|
| You signed in under 10 minutes ago | The key shows. It hides again after a minute, or when you leave the field. |
| You signed in longer ago | Rent Party says so and offers **Sign in again to show it**, which brings you back to the same row. |
| Two-step sign-in is on | You also enter a code from your authenticator app, even inside the 10 minutes. |

Why the fuss? Staying signed in for weeks is handy, and it’s also exactly what a borrowed phone looks like. A fresh sign-in proves it’s you asking. **Show** works 10 times an hour, each one is recorded against your account, and a key never travels by email.

## What do the scopes mean? {#scopes}

Every part of your record has a read scope. Saved games have one more:

| Scope | Lets the key |
|---|---|
| `<part>:read` | Read your profile and stats, finished game results, badges and rating history, or saved games |
| `saves:delete` | Remove one of your saved games |

There’s no scope that changes a game, a profile or a result. The exact scope names are in the [OpenAPI file](./api.md#reference).

**Removing is never implied.** Reading saved games doesn’t let a key remove them. The remove scope sits apart on the screen, under **What it can change**, off until you tick it. A key’s scopes never grow once it’s made: need more, make a new key and remove the old one. No key can hold a team permission, ever.

## How long does a key last? {#expiry}

You choose **30, 90 or 365 days**, or **Never**. A key that can remove saved games needs an end date, so **Never** is off while that box is ticked. The list shows each key’s end date. Rent Party emails you 7 days before a key ends, unless you’ve already replaced it. After that date, every request with it answers `401`.

## How do you replace or remove a key? {#rotate-and-revoke}

- **Replace** makes a new key with the same name and scopes. It lasts 90 days, or has no end date if the old one had none. The old key keeps working for 24 hours while you swap the new one into your code, then it stops.
- **Remove** stops a key at once. The next request with it answers `401`. Press it twice to confirm. There’s no dialog.

Deleting your Rent Party account removes every key, connected app and webhook along with it.

## How does an app connect without a key? {#oauth}

Through OAuth 2.1, the same sign-in an AI assistant uses. The app sends you to Rent Party’s consent page at `https://rentparty.aoneahsan.com/oauth/consent`, which shows:

- the app’s name, and the address it’ll send you back to;
- the Rent Party account it’s about to reach;
- what it’s asking for, in plain sentences, read and remove grouped apart, each with its own tick box, remove unticked;
- **Approve** and **Deny**, side by side.

With two-step sign-in on, Approve asks for a code. The app then shows under **Settings → Other apps → Connected apps**, where you can rename or remove it. Removing it ends its access on its very next request. More on that page: [AI assistants](./mcp.md#consent).

## How many requests can you send? {#rate-limits}

Each key and each connected app gets **120 requests a minute**. Above that sits a daily total for your whole account, set by your plan. Every key and app you have shares it, so making more keys doesn’t raise it. Settings → Other apps shows your plan’s numbers beside today’s count, which starts again at midnight UTC.

Every answer carries three headers:

| Header | Means |
|---|---|
| `RateLimit-Limit` | Requests allowed in this window |
| `RateLimit-Remaining` | Requests left in it |
| `RateLimit-Reset` | Seconds until the window starts over |

Go past the limit and you get `429` with a `Retry-After` header. Wait that many seconds, then try again.

Fire a pile of requests at the same instant and the hosting platform may answer `546` before Rent Party even sees them. Send them one after another, or a few at a time, and retry a `546` after a second.

## What does an error look like? {#errors}

Every error, on every route, has one shape:

```json
{
  "error": {
    "code": "reauth_required",
    "message": "Sign in again to do this. Revealing or creating a key needs a sign-in from the last 10 minutes.",
    "details": { "max_age_seconds": 600, "needs_aal2": false },
    "correlation_id": "…"
  }
}
```

Program against `code`. The `message` is for people and may change its wording. Writing to us about a failed request? Quote the `correlation_id`. It’s how we find that one request, and nothing else.

| Status | Usually means |
|---|---|
| `401` | No key, a wrong one, or one that’s removed or expired |
| `403` | The key lacks a scope (`details` names it), or a fresh sign-in is needed |
| `404` | Nothing with that id in your record, and that includes anything that’s someone else’s |
| `429` | Rate limit reached. See `Retry-After` |

The full list of codes is in the [OpenAPI file](./api.md#reference).
