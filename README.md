# Élan — planner personnel & coach IA

**Élan** est une application web locale (PWA installable) qui réunit un planning réaliste, un suivi d'échéances sans pression, un radar d'explorations et un backlog de projets — le tout piloté par un coach IA (Gemini) qui lit et écrit réellement dans ta base SQLite locale.

> Une seule mission concrète à la fois (45–90 min max), zéro culpabilité, pivot possible à tout moment sans justification.

---

## Démarrage rapide

Prérequis : **Node.js ≥ 22.5** (le projet utilise le module natif `node:sqlite`, testé ici avec Node 26) et npm.

```bash
npm install
npm run dev
```

Ouvre ensuite **http://localhost:3000**.

### Clé Gemini

Le coach a besoin d'une clé Google AI Studio (gratuite) pour répondre. Deux possibilités :

1. **Dans l'application** : page **Réglages → Connexion Gemini**, colle la clé puis « Enregistrer ». Elle est stockée dans la base SQLite locale, n'est jamais renvoyée au navigateur ni affichée en clair (seuls les 4 derniers caractères servent d'indice). Un bouton « Tester la connexion » permet de vérifier.
2. **Via `.env.local`** (déjà renseigné dans ce dossier) :

   ```env
   GOOGLE_GENERATIVE_AI_API_KEY=ta_cle_ici
   ```

Priorité : clé enregistrée dans Réglages → sinon variable d'environnement. Sans clé, tout le CRUD manuel fonctionne normalement ; seul le coach est inactif.

**Modèle par défaut : `gemini-3.1-flash-lite`** (réponses rapides, appels d'outils fiables). `gemini-3.6-flash` reste disponible dans Réglages comme alternative « plus réfléchie mais plus lente ». Le modèle se règle dans **Réglages → Modèle Gemini**.

### Variables d'environnement optionnelles

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Clé Gemini de secours | — |
| `AIPLANNER_DB_PATH` | Chemin du fichier SQLite | `data/aiplanner.db` |
| `AIPLANNER_TIMEZONE` | Fuseau par défaut au premier lancement | `Africa/Casablanca` |

### Production

```bash
npm run build
npm start
```

---

## Données locales

- Tout vit dans **`data/aiplanner.db`** (SQLite, aucune télémétrie, aucun compte).
- Au premier lancement, la base est créée et **pré-remplie avec un jeu de démonstration** (blocs fixes, échéances, fiches radar/projets, sessions).
- **Réglages → Exporter en JSON** (`/api/export`) télécharge un instantané complet.
- **Réglages → Effacer toutes les données** vide blocs, échéances, compétences, sessions et conversations **en conservant les réglages** (clé, fuseau, fin de journée, modèle).
- Pour repartir du jeu de démonstration : arrêter le serveur, supprimer `data/aiplanner.db*`, relancer.
- Le **fuseau horaire** est détecté automatiquement depuis le navigateur à la première visite, puis modifiable dans Réglages. La **fin de journée** (par défaut 23:00) sert au calcul des créneaux encore disponibles aujourd'hui.

---

## Les modules

| Module | Page | Ce qu'il fait |
| --- | --- | --- |
| **Aujourd'hui** | `/` | Hero de disponibilité en temps réel (« Tu as 2 h 41 devant toi »), un seul bouton de mission + raccourcis (« Je suis fatigué », « Seulement 30 min ? »). Blocs fixes affichés en timeline **Jour** ou **Semaine**, dates butoir dans le panneau latéral avec compte à rebours **J-X** (et **J+X** neutre pour les dates passées, jamais en rouge), sous-tâches cochables et progression automatique. |
| **Radar** | `/radar` | Sujets en exploration : statuts `En exploration`, `Favori`, `En pause`, `Maîtrise`, note de contexte, progression calculée sur les micro-étapes, réalisations et blocages. Après 1–2 sessions enregistrées, une question d'intérêt douce propose de promouvoir le sujet en favori ou de le mettre en pause sans regret. |
| **Projets** | `/projets` | Backlog de carrière : micro-étapes, réalisations, blocages, progression ; aucune date « en retard ». Les explorations promues en favori y arrivent automatiquement. |
| **Réglages** | `/reglages` | Clé & modèle Gemini, test de connexion, fuseau horaire, fin de journée, export JSON, effacement des données, mode d'emploi du coach et installation PWA. |

**Règles de progression** : avec des sous-tâches (échéances) ou micro-étapes (fiches), la progression est recalculée automatiquement à partir des éléments cochés. Rouvrir une échéance terminée la repasse en `active` et remet sa progression à 0 (sans sous-tâches). Les échéances dépassées ne sont jamais affichées comme des échecs : le coach aide à les replanifier ou à les clôturer.

---

## Le coach IA

Le tiroir **Coach Élan** s'ouvre depuis le bouton du rail (desktop), le bouton « Coach » (mobile) ou les raccourcis de l'interface. Sur desktop il s'affiche en panneau latéral persistant ; sur mobile il occupe tout l'écran. L'historique des conversations est conservé dans SQLite (`/api/chat/history`), et les modifications faites par le coach via ses outils apparaissent à l'écran dès la fin de sa réponse (les jetons d'action, ex. « Bloc fixe créé », sont affichés dans le fil).

Quatre modes, selon ce que tu écris :

1. **Mission à la demande** — « Je suis prêt, donne-moi une mission », « Une mission pour maintenant », « Je suis fatigué », « Seulement 30 min ».
   Le coach lit l'heure réelle, les blocs fixes, les échéances et les fiches, puis propose **une seule mission concrète de 45 à 90 minutes maximum**, calée sur un créneau réellement libre.
2. **Capture spontanée** — « J'ai commencé à explorer Docker, j'ai vu les trois quarts d'une vidéo de 1 h… ».
   Il crée ou met à jour la fiche, note la progression réelle, les réalisations et les blocages, sans donner de devoir.
3. **Compte-rendu & tri d'intérêt** — « Bilan de session », « Je viens de finir… ».
   Il enregistre la session, met à jour la fiche, puis demande après 1–2 sessions si le sujet te tient toujours à cœur (favori / pause).
4. **Mentor & vision** — « Qu'est-ce que je pourrais construire ? », « Idées de projets ».
   Il croise tes compétences (radar + projets, `get_context`) pour proposer des idées de projets concrets et peut les ajouter au backlog.

Le coach dispose d'outils serveur (lus/écrits via `src/lib/agent/tools.ts`) : contexte complet, blocs fixes (créer/modifier/supprimer), échéances (créer/modifier/supprimer, sous-tâches), fiches radar/projets (créer/modifier/supprimer, statuts, micro-étapes, réalisations, blocages), journal de sessions. Aucune action n'est appliquée sans passer par ces outils validés par Zod.

### Raccourcis du coach

- **Une autre mission** — relance immédiatement une nouvelle proposition en tenant compte de ce qui précède.
- **Idées de projets** — interroge le mentor.
- **Bilan de session** — pré-remplit le message de bilan.

---

## PWA

- Manifest (`/manifest.webmanifest`), icônes, `public/sw.js` enregistré côté client.
- Installable depuis Chrome/Edge (« Installer l'application »), sur iPhone via Safari (Partager → Sur l'écran d'accueil). L'application s'ouvre alors en plein écran.
- Le service worker sert une page de repli hors-ligne ; les données restant locales au serveur, le coach et les mutations nécessitent que le serveur local tourne.

---

## Architecture

```text
src/
  app/
    page.tsx, radar/, projets/, reglages/     Pages (Server Components)
    api/chat/route.ts                         Streaming Gemini + outils (AI SDK v5)
    api/chat/history/route.ts                 Chargement / sauvegarde / réinit. de la conversation
    api/export/route.ts                       Export JSON
    manifest.ts, layout.tsx, globals.css
  components/
    dashboard/   availability-hero, timeline, blocks-section, block-modal,
                 deadlines-panel, deadline-modal, session-history
    skills/      skills-board, skill-card, skill-modal (Radar & Projets)
    chat/        chat-dock, chat-trigger
    settings/    settings-view
    shell/       app-shell, logo, sw-register, timezone-sync
    ui/          button, field, modal, chip, progress, page-heading
  lib/
    db.ts        schéma SQLite (node:sqlite), seed de démo, clearDataTables
    store.ts     CRUD, règles de progression, réglages, conversations
    actions.ts   Server Actions (CRUD, test de connexion, réglages, clear)
    schemas.ts   validations Zod
    time.ts      calculs de fuseau, disponibilité, timeline
    agent/       tools.ts, prompt.ts, context.ts
    types.ts, block-colors.ts, chat-events.ts, client-action.ts, utils.ts
data/aiplanner.db        base SQLite locale (générée)
public/                  icônes, sw.js
```

Stack : Next.js 16.5 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS 4, SQLite via `node:sqlite`, AI SDK v5 (`ai`, `@ai-sdk/google`, `@ai-sdk/react`), Zod, lucide-react.

---

## Scripts

| Commande | Effet |
| --- | --- |
| `npm run dev` | Serveur de développement (http://localhost:3000) |
| `npm run build` | Build de production |
| `npm start` | Serveur de production (après build) |
| `npm run lint` | ESLint |

---

## Notes & limites

- Application **mono-utilisateur, locale** : pas d'authentification, pas de déploiement multi-tenant prévu.
- Les réponses du coach dépendent de la disponibilité de l'API Gemini ; en cas d'erreur réseau ou de quota, le message s'affiche dans le tiroir avec un bouton pour réessayer.
- `gemini-3.1-flash-lite` est le choix par défaut pour la rapidité et la fiabilité des appels d'outils ; les modèles plus « réfléchis » peuvent être sensiblement plus lents.
- Les dates/heures saisies sont interprétées dans le fuseau configuré dans Réglages.
