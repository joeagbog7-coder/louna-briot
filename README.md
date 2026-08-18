PRODUCTION — Braid by joelle

Ce projet nécessite PostgreSQL.
Variables Vercel à définir:
DATABASE_URL
ADMIN_PIN
REMINDER_SECRET
NEXT_PUBLIC_INSTAGRAM_URL
NEXT_PUBLIC_COIFFEUSE_NAME

Après connexion de PostgreSQL, Vercel lancera `prisma generate && next build`.
Le rappel J-1 est planifié via Vercel Cron mais l'envoi réel SMS/WhatsApp doit encore être connecté à un fournisseur de messagerie.

Horaires : 09:30, 13:30 et 17:30 — 3 rendez-vous maximum par jour, avec 4 heures entre chaque début de rendez-vous.


Déploiement Vercel : le build exécute automatiquement `prisma db push` pour créer/mettre à jour les tables de réservation après connexion de DATABASE_URL. Aucun terminal local n'est requis pour initialiser la base.
\n\nNote V4 : le build Vercel ne contacte plus la base de données. Les tables Booking sont créées automatiquement au premier appel serveur, afin d'éviter qu'un `prisma db push` bloque le build Vercel. La page admin est rendue dynamiquement.\n

V5 : schéma Prisma réécrit au format standard multi-lignes pour corriger l'erreur de validation Prisma rencontrée sur Vercel.


V6 : correction de la syntaxe de lib/slots.ts et initialisation PostgreSQL compatible avec l'enum Prisma BookingStatus. Créneaux : 09:30, 13:30, 17:30.

V7 : correction du paramètre implicite `x` dans l'API des créneaux.

V8 : ajout de l'import Next.js `Link` manquant dans la page de réservation.

V9 : affichage robuste des créneaux 09:30, 13:30 et 17:30 même si l'API/base est momentanément indisponible. Les réservations sont toujours revalidées côté serveur.
