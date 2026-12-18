---
trigger: always_on
description: Standards d'architecture et règles de sécurité applicative (AppSec) pour Food Street Évry (Next.js 15, TypeScript, Prisma, PostgreSQL, Resend)
---

# Standards du Projet & Règles de Sécurité (Food Street Évry)

Ce document définit les règles techniques et de sécurité obligatoires pour le développement et la maintenance de l'application **Food Street Évry**.

## 1. Validation des Entrées & Protection Anti-Injection
- **Validation Zod obligatoire :** Tout corps de requête (`POST`, `PATCH`, `PUT`, `DELETE`) et tout paramètre d'URL critique reçu par une route API (`src/app/api/**`) ou une Server Action doit être validé par un schéma **Zod** strict défini dans `src/lib/validators.ts` (tailles maximales, formats email, URLs, enums).
- **Zéro SQL brut non paramétré :** Toutes les interactions avec PostgreSQL passent exclusivement par **Prisma ORM** (`src/lib/prisma.ts`). Ne jamais concaténer d'entrées utilisateur dans des requêtes SQL brutes.
- **Prévention XSS :** Ne jamais utiliser `dangerouslySetInnerHTML` avec des données provenant d'un utilisateur. Tout contenu inséré dans un template d'email HTML (`src/lib/email.ts`) doit être systématiquement échappé (`escapeHtml`).
- **Intégrité métier côté serveur :**
  - Les prix des commandes Click & Collect (`/api/orders`) sont toujours recalculés côté serveur à partir de la base de données, jamais depuis le payload client.
  - Les tirages des mini-jeux (`/api/games/play`) et la génération des codes promo s'exécutent à 100 % côté serveur avec le module natif `crypto` (`crypto.randomBytes` / `crypto.randomInt`).
  - La validation d'un code promo en caisse (`/api/admin/promocodes`) doit s'exécuter dans une transaction atomique (`prisma.$transaction`) pour empêcher toute double utilisation simultanée (race condition).

## 2. Gestion des Accès, Authentification & Anti Brute-Force
- **Hachage des mots de passe :** Utiliser exclusivement `bcryptjs` avec un cost factor supérieur ou égal à `12`.
- **Sessions JWT sécurisées :** Les sessions administrateur utilisent `jose` (algorithme `HS256`) stockées dans un cookie `HttpOnly`, `SameSite=Strict`, `Path=/`, et `Secure` en production (`src/lib/auth.ts`).
- **Double verrouillage des routes `/admin` :**
  - Le middleware Next.js (`src/middleware.ts`) filtre les accès aux pages `/admin/*` et aux endpoints `/api/admin/*`.
  - Chaque route API sous `src/app/api/admin/*` doit vérifier explicitement la session via `getAdminSessionFromRequest(req)` avant tout traitement.
- **Protection anti brute-force & Rate Limiting :**
  - Verrouiller temporairement le compte administrateur (`lockedUntil` = 15 minutes) après 5 tentatives échouées consécutives (`failedLoginAttempts`) et retourner un message d'erreur générique pour empêcher l'énumération de comptes.
  - Appliquer le rate limiter serveur (`checkRateLimit` dans `src/lib/rate-limit.ts`) sur toutes les routes exposées (`/api/admin/login`, `/api/avis`, `/api/games/play`, `/api/leads`, `/api/orders`).
- **Contrôle des mini-jeux :** Si un mini-jeu a `isActive: false` en base de données, l'API `/api/games/play` doit systématiquement rejeter la requête avec un statut `403 Forbidden`.

## 3. Gestion des Secrets & Conformité RGPD
- **Aucun secret en dur :** Ne jamais commiter ni écrire en dur de clés API, mots de passe ou secrets cryptographiques (`DATABASE_URL`, `JWT_SECRET`, `RESEND_API_KEY`, `ADMIN_INITIAL_PASSWORD`) dans le code source.
- **Isolation client/serveur :** Aucune variable sensible ne doit jamais être préfixée par `NEXT_PUBLIC_`. Seule `NEXT_PUBLIC_SITE_URL` est autorisée côté client.
- **Fichier `.env` ignoré par Git :** S'assurer que `.env` et `.env*.local` figurent toujours dans `.gitignore`. Seul `.env.example` (sans secrets réels) est versionné.
- **Conformité RGPD :**
  - Les cases à cocher de consentement marketing (`marketingOptIn`) ne doivent **jamais** être pré-cochées par défaut.
  - Chaque email marketing envoyé doit inclure un lien fonctionnel de désinscription en 1 clic pointant vers `/api/unsubscribe?token=...`.
