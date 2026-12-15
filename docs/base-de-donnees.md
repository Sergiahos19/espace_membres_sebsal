# Base PostgreSQL

- PostgreSQL 16 via Docker en développement.
- Prisma comme ORM obligatoire.
- Schéma principal dans `backend/prisma/schema.prisma`.
- Migration initiale dans `backend/prisma/migrations/202612150001_init`.
- Un index PostgreSQL partiel garantit qu'une seule ligne peut avoir `isSuperAdmin=true`.

Sauvegarde locale :

```powershell
docker.exe compose exec postgres pg_dump -U sebsal sebsal_membres > sauvegarde.sql
```

Restauration :

```powershell
Get-Content sauvegarde.sql | docker.exe compose exec -T postgres psql -U sebsal sebsal_membres
```

Les sauvegardes réelles doivent être chiffrées, testées et conservées selon les règles applicables au Bénin.
