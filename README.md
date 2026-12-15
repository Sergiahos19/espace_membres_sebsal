# SEBSAL Espace Membres

Monorepo privé de gestion des membres, projets, contrats et communications internes de SEBSAL.

## Structure

- `frontend/` : React, TypeScript, Vite, Tailwind CSS.
- `backend/` : NestJS, TypeScript, API REST.
- `database/` : migrations et documentation PostgreSQL Prisma.
- `docs/` : architecture, API et procédures.
- `images/` : logo officiel source, jamais modifié.

## Phase 1

Cette phase fournit l'architecture initialisable. La base PostgreSQL, les comptes, les données métier et les intégrations externes ne sont pas encore configurés.

## Installation

```powershell
npm.cmd install
```

## Démarrage

1. Lancer Docker Desktop.
2. Démarrer PostgreSQL :

```powershell
docker.exe compose up -d postgres
```

3. Préparer Prisma :

```powershell
npm.cmd --prefix backend run prisma:generate
npm.cmd --prefix backend run prisma:migrate
```

4. Démarrer les applications dans deux terminaux :

```powershell
npm.cmd run dev:frontend
npm.cmd run dev:backend
```

5. Ouvrir `http://localhost:5173`, puis créer uniquement l'administrateur principal.

Le frontend sera accessible sur `http://localhost:5173` et le backend sur `http://localhost:3000`.

Copier `.env.example` vers `.env` avant toute configuration externe. Ne jamais placer les secrets dans le frontend.

## Tests

```powershell
npm.cmd run test --workspace frontend
npm.cmd run test --workspace backend
npm.cmd run build
```

## Production

- Remplacer tous les secrets locaux.
- Utiliser un PostgreSQL privé et des sauvegardes chiffrées.
- Configurer les identifiants Gmail dans `backend/.env` uniquement.
- Valider juridiquement le modèle de contrat et le dispositif de signature applicable au Bénin.
- Utiliser une règle de stockage privée pour les pièces jointes et les contrats PDF.
