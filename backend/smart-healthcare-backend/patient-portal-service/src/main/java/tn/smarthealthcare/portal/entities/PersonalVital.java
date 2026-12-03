package tn.smarthealthcare.portal.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "personal_vitals")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class PersonalVital {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String patientId;

    private Integer systolic;
    private Integer diastolic;
    private Double glucose;
    private Double weight;
    private Integer heartRate;

    @Column(length = 500)
    private String notes;

    @Column(nullable = false)
    private LocalDateTime recordedAt;
}
