package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlRootElement(name = "comparerGarantiesResponse")
@XmlType(name = "")
public class ComparerGarantiesResponse {

    @XmlElement(name = "patientId")
    private String patientId;

    @XmlElement(name = "garantie1")
    private Garantie garantie1;

    @XmlElement(name = "garantie2")
    private Garantie garantie2;

    @XmlElement(name = "meilleureCouverture")
    private String meilleureCouverture;

    @XmlElement(name = "differenceRemboursement")
    private BigDecimal differenceRemboursement;

    @XmlElement(name = "commentaire")
    private String commentaire;
}
