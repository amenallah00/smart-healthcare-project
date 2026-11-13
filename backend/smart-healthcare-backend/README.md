# 🏥 Smart Healthcare — BACKEND (microservices Spring Boot)

Projet **Service Oriented Computing** (3ème année ING GINF, 2026-2027) — Spring Boot 3 / Angular.
Quatre services web hétérogènes (**SOAP, REST, GraphQL, gRPC**), un **orchestrateur** de processus métier,
une **API Gateway**. Le **client web Angular est un projet séparé** (`smart-healthcare-frontend`) qui consomme la gateway sur http://localhost:8085. Inspiré de l'architecture de l'exemple *SmartCity-SOC*.

## 1. Architecture

```
                         ┌────────────────────────────┐
   Navigateur ──────────▶│ client web (projet séparé :4200) │
                         └─────────────┬──────────────┘
                                       │ HTTP (CORS centralisé)
                         ┌─────────────▼──────────────┐
                         │   api-gateway  :8085        │  Spring Cloud Gateway
                         └──┬────────┬────────┬───────┬┘
          /api/insurance/** │        │        │       │ /api/orchestrator/**
                            │ /api/portal/**  │ /api/dashboard/**
        ┌───────────────────▼┐ ┌─────▼───────┐ ┌▼──────────────┐ ┌──────────────────────┐
        │ patient-insurance   │ │ patient-    │ │ medical-      │ │ alert-orchestrator   │
        │ -service  (SOAP)    │ │ portal-svc  │ │ dashboard-svc │ │ :8084  (workflow +   │
        │ :8083               │ │ (REST) 8082 │ │ (GraphQL)8086 │ │ passerelle gRPC→HTTP)│
        └──────────▲──────────┘ └──────▲──────┘ └──────▲────────┘ └─┬───────┬──────┬─────┘
                   │ SOAP              │ REST          │ GraphQL    │       │      │
                   └───────────────────┴───────────────┴────────────┘       │ gRPC │
                                                                    ┌────────▼──────▼──────┐
        capteur IoT virtuel (Python) ── gRPC stream ───────────────▶│ telemetry-alert-svc  │
                                                                    │ (gRPC) :9091         │
                                                                    └──────────────────────┘
```

| Service | Protocole | Port | Rôle |
|---|---|---|---|
| `patient-insurance-service` | **SOAP** (Spring-WS, contract-first XSD) | 8083 | Dossier patient certifié, droits CNAM, feuilles de soins signées (SHA-256), historique, comparaison de garanties |
| `patient-portal-service` | **REST** (+ Swagger/OpenAPI) | 8082 | Profil patient, créneaux, CRUD rendez-vous, ordonnances, RDV d'urgence, envoi d'ambulance |
| `medical-dashboard-service` | **GraphQL** (+ GraphiQL) | 8086 | Fiche patient consolidée en 1 requête, filtrage dynamique (service / pathologie / risque), agrégation de l'historique de soins, fiches d'intervention |
| `telemetry-alert-service` | **gRPC** (streaming) | 9091 (+8087 health) | Flux bidirectionnel de constantes vitales, détection de seuils critiques, diffusion immédiate des alertes (server-streaming) |
| `alert-orchestrator` | REST + SSE (client SOAP/REST/GraphQL/gRPC) | 8084 | **Partie A** : processus métier de prise en charge d'une alerte |
| `api-gateway` | Spring Cloud Gateway | 8085 | Point d'entrée unique, CORS, routage |
| `iot-sensor-simulator` | script Python (gRPC) | – | Capteur IoT virtuel (scénarios normal / cardiac / respiratory / fall / …) |

### Routes de la Gateway
| Chemin client | Destination |
|---|---|
| `/api/portal/**` → réécrit en `/api/**` | patient-portal-service (REST) |
| `/api/insurance/ws` → `/ws` | patient-insurance-service (SOAP, WSDL : `/api/insurance/ws/patient-insurance.wsdl`) |
| `/api/dashboard/graphql` → `/graphql` | medical-dashboard-service (GraphQL) |
| `/api/orchestrator/workflow/**` → `/workflow/**` | alert-orchestrator (workflow, SSE, télémétrie gRPC→HTTP) |

