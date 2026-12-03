package tn.smarthealthcare.orchestrator.workflow;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import tn.smarthealthcare.orchestrator.clients.DashboardGraphQlClient;
import tn.smarthealthcare.orchestrator.clients.DashboardGraphQlClient.FicheParams;
import tn.smarthealthcare.orchestrator.clients.InsuranceSoapClient;
import tn.smarthealthcare.orchestrator.clients.InsuranceSoapClient.DroitsCnam;
import tn.smarthealthcare.orchestrator.clients.InsuranceSoapClient.FeuilleInfo;
import tn.smarthealthcare.orchestrator.clients.PortalRestClient;
import tn.smarthealthcare.orchestrator.clients.TriageRestClient;
import tn.smarthealthcare.orchestrator.config.OrchestratorProperties;
import tn.smarthealthcare.orchestrator.model.AlertEvent;
import tn.smarthealthcare.orchestrator.model.WorkflowExecution;
import tn.smarthealthcare.orchestrator.model.WorkflowStep;

import java.time.Instant;
import java.util.Deque;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentLinkedDeque;

/**
 * PROCESSUS METIER : prise en charge automatisee d'une alerte medicale a domicile.
 *
 * <pre>
 *  1. [gRPC]    Reception de l'alerte de constante critique          (deja recue par TelemetryClient)
 *  2. [SOAP]    Verification du dossier patient et des droits CNAM   -> emission d'une feuille de soins certifiee
 *  3. [REST]    Reservation d'un creneau d'urgence ; envoi d'une ambulance si l'alerte est CRITICAL
 *  4. [GraphQL] Consolidation de la fiche d'intervention sur le tableau de bord du medecin
 * </pre>
 *
 * Regle de securite : une urgence n'est JAMAIS bloquee par un probleme administratif.
 * Si le SOAP est indisponible ou si les droits sont fermes, le workflow continue (statut PARTIAL).
 */
@Service
public class EmergencyWorkflowService {

    private static final Logger log = LoggerFactory.getLogger(EmergencyWorkflowService.class);
    private static final int HISTORY = 50;

    /** Action d'une etape : retourne un resultat + un message de detail. */
    @FunctionalInterface
    private interface StepAction<T> { Outcome<T> run() throws Exception; }

    private record Outcome<T>(T value, String detail, boolean skipped) {
        static <T> Outcome<T> ok(T value, String detail) { return new Outcome<>(value, detail, false); }
        static <T> Outcome<T> skip(String reason) { return new Outcome<>(null, reason, true); }
    }

    private final InsuranceSoapClient soap;
    private final PortalRestClient rest;
    private final DashboardGraphQlClient graphql;
    private final TriageRestClient triage;
    private final OrchestratorProperties props;
    private final WorkflowEventPublisher events;
    private final tn.smarthealthcare.orchestrator.notifications.NotificationService notificationService;
    private final Deque<WorkflowExecution> history = new ConcurrentLinkedDeque<>();

    public EmergencyWorkflowService(InsuranceSoapClient soap, PortalRestClient rest, DashboardGraphQlClient graphql,
                                    TriageRestClient triage, OrchestratorProperties props, WorkflowEventPublisher events,
                                    tn.smarthealthcare.orchestrator.notifications.NotificationService notificationService) {
        this.soap = soap;
        this.rest = rest;
        this.graphql = graphql;
        this.triage = triage;
        this.props = props;
        this.events = events;
        this.notificationService = notificationService;
    }

    public List<WorkflowExecution> executions() { return List.copyOf(history); }

    public Optional<WorkflowExecution> execution(String id) {
        return history.stream().filter(e -> e.getId().equals(id)).findFirst();
    }

