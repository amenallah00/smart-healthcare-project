package tn.smarthealthcare.triage.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "triage_assessments")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TriageAssessment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String patientId;

    private Integer heartRate;
    private Integer spo2;
    private Double temperature;
    private Integer systolic;
    private Boolean fallDetected;
    private String alertType;

    @Column(nullable = false)
    private int news2Score;

    @Column(nullable = false)
    private String triageLevel; // VERT_STANDARD, JAUNE_SURVEILLANCE, ORANGE_URGENT, ROUGE_CRITIQUE

    @Column(nullable = false)
    private String recommendedService;

    @Column(nullable = false, length = 1000)
    private String clinicalGuidance;

    @Column(nullable = false)
    private LocalDateTime assessedAt;
}
