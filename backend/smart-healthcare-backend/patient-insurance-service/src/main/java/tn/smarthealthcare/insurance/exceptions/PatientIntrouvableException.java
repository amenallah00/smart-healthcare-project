package tn.smarthealthcare.insurance.exceptions;

import org.springframework.ws.soap.server.endpoint.annotation.FaultCode;
import org.springframework.ws.soap.server.endpoint.annotation.SoapFault;

/** Convertie automatiquement en SOAP Fault (Client) par Spring-WS. */
@SoapFault(faultCode = FaultCode.CLIENT)
public class PatientIntrouvableException extends RuntimeException {
    public PatientIntrouvableException(String patientId) {
        super("Patient introuvable : " + patientId);
    }
}
