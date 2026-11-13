package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlRootElement(name = "emettreFeuilleDeSoinsRequest")
@XmlType(name = "")
public class EmettreFeuilleDeSoinsRequest {

    @XmlElement(name = "patientId")
    private String patientId;

    @XmlElement(name = "codeActe")
    private String codeActe;

    @XmlElement(name = "praticien")
    private String praticien;

    @XmlElement(name = "quantite")
    private Integer quantite;
}
