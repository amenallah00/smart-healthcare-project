package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlRootElement(name = "verifierDroitsCNAMResponse")
@XmlType(name = "")
public class VerifierDroitsCNAMResponse {

    @XmlElement(name = "patientId")
    private String patientId;

    @XmlElement(name = "nomComplet")
    private String nomComplet;

    @XmlElement(name = "matriculeCnam")
    private String matriculeCnam;

    @XmlElement(name = "codeVignette")
    private String codeVignette;

    @XmlElement(name = "droitsOuverts")
    private Boolean droitsOuverts;

    @XmlElement(name = "statutDroits")
    private String statutDroits;

    @XmlElement(name = "dateFinDroits")
    private String dateFinDroits;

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

    @XmlElement(name = "message")
    private String message;
}
