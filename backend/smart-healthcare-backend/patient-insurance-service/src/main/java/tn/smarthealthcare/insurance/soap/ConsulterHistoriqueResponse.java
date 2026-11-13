package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlRootElement(name = "consulterHistoriqueResponse")
@XmlType(name = "")
public class ConsulterHistoriqueResponse {

    @XmlElement(name = "patientId")
    private String patientId;

    @XmlElement(name = "nomComplet")
    private String nomComplet;

    @XmlElement(name = "totalRembourse")
    private BigDecimal totalRembourse;

    @XmlElement(name = "feuille")
    private List<FeuilleDeSoins> feuilles = new ArrayList<>();
}
