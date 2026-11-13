package tn.smarthealthcare.insurance.entities;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Feuille de soins certifiee emise suite a un acte medical. */
@Entity
@Table(name = "feuilles_soins")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class FeuilleSoins {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true)
    private String numero;

    private String patientId;
    private String codeActe;
    private String libelleActe;
    private String praticien;
    private LocalDateTime dateSoins;
    private int quantite;

    @Column(precision = 10, scale = 3) private BigDecimal montantTotal;
    private int tauxApplique;
    @Column(precision = 10, scale = 3) private BigDecimal montantRembourse;
    @Column(precision = 10, scale = 3) private BigDecimal resteACharge;

    /** Empreinte SHA-256 qui certifie l'integrite de la feuille. */
    @Column(length = 64)
    private String signature;

    /** CERTIFIEE ou REFUSEE (droits non ouverts -> remboursement nul). */
    private String statut;
}
