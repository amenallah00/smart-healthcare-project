package tn.smarthealthcare.teleconsult.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "teleconsult_messages")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TeleconsultMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long rendezVousId;

    @Column(nullable = false)
    private String senderName;

    @Column(nullable = false)
    private String senderRole;

    @Column(nullable = false, length = 1500)
    private String content;

    @Column(nullable = false)
    private LocalDateTime sentAt;
}
