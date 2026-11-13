package tn.smarthealthcare.dashboard.dto;

import java.util.List;

/** Types d'entree/sortie GraphQL qui ne sont pas des entites. */
public final class Dtos {
    private Dtos() {}

    public record ConstanteInput(String patientId, Integer frequenceCardiaque, Integer spo2, Double temperature,
                                 Integer tensionSystolique, Integer tensionDiastolique) {}

    public record AlerteInput(String patientId, String type, String gravite, String message, Double valeur, String unite) {}

    public record FicheInterventionInput(String patientId, String alerteType, String gravite, Double valeurMesuree,
                                         String unite, Boolean priseEnChargeCnam, Integer tauxRemboursement,
                                         String feuilleSoinsNumero, Integer rendezVousId, String medecinAssigne,
                                         String creneauDateHeure, Boolean ambulanceDispatchee,
                                         String ambulanceImmatriculation, Integer ambulanceEta, String recommandations) {}

    public record Compte(String libelle, int nombre) {}

    public record ResumeSoins(int total, String derniereDate, List<Compte> parType) {}

    public record Statistiques(int totalPatients, int alertesNonTraitees, List<Compte> parNiveauRisque, List<Compte> parService) {}
}
