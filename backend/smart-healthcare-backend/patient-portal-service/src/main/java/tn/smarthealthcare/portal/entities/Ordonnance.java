package tn.smarthealthcare.portal.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ordonnances")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Ordonnance {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String patientId;
    private String medecin;
    private LocalDate dateEmission;
    private String remarques;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "ordonnance_lignes", joinColumns = @JoinColumn(name = "ordonnance_id"))
    @Builder.Default
    private List<LigneOrdonnance> lignes = new ArrayList<>();
}
