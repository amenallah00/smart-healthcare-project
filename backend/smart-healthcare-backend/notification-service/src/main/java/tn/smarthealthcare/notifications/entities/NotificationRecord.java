package tn.smarthealthcare.notifications.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "notifications")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class NotificationRecord {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String externalId;

    @Column(nullable = false)
    private String channel; // SMS, EMAIL, WEBHOOK

    @Column(nullable = false)
    private String recipient;

    @Column(nullable = false)
    private String subject;

    @Column(nullable = false, length = 1500)
    private String content;

    private String patientId;
    private String severity;
    private String category; // URGENCE, RAPPEL_RDV, SYSTEM

    @Column(nullable = false)
    private String status; // SENT

    @Builder.Default
    @Column(nullable = false)
    private boolean readFlag = false;

    @Column(nullable = false)
    private LocalDateTime timestamp;
}
