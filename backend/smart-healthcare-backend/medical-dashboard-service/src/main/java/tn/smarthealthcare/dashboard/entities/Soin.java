package tn.smarthealthcare.dashboard.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "soins")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Soin {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String patientId;
    @Column(name = "date_soin")
    private LocalDateTime date;
    /** CONSULTATION, ANALYSE, IMAGERIE, HOSPITALISATION, URGENCE... */
    private String type;
    private String description;
    private String praticien;
}
