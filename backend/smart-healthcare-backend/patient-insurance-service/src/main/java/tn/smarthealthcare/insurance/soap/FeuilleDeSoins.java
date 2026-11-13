package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlType(name = "FeuilleDeSoins")
public class FeuilleDeSoins {

    @XmlElement(name = "numero")
    private String numero;

    @XmlElement(name = "patientId")
    private String patientId;

    @XmlElement(name = "codeActe")
    private String codeActe;

    @XmlElement(name = "libelleActe")
    private String libelleActe;

    @XmlElement(name = "praticien")
    private String praticien;

    @XmlElement(name = "dateSoins")
    private String dateSoins;

    @XmlElement(name = "quantite")
    private Integer quantite;

    @XmlElement(name = "montantTotal")
    private BigDecimal montantTotal;

    @XmlElement(name = "tauxApplique")
    private Integer tauxApplique;

    @XmlElement(name = "montantRembourse")
    private BigDecimal montantRembourse;

    @XmlElement(name = "resteACharge")
    private BigDecimal resteACharge;

    @XmlElement(name = "signature")
    private String signature;

    @XmlElement(name = "statut")
    private String statut;
}
