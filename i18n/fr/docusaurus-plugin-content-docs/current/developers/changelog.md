---
title: "Journal des modifications pour les développeurs"
sidebar_position: 7
description: "Les changements apportés à l'API Rent Party, au serveur MCP et aux webhooks, du plus récent au plus ancien."
topics: [account]
last_update:
  date: 2026-12-11
---

Les changements de l'API, du serveur MCP et des webhooks apparaissent ici, du plus récent au plus ancien. La version de l'API figure dans son adresse, `/v1`, et le [fichier OpenAPI](./api.md#reference) décrit toujours la version correspondante.

Les changements de cette documentation sont annoncés dans les [nouveautés](/blog).

## 11 décembre 2026 {#2026-12-11}

- [Mettre en pause](./webhooks.md#test-and-replay) arrête les envois vers une adresse jusqu'à ce que vous choisissiez **Réactiver**. Les appels qui lui sont destinés restent en attente jusqu'à 3 jours. Quand vous la réactivez, ils partent aussitôt ; ceux qui ont plus de 3 jours sont écartés et affichent **Abandonné**.
- [Renvoyer les appels échoués](./webhooks.md#test-and-replay) remet en file d'attente toutes les livraisons échouées ou abandonnées au cours de la dernière heure, des 24 dernières heures, des 7 ou des 30 derniers jours, et les envoie aussitôt, les plus anciennes d'abord, jusqu'à 1 000 à la fois. Les événements de test ne sont pas inclus.
- [Clés d'accès](./authentication.md#expiry) : Rent Party vous envoie un e-mail 7 jours avant la fin d'une clé, sauf si vous l'avez déjà remplacée.

## 19 novembre 2026 {#2026-11-19}

- Clés d'accès dans Paramètres → Autres applications ; API `/v1` et son fichier OpenAPI ; serveur MCP pour les assistants IA ; webhooks pour les parties terminées, les badges et les sauvegardes ; connexion en deux étapes dans Paramètres → Sécurité.
