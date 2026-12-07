# Hertz Car Manager

Solution interne de gestion des activités de location **Hertz Bénin** : véhicules, locations,
réservations, clients, commerciaux et statistiques — pilotés depuis un espace de gestion unique.

Application React + backend Express (lot Darryl), avec navigation par routes, espace protégé par
authentification JWT et données servies par API (driver mémoire ou MySQL).

## Stack

### Frontend

- **Runtime :** React 19 + React DOM 19
- **Routing :** React Router 7 (`createBrowserRouter`)
- **Build :** Vite 8 + `@vitejs/plugin-react`
- **Langage :** TypeScript 5.7 (mode strict)
- **Style :** Tailwind CSS v4 (+ CSS historique conservé — approche hybride, voir ci-dessous)
- **Formatage :** oxfmt
- **Package manager :** npm (`package-lock.json`), Node 22

### Backend (`server/`, lot Darryl)

- **Runtime :** Express 4 + TypeScript strict (dev via `tsx`, build `tsc`)
- **Base :** MySQL 8 (`mysql2`) **ou** mémoire seedée (`DB_DRIVER`, voir ci-dessous)
- **Auth :** JWT (`jsonwebtoken`) + bcrypt (`bcryptjs`), rôles `responsable` / `admin` / `superadmin`
- **Validation :** `zod` · **PDF :** `pdfkit` (fiches clients, rapports d'activité)

## Prérequis

- Node.js 22
- npm (fourni avec Node)
- MySQL 8 **optionnel pour l'instant** (via `server/docker-compose.yml`) :
  le backend démarre sans MySQL en mode mémoire (`DB_DRIVER=memory`, données démo).

## Démarrage

### Démarrage avec Laragon sous Windows

Avant l'installation, vérifiez que Node.js 22 ou une version ultérieure est
installée, que `server/.env` est configuré pour MySQL (notamment `DB_PORT`,
généralement `3306`) et que la base de données de l'application est disponible.
Configurez Laragon pour démarrer MySQL. Installez les dépendances une fois,
depuis la racine du projet :

```powershell
npm install
npm install --prefix server
```

Pour configurer le démarrage automatique de l'application avec Laragon, ouvrez
PowerShell dans le dossier du projet et exécutez :

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\install-laragon-launcher.ps1
```

L'installateur ajoute une commande `autorun` au fichier `usr/Procfile` de
Laragon et retire l'ancienne tâche Windows d'ouverture de session, si elle
existe. Il crée aussi le raccourci **Hertz Car Manager avec Laragon** comme
solution de secours. Après l'installation, redémarrez Laragon une fois pour
qu'il recharge son `Procfile`. Ensuite, son démarrage normal lance immédiatement
le superviseur en arrière-plan : le frontend démarre sans attendre MySQL et l'API
démarre dès que le port `DB_PORT` de `server/.env` (ou `3306` par défaut) répond.
Les deux services sont lancés en parallèle, sans attendre que le frontend soit
prêt avant de démarrer l'API. Un seul superviseur peut fonctionner à la fois; il
vérifie les services toutes les deux secondes et les relance s'ils s'arrêtent.
L'interface peut s'ouvrir dès que Vite est prêt; les fonctions nécessitant des
données deviennent disponibles dès que l'API et MySQL sont prêts. Les journaux
sont conservés dans
`logs/`. Laragon doit être installé dans `C:\laragon`; sinon, transmettez son
chemin à l'installateur avec `-LaragonPath`. Le superviseur choisit la version
la plus récente de Node.js 22 ou ultérieure disponible dans `PATH`, même si
Laragon fournit une version plus ancienne. Si aucune version compatible n'est
trouvée, consultez `logs/startup.log` et installez Node.js 22 ou ultérieure.

Pour désactiver le démarrage automatique, retirez l'entrée d'autorun
**Hertz Car Manager** du fichier `usr/Procfile` de Laragon. Le raccourci de
secours peut être supprimé séparément. Pour démarrer les services manuellement,
utilisez les commandes ci-dessous.

### Démarrage manuel

```bash
npm install
npm run dev          # frontend Vite sur http://localhost:8443
npm run server:dev   # backend Express sur http://localhost:3101 (2e terminal)
npm run build        # build production frontend dans dist/
npm run preview      # prévisualiser le build
npm run format       # formater le code (oxfmt)
```

Le frontend appelle le backend via `VITE_API_URL` (défaut `http://localhost:3101`,
voir `.env.example`). Sans backend démarré, les pages affichent « Serveur injoignable ».

> Si un serveur de dev tournait avec l'ancienne config, redémarrez-le pour prendre en compte le
> `vite.config.ts` actuel.

## Structure du projet