> Un navigateur ne peut pas parler gRPC natif : le client web accède à la télémétrie (dernières constantes, historique d'alertes, flux temps réel)
> via l'orchestrateur, qui joue le rôle de passerelle gRPC → HTTP/SSE.

## 2. Processus métier (Partie A) — `alert-orchestrator`

Déclenché automatiquement à chaque alerte `HIGH`/`CRITICAL` reçue en gRPC (ou manuellement depuis le client web) :

1. **[gRPC]** Réception de l'alerte de constante critique (abonnement `SubscribeAlerts`, reconnexion automatique).
2. **[SOAP]** `verifierDroitsCNAM` puis, si les droits sont ouverts, `emettreFeuilleDeSoins` (acte `UR`, consultation d'urgence).
3. **[REST]** `POST /api/rendez-vous/urgence` (créneau d'urgence) ; si l'alerte est `CRITICAL` : `POST /api/ambulances/dispatch`.
4. **[GraphQL]** Enregistrement de l'alerte + création de la **fiche d'intervention**, puis récupération de la fiche enrichie (profil, constantes, alertes, traitement, soins) en une seule requête.

Règle de sûreté : *une urgence n'est jamais bloquée par un problème administratif.* Si le SOAP est indisponible ou les droits fermés (ex. `PAT-003`),
l'étape est marquée `FAILED`/`SKIPPED`, le workflow continue et se termine en `PARTIAL`. Chaque exécution est tracée (étapes, protocole, durée) et diffusée en direct au client web (SSE).

Seuils de détection (pédagogiques) — `ThresholdEvaluator` : FC > 150 ou < 40 (**critique**), 120–150 / 40–49 (élevé) ; SpO₂ < 85 % (**critique**), < 90 % (élevé) ;
T° ≥ 39,5 / < 35 ; tension systolique ≥ 180 / < 80 ; chute. Un délai anti-doublon (30 s, `telemetry.alert-cooldown-seconds`) évite de saturer l'orchestrateur.

## 3. Démarrage

### Option A — Docker (recommandé)
```bash
docker compose up --build                 # tout démarre
docker compose --profile sim up --build   # + capteur IoT virtuel (scénario cardiac après 15 s)
```
Puis tester la gateway : http://localhost:8085/api/portal/patients et http://localhost:8085/api/orchestrator/workflow/health. Le frontend se lance séparément (voir `smart-healthcare-frontend`).

### Option B — En local (sans Docker)
Prérequis : **JDK 17** (Lombok < 1.18.36 ne supporte pas JDK 24), Maven 3.9+, Python 3.10+ pour le capteur. Dans 6 terminaux :
```bash
cd patient-insurance-service  && mvn spring-boot:run
cd patient-portal-service     && mvn spring-boot:run
cd medical-dashboard-service  && mvn spring-boot:run
cd telemetry-alert-service    && mvn spring-boot:run
cd alert-orchestrator         && mvn spring-boot:run
cd api-gateway                && mvn spring-boot:run
```
Capteur IoT virtuel :
```bash
cd iot-sensor-simulator && pip install -r requirements.txt
python sensor_simulator.py --patient PAT-001 --scenario cardiac --anomaly-after 8
python sensor_simulator.py --patient PAT-002 --scenario respiratory --anomaly-after 5
```

## 4. Documentation technique des services (`docs/`)
| Protocole | Fichier de référence | Version en ligne |
|---|---|---|
| SOAP | `docs/patient-insurance.wsdl` (+ XSD dans le service) | http://localhost:8083/ws/patient-insurance.wsdl |
| REST | `docs/openapi.yaml` | http://localhost:8082/swagger-ui.html · `/v3/api-docs` |
| GraphQL | `docs/schema.graphqls` (SDL) | http://localhost:8086/graphiql |
| gRPC | `docs/telemetry.proto` | reflection activée (Postman / `grpcurl`) |

> `telemetry.proto` existe en 3 copies identiques (telemetry-alert-service, alert-orchestrator, iot-sensor-simulator/proto) : c'est le contrat partagé.
> Le XSD, les classes JAXB et le WSDL du service SOAP sont cohérents entre eux (générés depuis une même spécification).

## 5. Exemples de requêtes de test

**SOAP** (SoapUI / Postman, `POST http://localhost:8083/ws`, `Content-Type: text/xml`)
```xml
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ins="http://smarthealthcare.tn/insurance">
  <soapenv:Body>
    <ins:verifierDroitsCNAMRequest><ins:patientId>PAT-001</ins:patientId><ins:codeActe>CS</ins:codeActe></ins:verifierDroitsCNAMRequest>
  </soapenv:Body>
</soapenv:Envelope>
```
Opérations : `verifierDroitsCNAM`, `emettreFeuilleDeSoins`, `consulterHistorique`, `comparerGaranties`.

**REST**
```bash
curl "http://localhost:8085/api/portal/creneaux?disponible=true&specialite=Cardiologie"
curl -X POST http://localhost:8085/api/portal/rendez-vous -H 'Content-Type: application/json' \
     -d '{"patientId":"PAT-004","creneauId":3,"motif":"Controle"}'
```

**GraphQL** (`POST http://localhost:8085/api/dashboard/graphql` ou GraphiQL sur :8086/graphiql)
```graphql
{ patients(service: "Cardiologie", niveauRisque: ELEVE) {
    nomComplet pathologie derniereConstante { frequenceCardiaque spo2 }
    traitements { medicament } resumeSoins { total parType { libelle nombre } } } }
```

**gRPC** (reflection activée)
```bash
grpcurl -plaintext localhost:9091 list
grpcurl -plaintext -d '{"subscriber_id":"test","min_severity":"SEVERITY_HIGH"}' localhost:9091 smarthealthcare.telemetry.v1.TelemetryService/SubscribeAlerts
```

**Workflow manuel**
```bash
curl -X POST http://localhost:8085/api/orchestrator/workflow/emergency -H 'Content-Type: application/json' \
     -d '{"patientId":"PAT-001","type":"CRISE_CARDIAQUE","severity":"CRITICAL","message":"FC 172 bpm","measuredValue":172,"unit":"bpm"}'
```

## 6. Jeu de données de démonstration (identifiants communs à tous les services)
| Patient | Service | Pathologie | Risque | Droits CNAM |
|---|---|---|---|---|
| PAT-001 Ahmed Ben Salah | Cardiologie | Insuffisance cardiaque | ÉLEVÉ | actifs, ALD (100 %) |
| PAT-002 Fatma Trabelsi | Pneumologie | BPCO | CRITIQUE | actifs, ALD (100 %) |
| PAT-003 Mohamed Karray | Endocrinologie | Diabète type 2 | MODÉRÉ | **expirés** (teste le cas dégradé) |
| PAT-004 Salma Jebali | Gynécologie | Grossesse à risque | MODÉRÉ | actifs (80 % / 50 %) |
| PAT-005 Youssef Mansouri | Cardiologie | Hypertension | ÉLEVÉ | actifs (80 % / 50 %) |

Nomenclature : `C`, `CS`, `V`, `UR`, `ECG`, `K15` (80 %), `B50`, `Z30` (50 %).

## 7. Arborescence
```
smart-healthcare/
├── patient-insurance-service/   (SOAP)      ├── alert-orchestrator/   (workflow)
├── patient-portal-service/      (REST)      ├── api-gateway/
├── medical-dashboard-service/   (GraphQL)   ├── iot-sensor-simulator/ (Python)
├── telemetry-alert-service/     (gRPC)      └── docker-compose.yml
└── docs/  (WSDL, OpenAPI, SDL, proto)
```
Chaque microservice a son `Dockerfile` multi-stage et sa base **H2 en mémoire** (zéro configuration).
Pour passer à MySQL (comme l'exemple) : ajouter `mysql-connector-j`, changer `spring.datasource.*` et ajouter un conteneur `mysql` au compose.

## 8. Pistes d'amélioration
Authentification JWT sur la gateway, WS-Security sur le SOAP, MySQL/PostgreSQL, tests d'intégration (Testcontainers), carte d'ambulance, notifications e-mail/SMS, application mobile.

## 9. Ports utilisés (choisis pour éviter les conflits, ex. Oracle sur 8080)
| Composant | Port |
|---|---|
| client web (projet frontend séparé) | 4200 |
| api-gateway | **8085** |
| patient-portal-service (REST) | 8082 |
| patient-insurance-service (SOAP) | 8083 |
| alert-orchestrator | 8084 |
| medical-dashboard-service (GraphQL) | **8086** |
| telemetry-alert-service — HTTP / gRPC | **8087** / 9091 |

Si un port est « already in use » : `netstat -ano | findstr :<port>` puis `tasklist /FI "PID eq <pid>"`.
Les ports se changent dans `application.yml`/`application.properties` de chaque service, `src/app/core/config.ts` du frontend et `docker-compose.yml`.

## 10. Dépannage rapide (Windows / IntelliJ)
- **`TypeTag :: UNKNOWN`** : JDK trop récent pour Lombok → utiliser le **JDK 17** (Project SDK + « JDK for importer » Maven).
- **`package TelemetryServiceGrpc does not exist`** : les classes gRPC sont générées depuis `telemetry.proto` par Maven →
  `mvn clean compile` dans `telemetry-alert-service` et `alert-orchestrator` (ou cocher *Delegate IDE build/run actions to Maven*).
- **`Port … already in use`** : voir la section 9 (`netstat -ano | findstr :<port>`).
- Lancer de préférence chaque service avec `mvn spring-boot:run` (guillemets autour des chemins contenant des espaces).
