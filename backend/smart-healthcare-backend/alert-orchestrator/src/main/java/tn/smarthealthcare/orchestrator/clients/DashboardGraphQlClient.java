package tn.smarthealthcare.orchestrator.clients;

import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import tn.smarthealthcare.orchestrator.config.HttpClients;
import tn.smarthealthcare.orchestrator.config.OrchestratorProperties;
import tn.smarthealthcare.orchestrator.model.AlertEvent;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Client GraphQL (medical-dashboard-service) : historise l'alerte puis recupere la fiche consolidee en UNE requete. */
@Component
public class DashboardGraphQlClient {

    private static final ParameterizedTypeReference<Map<String, Object>> MAP = new ParameterizedTypeReference<>() {};

    private static final String MUTATION = """
            mutation($alerte: AlerteInput!, $fiche: FicheInterventionInput!) {
              a: enregistrerAlerte(input: $alerte) { id }
              f: creerFicheIntervention(input: $fiche) { id }
            }""";

    private static final String MUTATION_CONSTANTE = """
            mutation($c: ConstanteInput!) { enregistrerConstante(input: $c) { id } }""";

    private static final String FICHE_QUERY = """
            query($id: ID!) {
              ficheIntervention(id: $id) {
                id alerteType gravite valeurMesuree unite statut
                priseEnChargeCnam tauxRemboursement feuilleSoinsNumero
                rendezVousId medecinAssigne creneauDateHeure
                ambulanceDispatchee ambulanceImmatriculation ambulanceEta
                recommandations creeLe
                patient {
                  id nomComplet age sexe service pathologie niveauRisque adresse telephone
                  constantes(limit: 5) { mesureLe frequenceCardiaque spo2 temperature tensionSystolique tensionDiastolique }
                  alertes(limit: 3) { id type gravite message creeLe traitee }
                  traitements { medicament posologie }
                  resumeSoins { total derniereDate parType { libelle nombre } }
                }
              }
            }""";

    private final RestClient rest;

    public DashboardGraphQlClient(OrchestratorProperties props) {
        this.rest = HttpClients.create(props.dashboardUrl(), 8000);
    }

    /** Parametres de la fiche d'intervention a creer. */
    public record FicheParams(AlertEvent alert, Boolean priseEnChargeCnam, Integer taux, String feuilleNumero,
                              Integer rendezVousId, String medecin, String creneau,
                              boolean ambulance, String immatriculation, Integer eta, String recommandations) {}

    /** @return la fiche d'intervention enrichie (profil + constantes + alertes + traitements + soins). */
    @SuppressWarnings("unchecked")
    public Map<String, Object> consolider(FicheParams p) {
        AlertEvent a = p.alert();

        // 1) constantes vitales de l'alerte (si le capteur les a fournies)
        if (a.vitals() != null) {
            AlertEvent.Vitals v = a.vitals();
            Map<String, Object> c = new LinkedHashMap<>();
            c.put("patientId", a.patientId());
            if (v.heartRate() > 0) c.put("frequenceCardiaque", v.heartRate());
            if (v.spo2() > 0) c.put("spo2", v.spo2());
            if (v.temperature() > 0) c.put("temperature", v.temperature());
            if (v.systolic() > 0) c.put("tensionSystolique", v.systolic());
            if (v.diastolic() > 0) c.put("tensionDiastolique", v.diastolic());
            execute(MUTATION_CONSTANTE, Map.of("c", c));
        }

        // 2) alerte + fiche d'intervention
        Map<String, Object> alerte = new LinkedHashMap<>();
        alerte.put("patientId", a.patientId());
        alerte.put("type", a.type());
        alerte.put("gravite", a.severity());
        alerte.put("message", a.message());
        alerte.put("valeur", a.measuredValue());
        alerte.put("unite", a.unit());

        Map<String, Object> fiche = new LinkedHashMap<>();
        fiche.put("patientId", a.patientId());
        fiche.put("alerteType", a.type());
        fiche.put("gravite", a.severity());
        fiche.put("valeurMesuree", a.measuredValue());
        fiche.put("unite", a.unit());
        fiche.put("priseEnChargeCnam", p.priseEnChargeCnam());
        fiche.put("tauxRemboursement", p.taux());
        fiche.put("feuilleSoinsNumero", p.feuilleNumero());
        fiche.put("rendezVousId", p.rendezVousId());
        fiche.put("medecinAssigne", p.medecin());
        fiche.put("creneauDateHeure", p.creneau());
        fiche.put("ambulanceDispatchee", p.ambulance());
        fiche.put("ambulanceImmatriculation", p.immatriculation());
        fiche.put("ambulanceEta", p.eta());
        fiche.put("recommandations", p.recommandations());

        Map<String, Object> created = execute(MUTATION, Map.of("alerte", alerte, "fiche", fiche));
        Object id = ((Map<String, Object>) created.get("f")).get("id");

        // 3) fiche consolidee : une seule requete pour tout recuperer
        Map<String, Object> data = execute(FICHE_QUERY, Map.of("id", String.valueOf(id)));
        return (Map<String, Object>) data.get("ficheIntervention");
    }

    public boolean isUp() {
        try {
            execute("{ __typename }", Map.of());
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    // ------------------------------------------------------------------
    @SuppressWarnings("unchecked")
    private Map<String, Object> execute(String query, Map<String, Object> variables) {
        Map<String, Object> response = rest.post().uri("/graphql")
                .body(Map.of("query", query, "variables", variables))
                .retrieve().body(MAP);
        if (response == null) throw new IllegalStateException("Reponse GraphQL vide");
        Object errors = response.get("errors");
        if (errors instanceof List<?> l && !l.isEmpty()) {
            Object first = l.get(0);
            String msg = first instanceof Map<?, ?> m ? String.valueOf(m.get("message")) : String.valueOf(first);
            throw new IllegalStateException("Erreur GraphQL : " + msg);
        }
        return (Map<String, Object>) response.get("data");
    }
}
