---
title: "Clés d'accès et connexion des applications"
sidebar_label: "Clés d'accès"
sidebar_position: 2
description: "Créez et gérez une clé d'accès à vos données Rent Party : permissions, réaffichage pendant 10 minutes, date de fin, OAuth, limites et erreurs."
topics: [account]
last_update:
  date: 2026-12-11
---

Une clé d'accès est un long secret que votre code envoie avec chaque requête, sous la forme `Authorization: Bearer <key>`. Vous la créez dans **Paramètres → Autres applications**, cochez ce qui lui est accessible, choisissez quand elle cesse de fonctionner, et pouvez la retirer à tout moment. Une application qui se connecte à votre place utilise OAuth : vous n'avez donc jamais à lui remettre de clé.

## Comment créer une clé ? {#make-a-token}

1. Ouvrez **Paramètres → Autres applications → Clés d'accès**, puis choisissez **Créer une clé d'accès**.
2. Donnez-lui un nom que vous reconnaîtrez encore dans un mois. *Tableau des soirées jeux* est plus clair que *clé 1*.
3. Cochez ce qui lui est accessible et choisissez quand elle cesse de fonctionner.
4. Choisissez **Créer la clé**. Elle s'affiche en entier, avec un bouton de copie. Conservez-la en lieu sûr avant de fermer le panneau.

La liste affiche ensuite, pour chaque clé, son nom, ce qui lui est accessible, ses premiers caractères, sa date de fin et sa dernière utilisation, jamais la clé entière. Vous recevez un e-mail chaque fois qu'une clé est créée ou remplacée : une clé créée à votre insu ne vous échappera pas.

## Puis-je réafficher une clé ? {#reveal}

Oui, pendant les **10 minutes qui suivent votre connexion**. Choisissez **Afficher** sur sa ligne :

| Situation | Résultat |
|---|---|
| Connexion il y a moins de 10 minutes | La clé s'affiche. Elle se masque de nouveau au bout d'une minute, ou quand vous quittez le champ. |
| Connexion plus ancienne | Rent Party vous l'indique et propose **Reconnectez-vous pour l'afficher**, qui vous ramène à la même ligne. |
| Connexion en deux étapes activée | Vous saisissez aussi un code de votre application d'authentification, même pendant ces 10 minutes. |

Pourquoi cette précaution ? Une session qui reste ouverte des semaines est pratique, mais c'est aussi exactement ce à quoi ressemble un téléphone emprunté. Une connexion récente confirme que la demande vient de vous. **Afficher** fonctionne 10 fois par heure, chaque affichage est enregistré sur votre compte, et une clé n'est jamais envoyée par e-mail.

## Que signifient les permissions ? {#scopes}

Chaque partie de vos données possède une permission de lecture. Les sauvegardes en possèdent une autre :

| Permission | Ce qu'elle autorise |
|---|---|
| `<part>:read` | Lire votre profil et vos statistiques, les résultats des parties terminées, vos badges et l'évolution de votre classement, ou vos sauvegardes. |
| `saves:delete` | Supprimer l'une de vos parties sauvegardées. |

Aucune permission ne permet de modifier une partie, un profil ou un résultat. Les noms exacts figurent dans le [fichier OpenAPI](./api.md#reference).

**La suppression n'est jamais implicite.** Lire vos sauvegardes ne permet pas à une clé de les supprimer. Cette permission est présentée à part, sous **Ce qui peut être modifié**, et reste décochée tant que vous ne la cochez pas. Les permissions d'une clé ne s'élargissent jamais après sa création : s'il vous en faut davantage, créez une nouvelle clé, puis retirez l'ancienne. Aucune clé ne peut détenir une permission réservée à l'équipe.

## Combien de temps dure une clé ? {#expiry}

Vous choisissez **30, 90 ou 365 jours**, ou **Jamais**. Une clé qui peut supprimer des parties sauvegardées doit avoir une date de fin : **Jamais** est donc indisponible tant que cette case est cochée. La liste indique la date de fin de chaque clé. Rent Party vous envoie un e-mail 7 jours avant la fin d'une clé, sauf si vous l'avez déjà remplacée. Passé cette date, chaque requête avec cette clé reçoit `401`.

## Comment remplacer ou retirer une clé ? {#rotate-and-revoke}

- **Remplacer** crée une nouvelle clé avec le même nom et les mêmes permissions. Elle dure 90 jours, ou n'a pas de date de fin si l'ancienne n'en avait pas. L'ancienne clé fonctionne encore pendant 24 heures, le temps d'installer la nouvelle dans votre code, puis elle cesse de fonctionner.
- **Retirer** arrête immédiatement une clé. La requête suivante avec cette clé reçoit `401`. Appuyez une deuxième fois pour confirmer, sans boîte de dialogue.

La suppression de votre compte Rent Party retire aussi l'ensemble de vos clés, applications connectées et webhooks.

## Comment une application se connecte-t-elle sans clé ? {#oauth}

Avec OAuth 2.1, comme un assistant IA. L'application vous dirige vers la page de consentement de Rent Party à `https://rentparty.aoneahsan.com/oauth/consent`, qui montre :

- son nom et l'adresse où elle vous renverra ;
- le compte Rent Party auquel elle demande accès ;
- ses demandes en phrases claires, lecture et suppression séparées, avec des cases distinctes et la suppression décochée ;
- **Autoriser** et **Refuser**, côte à côte.

Si la connexion en deux étapes est active, le bouton Autoriser demande un code. L'application apparaît ensuite sous **Paramètres → Autres applications → Applications connectées** ; vous pouvez la renommer ou la retirer. La retirer met fin à son accès dès sa prochaine requête. Voir aussi [Assistants IA](./mcp.md#consent).

## Combien de requêtes puis-je envoyer ? {#rate-limits}

Chaque clé et chaque application connectée dispose de **120 requêtes par minute**. Votre compte possède aussi un total quotidien, fixé par votre abonnement. Toutes vos clés et applications le partagent : créer d'autres clés ne l'augmente pas. Paramètres → Autres applications montre le quota de votre abonnement à côté de votre utilisation du jour, qui repart de zéro à minuit UTC.

Chaque réponse contient trois en-têtes :

| En-tête | Signification |
|---|---|
| `RateLimit-Limit` | Requêtes autorisées pendant cette période. |
| `RateLimit-Remaining` | Requêtes restantes. |
| `RateLimit-Reset` | Secondes avant la prochaine période. |

Si vous dépassez la limite, la réponse est `429` avec l'en-tête `Retry-After`. Attendez le nombre de secondes indiqué avant de réessayer.

Si vous envoyez beaucoup de requêtes au même instant, la plateforme d'hébergement peut répondre `546` avant même que Rent Party ne les reçoive. Envoyez-les successivement ou par petits groupes, puis réessayez une réponse `546` après une seconde.

## À quoi ressemble une erreur ? {#errors}

Toutes les routes utilisent le même format :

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

Dans votre code, utilisez `code`. Le champ `message` s'adresse aux personnes et sa formulation peut changer. Si vous nous signalez une requête échouée, transmettez son `correlation_id` : il nous permet de retrouver cette requête précise.

| Statut | Signification habituelle |
|---|---|
| `401` | Clé absente, erronée, retirée ou expirée. |
| `403` | Permission manquante, précisée dans `details`, ou nouvelle connexion nécessaire. |
| `404` | Aucune donnée avec cet identifiant dans votre compte, y compris si elle appartient à quelqu'un d'autre. |
| `429` | Limite de requêtes atteinte. Consultez `Retry-After`. |

La liste complète des codes se trouve dans le [fichier OpenAPI](./api.md#reference).
