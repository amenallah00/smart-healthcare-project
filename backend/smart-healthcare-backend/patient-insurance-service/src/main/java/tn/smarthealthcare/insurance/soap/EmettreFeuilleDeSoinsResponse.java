package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlRootElement(name = "emettreFeuilleDeSoinsResponse")
@XmlType(name = "")
public class EmettreFeuilleDeSoinsResponse {

    @XmlElement(name = "feuille")
    private FeuilleDeSoins feuille;
}
