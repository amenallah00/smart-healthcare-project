package tn.smarthealthcare.portal.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/** Envoi d'une ambulance (SAMU) vers le domicile d'un patient. */
@Entity
@Table(name = "ambulance_dispatches")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class AmbulanceDispatch {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String patientId;
    private String adresse;
    private String motif;
    private String immatriculation;
    private int etaMinutes;
    /** EN_ROUTE, SUR_PLACE, TERMINE */
    private String statut;
    private LocalDateTime creeLe;
}
