package tn.smarthealthcare.dashboard.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "constantes_vitales")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ConstanteVitale {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String patientId;
    private LocalDateTime mesureLe;
    private Integer frequenceCardiaque;
    private Integer spo2;
    private Double temperature;
    private Integer tensionSystolique;
    private Integer tensionDiastolique;
}