    // =====================================================================
    public WorkflowExecution run(AlertEvent alert) {
        WorkflowExecution ex = new WorkflowExecution(UUID.randomUUID().toString().substring(0, 8), alert);
        history.addFirst(ex);
        while (history.size() > HISTORY) history.pollLast();
        events.publish("alert", alert);
        events.publish("workflow", ex);
        log.info("[{}] Workflow demarre : {} {} patient={}", ex.getId(), alert.severity(), alert.type(), alert.patientId());

        // ---- Etape 1 : gRPC ------------------------------------------------
        this.<Object>step(ex, "Reception de l'alerte critique", "gRPC", () -> Outcome.ok(null,
                alert.type() + " (" + alert.severity() + ") - " + alert.message()));

        // ---- Etape 1b : Triage Clinique NEWS2 ------------------------------
        Map<String, Object> triageRes = this.<Map<String, Object>>step(ex, "Evaluation score clinique NEWS2", "REST", () -> {
            Map<String, Object> tr = triage.evaluate(alert);
            return Outcome.ok(tr, "NEWS2 = " + tr.get("news2Score") + " (" + tr.get("triageLevel") + ") -> " + tr.get("recommendedService"));
        }).value();

        // ---- Etape 2 : SOAP ------------------------------------------------
        String acte = props.urgentActCode();
        DroitsCnam droits = this.<DroitsCnam>step(ex, "Verification des droits CNAM", "SOAP", () -> {
            DroitsCnam d = soap.verifierDroits(alert.patientId(), acte);
            return Outcome.ok(d, d.nomComplet() + " - " + d.message() + " (vignette " + d.codeVignette() + ")");
        }).value();

        FeuilleInfo feuille = this.<FeuilleInfo>step(ex, "Emission de la feuille de soins certifiee", "SOAP", () -> {
            if (droits == null) return Outcome.skip("Droits indetermines (service d'assurance indisponible)");
            if (!droits.droitsOuverts()) return Outcome.skip("Droits CNAM fermes : prise en charge d'urgence assuree, regularisation a prevoir");
            FeuilleInfo f = soap.emettreFeuille(alert.patientId(), acte, "Medecin de garde (alerte automatique)");
            return Outcome.ok(f, "Feuille " + f.numero() + " - " + f.statut() + " - remboursement " + f.montantRembourse() + " TND");
        }).value();

        // ---- Etape 3 : REST ------------------------------------------------
        Map<String, Object> rdv = this.<Map<String, Object>>step(ex, "Reservation d'un creneau de consultation d'urgence", "REST", () -> {
            Map<String, Object> r = rest.reserverUrgence(alert.patientId(), alert.message(), alert.severity());
            Map<String, Object> c = asMap(r.get("creneau"));
            return Outcome.ok(r, "RDV #" + r.get("id") + " avec " + c.get("medecin") + " a " + c.get("dateHeure"));
        }).value();

        Map<String, Object> ambulance = this.<Map<String, Object>>step(ex, "Envoi d'une ambulance", "REST", () -> {
            if (!alert.isCritical()) return Outcome.skip("Alerte non critique : ambulance non necessaire");
            Map<String, Object> a = rest.envoyerAmbulance(alert.patientId(), alert.type() + " - " + alert.message());
            return Outcome.ok(a, "Ambulance " + a.get("immatriculation") + " en route, arrivee estimee " + a.get("etaMinutes") + " min");
        }).value();

        // ---- Etape 4 : GraphQL ---------------------------------------------
        Map<String, Object> creneau = rdv == null ? Map.of() : asMap(rdv.get("creneau"));
        String triageNote = triageRes != null
                ? " [NEWS2=" + triageRes.get("news2Score") + " · " + triageRes.get("triageLevel") + " · Orientation: " + triageRes.get("recommendedService") + "]"
                : "";
        String reco = recommandations(alert, droits, ambulance != null) + triageNote;
        Map<String, Object> fiche = this.<Map<String, Object>>step(ex, "Consolidation de la fiche d'intervention", "GraphQL", () -> {
            Map<String, Object> f = graphql.consolider(new FicheParams(alert,
                    droits == null ? null : droits.droitsOuverts(), droits == null ? null : droits.taux(),
                    feuille == null ? null : feuille.numero(),
                    rdv == null ? null : ((Number) rdv.get("id")).intValue(),
                    (String) creneau.get("medecin"), creneau.get("dateHeure") == null ? null : String.valueOf(creneau.get("dateHeure")),
                    ambulance != null, ambulance == null ? null : (String) ambulance.get("immatriculation"),
                    ambulance == null ? null : ((Number) ambulance.get("etaMinutes")).intValue(), reco));
            return Outcome.ok(f, "Fiche d'intervention #" + f.get("id") + " publiee sur le tableau de bord medical");
        }).value();

        // ---- Etape 5 : Notifications multi-canaux -------------------------
        this.<String>step(ex, "Diffusion des notifications d'urgence (SMS / Email / Webhook)", "REST", () -> {
            notificationService.notifyEmergency(ex);
            return Outcome.ok("SUCCESS", "SMS envoyé au SAMU, Email envoyé au Dr. Ben Ali et Webhook dispatcher activé");
        });

        // ---- Bilan ---------------------------------------------------------
        ex.setFiche(fiche);
        boolean anyFailed = ex.getSteps().stream().anyMatch(s -> "FAILED".equals(s.getStatus()));
        ex.setStatus(fiche == null ? "FAILED" : (anyFailed ? "PARTIAL" : "COMPLETED"));
        ex.setFinishedAt(Instant.now());
        events.publish("workflow", ex);
        log.info("[{}] Workflow termine : {}", ex.getId(), ex.getStatus());
        return ex;
    }

