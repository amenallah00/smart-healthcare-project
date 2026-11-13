package tn.smarthealthcare.insurance.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/** Dossier patient institutionnel + droits d'assurance maladie (CNAM). */
@Entity
@Table(name = "dossiers_patients")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DossierPatient {

    /** Identifiant unique du patient, partage par tous les microservices (ex. PAT-001). */
    @Id
    @Column(length = 20)
    private String patientId;

    private String nom;
    private String prenom;
    private LocalDate dateNaissance;

    /** Matricule assure social (identifiant CNAM). */
    @Column(unique = true)
    private String matriculeCnam;

    /** Code de la vignette / regime (ex. CNAM-V010 = assure actif, CNAM-V020 = retraite). */
    private String codeVignette;

    /** Statut des droits : ACTIF ou EXPIRE. */
    private String statutDroits;

    private LocalDate dateFinDroits;

    /** Affection de longue duree : prise en charge a 100 %. */
    private boolean ald;

    public String nomComplet() {
        return prenom + " " + nom;
    }

    public boolean droitsOuverts() {
        return "ACTIF".equals(statutDroits) && dateFinDroits != null && !dateFinDroits.isBefore(LocalDate.now());
    }
}
