package tn.smarthealthcare.insurance.entities;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

/** Nomenclature des actes medicaux cotes en lettres-cles (C, CS, V, K, B, Z...). */
@Entity
@Table(name = "actes_medicaux")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ActeMedical {

    @Id
    @Column(length = 10)
    private String code;

    private String libelle;

    /** Tarif conventionnel en TND. */
    @Column(precision = 10, scale = 3)
    private BigDecimal tarifConventionne;

    /** Taux de remboursement de base : 80 ou 50 (%). */
    private int tauxRemboursement;
}