    // =====================================================================
    /** Execute une etape : mesure sa duree, capture les erreurs, diffuse la progression. */
    private <T> StepResult<T> step(WorkflowExecution ex, String name, String protocol, StepAction<T> action) {
        WorkflowStep s = new WorkflowStep(name, protocol);
        ex.getSteps().add(s);
        events.publish("workflow", ex);
        long t0 = System.currentTimeMillis();
        T value = null;
        try {
            Outcome<T> o = action.run();
            value = o.value();
            s.setStatus(o.skipped() ? "SKIPPED" : "SUCCESS");
            s.setDetail(o.detail());
        } catch (Exception e) {
            s.setStatus("FAILED");
            s.setDetail(e.getMessage() == null ? e.toString() : e.getMessage());
            log.warn("[{}] Etape '{}' en echec : {}", ex.getId(), name, s.getDetail());
        }
        s.setDurationMs(System.currentTimeMillis() - t0);
        events.publish("workflow", ex);
        return new StepResult<>(value);
    }

    private record StepResult<T>(T value) {}

    @SuppressWarnings("unchecked")
    private static Map<String, Object> asMap(Object o) {
        return o instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
    }

    /** Consignes pour l'equipe medicale selon le type d'alerte. */
    private String recommandations(AlertEvent a, DroitsCnam droits, boolean ambulance) {
        String base = switch (a.type()) {
            case "CRISE_CARDIAQUE" -> "Suspicion d'arret/trouble du rythme : preparer defibrillateur et ECG, contacter le cardiologue de garde.";
            case "DETRESSE_RESPIRATOIRE" -> "Oxygenotherapie immediate, preparer ventilation assistee, contacter le pneumologue de garde.";
            case "HYPOXEMIE" -> "Controler la saturation, oxygene au masque, evaluer la cause respiratoire.";
            case "CHUTE" -> "Evaluer traumatisme (hanche, crane), imagerie a envisager, verifier l'etat de conscience.";
            case "CRISE_HYPERTENSIVE" -> "Mesure de tension controlee, traitement antihypertenseur selon protocole, rechercher signes neurologiques.";
            case "TACHYCARDIE", "BRADYCARDIE" -> "ECG 12 derivations, bilan ionique, adapter le traitement cardiologique.";
            case "FIEVRE_ELEVEE" -> "Rechercher un foyer infectieux, hemocultures, antipyretique selon protocole.";
            default -> "Evaluation clinique immediate par le medecin de garde.";
        };
        StringBuilder sb = new StringBuilder(base);
        if (ambulance) sb.append(" Ambulance dispatchee : preparer l'accueil aux urgences.");
        if (droits != null && !droits.droitsOuverts())
            sb.append(" Droits CNAM fermes : regularisation administrative a prevoir apres la prise en charge.");
        return sb.toString();
    }
}
