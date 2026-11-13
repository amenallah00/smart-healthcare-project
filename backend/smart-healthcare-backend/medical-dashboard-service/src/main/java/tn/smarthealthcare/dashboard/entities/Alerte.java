package tn.smarthealthcare.dashboard.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "alertes")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Alerte {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String patientId;
    private String type;
    /** MODERATE, HIGH ou CRITICAL (aligne sur le proto gRPC). */
    private String gravite;
    private String message;
    private Double valeur;
    private String unite;
    private LocalDateTime creeLe;
    private boolean traitee;
}
