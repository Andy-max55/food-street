# 🖥️ FOOD STREET MANAGER & CAISSE POS (Port 3001)

Application professionnelle dédiée à la **Caisse Tactile (POS)**, à la **Gestion des Stocks en temps réel**, aux **Rapports & Clôture Z de Caisse** et à la **Maintenance / Aspirateur de Base de Données** pour le restaurant **Food Street Évry** (*14 Place du 19 Mars 1962, 91000 Évry-Courcouronnes — Gare de Bras de Fer RER D*).

Cette application est connectée à la **même base de données PostgreSQL (Neon) + Prisma** que le site public client (qui tourne sur le port `3000` et dont toutes les routes `/admin` ont été supprimées par sécurité).

---

## 🏗️ Architecture 2 Applications (Base Neon Partagée)

| Application | Dossier | Port | Rôle |
| :--- | :--- | :--- | :--- |
| **1. Site Public Client** | `./` *(racine)* | `http://localhost:3000` | Vitrine Apple Liquid Glass, Carte, Click & Collect (`/commander`), Tunnel Avis QR Code (`/avis`), Mini-Jeux (`/jeux`). **Zéro route `/admin` exposée.** |
| **2. Logiciel de Gestion & Caisse POS** | `./food-street-manager` | `http://localhost:3001` | Caisse tactile `/pos`, Kanban `/commandes`, Analytics `/dashboard`, Z de Caisse `/rapports`, Catalogue & Stocks `/catalogue`, Marketing `/marketing`, Équipe `/equipe` et Aspirateur de BD `/maintenance`. |

---

## 🚀 Lancer les 2 Applications en Parallèle

Ouvrez **2 terminaux** :

### Terminal 1 — Site Public Client (`http://localhost:3000`)
```bash
npm install
npx prisma db push
npx prisma db seed
npm run dev
```

### Terminal 2 — Logiciel de Gestion & Caisse POS (`http://localhost:3001`)
```bash
cd food-street-manager
npm install
npm run dev
```

---

## 🔐 Comptes de Démonstration & Codes d'Accès (`http://localhost:3001/login`)

### 1. Compte Caissier (`CASHIER` — Accès Caisse POS & Commandes uniquement)
- **Connexion Rapide par Pavé PIN :** Sélectionnez `Caissier #1 (Bras de Fer)` → tapez le code PIN **`1234`**
- **Email :** `caisse1@foodstreet-evry.fr` / **Mot de passe :** `CaisseFoodStreet91!`
- *Sécurité RBAC : toute tentative d'accès aux pages ou APIs Gérant (`/api/manager/*` ou `/api/maintenance/*`) renvoie `403 Forbidden`.*

### 2. Compte Gérant (`MANAGER` — Accès Complet Pilotage & Rapports)
- **Connexion par Pavé PIN :** Sélectionnez `Gérant Food Street Évry` → tapez le code PIN **`0000`**
- **Connexion Email / Mot de passe :** `gerant@foodstreet-evry.fr` / **`FoodStreetEvry91!Admin`**

### 3. Code Secret de l'Espace Maintenance (`/maintenance`)
- **Clé secrète (`.env` → `MAINTENANCE_SECRET_KEY`) :** **`FS-MAINT-91000-SECRET`**
- *Vérifiée côté serveur à temps constant via `crypto.timingSafeEqual`.*
