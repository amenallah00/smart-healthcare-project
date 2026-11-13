# 🏥 Smart Healthcare — FRONTEND (Angular 22)

Client web unique de la plateforme : il consomme **uniquement l'API Gateway** (`http://localhost:8085`), jamais les microservices directement.
Le backend est un projet séparé (`smart-healthcare-backend`).

## Fonctionnalités
| Page | Protocole | Ce que vous pouvez faire |
|---|---|---|
| **Supervision** | GraphQL + orchestrateur | KPI animés, donut de risque (survol interactif), état des 4 services, pipeline du workflow, dernières exécutions et fiches |
| **Tableau de bord médical** | GraphQL | Filtres dynamiques (service, pathologie, niveau de risque), recherche, vue cartes/tableau, **tiroir patient** (aperçu, courbes FC/SpO₂/T° avec survol, soins, traitements), **explorateur GraphQL** (requêtes éditables + exemples) |
| **Portail patient** | REST | **Assistant de réservation en 4 étapes** (spécialité → jour → heure → confirmation), déplacement et annulation (modale de confirmation), ordonnances, profil avec validation |
| **Assurance CNAM** | SOAP | Vérifier les droits (jauge de couverture, répartition du coût), émettre une feuille de soins (reçu certifié + signature SHA-256), historique, **comparaison visuelle de garanties**, **inspecteur d'enveloppes XML** |
| **Urgences temps réel** | gRPC (via orchestrateur) + SSE | Moniteur du capteur IoT en direct (courbes, seuils colorés, cœur animé), 4 scénarios d'alerte, flux d'alertes live, **pipeline animé gRPC → SOAP → REST → GraphQL**, fiche d'intervention imprimable |

Transversal : **thème clair/sombre** (mémorisé), menu repliable, **notifications toast** + bip sur alerte critique, pastille d'alertes non lues, indicateurs de santé des services dans la barre du haut, bandeau d'erreur si la gateway est injoignable, interface en français.

## Prérequis
- **Node.js ≥ 24.15** (ou ≥ 22.22.3) — Angular 22 l'exige. Vérifiez avec `node -v`.
- Le backend démarré (gateway sur le port **8085**).

## Lancer
```bash
npm install
npm start          # http://localhost:4200
```
Si le port de la gateway diffère, modifiez `src/app/core/config.ts` :
```ts
export const API_URL = 'http://localhost:8085';
```
> La gateway autorise l'origine `http://localhost:4200` (CORS). Pour un autre domaine/port, ajoutez-le dans `allowedOrigins` de `api-gateway/src/main/resources/application.yml`.

## Build de production / Docker
```bash
npm run build                      # dist/client-web/browser
docker build -t smart-healthcare-frontend . && docker run -p 4200:80 smart-healthcare-frontend
```

## Structure
```
src/app/
├── app.ts / app.config.ts / app.routes.ts   shell (menu, barre du haut), locale FR, routes
├── core/      services (portal REST, insurance SOAP, dashboard GraphQL, workflow SSE/gRPC-bridge,
│              health, theme, toast), modèles TypeScript, utilitaires
├── ui/        composants réutilisables : icônes, avatar, tiroir/modale, toasts, compteur animé,
│              donut, jauge, courbe interactive (SVG, sans librairie externe)
└── pages/     home, dashboard, portal, insurance, emergency
```
Aucune librairie UI/graphique externe : tout est en Angular + SVG + CSS (variables, thème sombre).

## Dépannage npm (Windows)
- `EBADENGINE` : Node trop ancien → installer Node ≥ 24.15 et vérifier `where node` (l'ancien dans `C:\Program Files\nodejs` peut passer en premier).
- `ECONNRESET` / `EPERM` : réseau/antivirus → supprimer `node_modules`, relancer `npm install`, ou déplacer le projet vers un chemin court (`C:\dev\...`).
