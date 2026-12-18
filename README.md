# Food Street Évry — Plateforme Full-Stack de Commande & Gestion

![CI](https://github.com/Andy-max55/food-street/actions/workflows/ci.yml/badge.svg)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-ORM-2D3748?logo=prisma&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

**Problème métier résolu :** Les restaurants de street-food à fort trafic souffrent de files d'attente et d'erreurs de prise de commande. **Food Street Évry** fournit une application web de commande en temps réel et un back-office de gestion des stocks et tickets pour les restaurateurs et leurs clients.

---

## Architecture Technique

```mermaid
flowchart TD
    Client["Client Web / Mobile (Next.js 15 + Tailwind)"] -->|API Routes & Server Actions| Next["Next.js App Router"]
    Next -->|Validation Zod| Auth["JWT (jose) + bcryptjs"]
    Next -->|ORM Typé| Prisma["Prisma Client"]
    Prisma -->|Serverless Driver| DB[("PostgreSQL / Neon")]
    Next -->|Emails transactionnels| Resend["Resend API"]
    Next -->|Notifications temps réel| WS["WebSockets (ws)"]
```

## Stack Technique

- **Framework :** Next.js 15 (App Router), React 19, TypeScript 5.7
- **UI / UX :** Tailwind CSS, Framer Motion, Lucide React, QRCode
- **Base de données :** PostgreSQL (Neon Serverless) + Prisma ORM
- **Sécurité & Validation :** `zod`, `jose` (JWT), `bcryptjs`
- **CI/CD :** GitHub Actions (`eslint`, `prisma generate`, `next build`)

## Installation & Lancement (3 commandes)

```bash
# 1. Cloner et configurer les variables d'environnement
git clone https://github.com/Andy-max55/food-street.git && cd food-street && cp .env.example .env

# 2. Installer les dépendances et synchroniser la base Prisma
npm ci && npx prisma generate && npx prisma db push

# 3. Lancer le serveur de développement
npm run dev
```

## Choix techniques, Sécurité & Limites

- **Sécurité (OWASP) :** Validation stricte de toutes les entrées API avec `zod`, hachage des mots de passe avec `bcryptjs`, sessions sécurisées par JWT (`jose`) et requêtes paramétrées via Prisma (protection contre les injections SQL).
- **Gestion des erreurs :** Réponses API typées avec codes HTTP explicites et gestion des transactions Prisma pour éviter les incohérences de commande.
- **Limites connues :** Le serveur WebSocket local nécessite un hébergement compatible (ex. Railway/Render) pour le temps réel en production ; les tests E2E Playwright sont à compléter.

## Captures d'écran & Démo

- **Démo live :** *Lien à ajouter*
- **Aperçu :** `<!-- Ajouter ici un GIF ou screenshot de l'interface -->`
