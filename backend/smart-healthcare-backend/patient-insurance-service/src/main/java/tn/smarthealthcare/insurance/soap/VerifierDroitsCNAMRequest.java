package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlRootElement(name = "verifierDroitsCNAMRequest")
@XmlType(name = "")
public class VerifierDroitsCNAMRequest {

    @XmlElement(name = "patientId")
    private String patientId;

    @XmlElement(name = "codeActe")
    private String codeActe;
}
