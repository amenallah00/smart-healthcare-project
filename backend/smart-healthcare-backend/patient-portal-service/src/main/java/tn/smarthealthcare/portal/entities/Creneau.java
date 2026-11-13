package tn.smarthealthcare.portal.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/** Creneau de consultation propose par un medecin. */
@Entity
@Table(name = "creneaux")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Creneau {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String medecin;
    private String specialite;
    private LocalDateTime dateHeure;
    private int dureeMinutes;
    private boolean disponible;
}
