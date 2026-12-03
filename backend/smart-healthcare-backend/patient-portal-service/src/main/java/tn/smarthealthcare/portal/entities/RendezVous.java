package tn.smarthealthcare.portal.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "rendez_vous")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class RendezVous {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String patientId;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "creneau_id")
    private Creneau creneau;

    private String motif;

    /** PLANIFIE, ANNULE, TERMINE ou URGENCE. */
    private String statut;

    private boolean urgent;
    private boolean reminderSent;
    private LocalDateTime creeLe;
}