```text
src/
  app/
    router.tsx      # routes : /, /connexion, /dashboard/* (protégé), * (404)
    routes.ts       # constantes de chemins
  features/
    marketing/
      HomePage.tsx            # page d'accueil publique
    auth/
      AuthContext.tsx        # session JWT (login/logout, token persisté)
      ProtectedRoute.tsx     # garde des routes /dashboard
      LoginPage.tsx          # page de connexion
    dashboard/
      DashboardLayout.tsx     # sidebar + header recherche + <Outlet/>
      components/AddModal.tsx
      pages/                  # OverviewPage, GenericTablePage, StatisticsPage, ModuleRoutes
  shared/
    api/            # client HTTP (JWT Bearer, erreurs normalisées, URLs d'export)
    components/     # Icon, Logo, StatusBadge, WidgetTitle
    data/           # types.ts, mockData.ts (photos + icônes), dashboardService.ts (HTTP)
    pages/          # NotFoundPage (404)
  main.tsx          # entrypoint : AuthProvider + RouterProvider
  index.css         # CSS historique + import Tailwind
server/             # backend Express (voir server/README.md : API, contrat Abel/Prince)
```

## Routes

| Chemin                     | Accès   | Contenu                                   |
| -------------------------- | ------- | ----------------------------------------- |
| `/`                        | public  | Accueil, présentation de la plateforme    |
| `/connexion`               | public  | Connexion responsable (redirige si connecté) |
| `/dashboard`               | protégé | Vue d'ensemble (stats, CA, flotte, activité) |
| `/dashboard/commerciaux`   | protégé | Gestion des commerciaux                   |
| `/dashboard/vehicules`     | protégé | Gestion de la flotte                      |
| `/dashboard/locations`     | protégé | Contrats courte / longue durée            |
| `/dashboard/reservations`  | protégé | Réservations (abouties / en attente / non abouties) |
| `/dashboard/clients`       | protégé | Fiches clients + impression                |
| `/dashboard/statistiques`  | protégé | CA mensuel, utilisation, rotation         |
| `/dashboard/administrateurs` | super admin | Consultation et création des comptes administrateurs |
| `*`                        | public  | Page 404                                  |

## Authentification

Authentification **JWT via le backend** (`POST /api/auth/login`) : `AuthContext` stocke le token
(`hertz-auth-token`) et le profil (`hertz-auth-user`), `ProtectedRoute` redirige vers `/connexion`
si non connecté. L'avatar du header ouvre l'édition du prénom, du nom et de l'adresse e-mail ;
le mot de passe actuel est vérifié avant changement et le nouveau mot de passe est haché côté serveur.
Le super administrateur a accès à tous les modules et peut consulter ou créer des comptes
administrateurs depuis `/dashboard/administrateurs`.
Compte initial de démonstration sur une base neuve : `responsable@hertz.bj` / `hertz2025`.

## Données

Données servies par **hertz-server** (`src/shared/data/dashboardService.ts` mappe le JSON en
lignes de tableaux) :

- `shared/api/client.ts` — `apiFetch()` (Bearer auto), `ApiError`, `exportUrl()` (PDF)
- `shared/data/types.ts` — `DashboardModule`, `TableModule`, `TableData`, `AuthUser`
- `shared/data/dashboardService.ts` — `fetchTable()`, `filterTable()`, `fetchOverviewStats()`,
  `fetchRecentLocations()`, `fetchMonthly()`

La recherche du header filtre les lignes du module courant (insensible à la casse).
Détail des endpoints : voir `server/README.md`.

## Styling

Approche **hybride prudente** : le CSS historique de `src/index.css` est conservé tel quel (mise en
page, responsive 1000px/700px), Tailwind est réservé au nouveau code (ex. page 404). Ne pas
mélanger les deux sur un même composant existant sans test visuel.

## Déploiement

```bash
npm run build   # produit dist/ (index.html + assets)
```

Servir `dist/` avec n'importe quel hébergeur statique **avec fallback SPA** (toute route inconnue
→ `index.html`), requis par React Router.

## Statut et limites connues

- Le backend peut se connecter au MySQL local de Laragon : démarrez MySQL dans Laragon,
  configurez `server/.env` (`DB_DRIVER=mysql`, hôte, port et identifiants), puis lancez le serveur.
  Initialisez `hertz_benin` avec `npm run db:migrate` depuis `server/` uniquement si elle est vide.
- Écritures limitées au CRUD véhicules (référence) : clients/locations/réservations/maintenances
  en lecture seule — lots Abel & Prince.
- Pastille flotte détaillée (En location / Entretien / Indisponibles) encore statique côté
  Vue d'ensemble — endpoint `GET /api/stats/fleet` à ajouter.
- Images hero/login chargées depuis Unsplash (prévoir un fallback hors-ligne si besoin).
