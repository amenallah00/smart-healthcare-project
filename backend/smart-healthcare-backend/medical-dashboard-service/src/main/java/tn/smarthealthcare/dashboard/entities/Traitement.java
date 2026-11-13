package tn.smarthealthcare.dashboard.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "traitements")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Traitement {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String patientId;
    private String medicament;
    private String posologie;
    private LocalDate debut;
    /** null = traitement en cours. */
    private LocalDate fin;
}
