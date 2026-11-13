package tn.smarthealthcare.insurance.soap;

import jakarta.xml.bind.annotation.*;
import lombok.Data;
import lombok.NoArgsConstructor;

/** Message SOAP — contrat defini dans patient-insurance.xsd. */
@Data
@NoArgsConstructor
@XmlAccessorType(XmlAccessType.FIELD)
@XmlRootElement(name = "comparerGarantiesRequest")
@XmlType(name = "")
public class ComparerGarantiesRequest {

    @XmlElement(name = "patientId")
    private String patientId;

    @XmlElement(name = "codeActe1")
    private String codeActe1;

    @XmlElement(name = "codeActe2")
    private String codeActe2;
}
