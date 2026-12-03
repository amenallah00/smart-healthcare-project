package tn.smarthealthcare.teleconsult.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "visio_sessions")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TeleconsultSession {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long rendezVousId;

    @Column(nullable = false)
    private String roomCode;

    private String patientId;
    private String startedBy;

    @Column(nullable = false)
    private String status; // ACTIVE, ENDED

    @Column(nullable = false)
    private LocalDateTime startedAt;

    private LocalDateTime endedAt;
    private Long durationSeconds;
}
