package tn.smarthealthcare.dashboard.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "fiches_intervention")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class FicheIntervention {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String patientId;
    private String alerteType;
    private String gravite;
    private Double valeurMesuree;
    private String unite;
    private String statut;

    // Resultat du SOAP (assurance)
    private Boolean priseEnChargeCnam;
    private Integer tauxRemboursement;
    private String feuilleSoinsNumero;

    // Resultat du REST (rendez-vous / ambulance)
    private Integer rendezVousId;
    private String medecinAssigne;
    private String creneauDateHeure;
    private boolean ambulanceDispatchee;
    private String ambulanceImmatriculation;
    private Integer ambulanceEta;

    @Column(length = 1000)
    private String recommandations;
    private LocalDateTime creeLe;
}
