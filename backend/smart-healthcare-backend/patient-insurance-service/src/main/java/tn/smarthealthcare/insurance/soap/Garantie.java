package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "Garantie")
public class Garantie {

    @XmlElement(name = "codeActe")
    private String codeActe;

    @XmlElement(name = "libelleActe")
    private String libelleActe;

    @XmlElement(name = "tarifConventionne")
    private BigDecimal tarifConventionne;

    @XmlElement(name = "tauxRemboursement")
    private Integer tauxRemboursement;

    @XmlElement(name = "montantRembourse")
    private BigDecimal montantRembourse;

    @XmlElement(name = "resteACharge")
    private BigDecimal resteACharge;
}
