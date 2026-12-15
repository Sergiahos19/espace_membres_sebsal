# Configuration Gmail

Créer un compte Gmail dédié à l'organisation. Activer la validation en deux étapes et créer un mot de passe d'application Google.

Variables backend uniquement :

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=adresse-dediee@example.com
SMTP_APP_PASSWORD=mot-de-passe-dapplication
MAIL_FROM_NAME=SEBSAL
MAIL_FROM_ADDRESS=adresse-dediee@example.com
```

Ne placer aucune valeur dans le frontend, les commits ou la documentation. Respecter les quotas Gmail et enregistrer les succès, échecs et tentatives d'envoi.
