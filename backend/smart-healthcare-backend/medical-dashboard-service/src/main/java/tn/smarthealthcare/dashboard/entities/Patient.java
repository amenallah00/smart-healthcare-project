package tn.smarthealthcare.dashboard.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.Period;

@Entity
@Table(name = "patients")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Patient {
    @Id
    @Column(length = 20)
    private String id;

    private String nom;
    private String prenom;
    private LocalDate dateNaissance;
    private String sexe;
    /** Service hospitalier (Cardiologie, Pneumologie...). */
    @Column(name = "service_hospitalier")
    private String service;
    private String pathologie;

    @Enumerated(EnumType.STRING)
    private NiveauRisque niveauRisque;

    private String adresse;
    private String telephone;

    /** Champs calcules exposes dans le schema GraphQL. */
    public String getNomComplet() { return prenom + " " + nom; }
    public int getAge() { return Period.between(dateNaissance, LocalDate.now()).getYears(); }
}
