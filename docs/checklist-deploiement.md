# Checklist de déploiement GitHub / Neon / Vercel

## Avant GitHub

- Aucun fichier `.env` ou secret ne doit être suivi.
- `frontend/dist` et `backend/dist` ne doivent pas être suivis.
- Le logo doit venir de `images/logo.jpeg`.
- Aucun mot de passe démo ne doit être codé dans le frontend.
- Prisma doit avoir `DATABASE_URL` et `DIRECT_URL`.

## Dépôt GitHub

```powershell
git init
git add .
git commit -m "Initialisation SEBSAL Espace Membres"
git branch -M main
git remote add origin https://github.com/VOTRE-COMPTE/sebsal-espace-membres.git
git push -u origin main
```

## Neon

1. Créer le projet Neon.
2. Créer la branche `main`.
3. Copier **Pooled connection** dans `DATABASE_URL`.
4. Copier **Direct connection** dans `DIRECT_URL`.
5. Vérifier que les deux chaînes contiennent `sslmode=require`.

## Migration

Depuis `backend/` :

```powershell
npx prisma validate
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
```

Le seed ne crée aucun second super-administrateur lorsqu'un compte existe déjà.

## Variables Vercel

Ajouter dans Production, Preview et Development :

- `NODE_ENV=production`
- `DATABASE_URL=chaîne pooled Neon`
- `DIRECT_URL=chaîne directe Neon`
- `JWT_ACCESS_SECRET=secret aléatoire 1`
- `JWT_REFRESH_SECRET=secret aléatoire 2`
- `FRONTEND_URL=https://domaine-vercel.vercel.app`
- `SMTP_HOST=smtp.gmail.com`
- `SMTP_PORT=465`
- `SMTP_SECURE=true`
- `SMTP_USER=adresse Gmail dédiée`
- `SMTP_APP_PASSWORD=mot de passe d'application`
- `MAIL_FROM_NAME=SEBSAL`
- `MAIL_FROM_ADDRESS=adresse Gmail dédiée`

## Génération des secrets JWT

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Projet Vercel unique

1. Importer le dépôt GitHub.
2. Conserver la racine du dépôt à la racine.
3. Framework : Vite.
4. Build : `npm run build:frontend`.
5. Output : `frontend/dist`.
6. Ajouter toutes les variables.
7. Déployer.
8. Modifier `FRONTEND_URL` avec l'URL réellement attribuée.
9. Redéployer.

## Validation finale

- `/` affiche l'application.
- `/api` ou `/api/auth/init-status` répond depuis Vercel.
- Swagger `/api/docs` répond si activé dans l'adaptateur serverless.
- PostgreSQL Neon contient les tables migrées.
- Un seul super-administrateur existe.
- Le logo officiel est chargé depuis l'asset frontend.
- Aucun secret n'est visible dans GitHub ou les fichiers JavaScript frontend.
