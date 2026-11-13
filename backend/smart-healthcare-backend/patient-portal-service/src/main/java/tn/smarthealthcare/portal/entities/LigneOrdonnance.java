package tn.smarthealthcare.portal.entities;

import jakarta.persistence.Embeddable;
import lombok.*;

@Embeddable
@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class LigneOrdonnance {
    private String medicament;
    private String posologie;
    private String duree;
}
