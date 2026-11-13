package tn.smarthealthcare.insurance.exceptions;

import org.springframework.ws.soap.server.endpoint.annotation.FaultCode;
import org.springframework.ws.soap.server.endpoint.annotation.SoapFault;

@SoapFault(faultCode = FaultCode.CLIENT)
public class ActeInconnuException extends RuntimeException {
    public ActeInconnuException(String code) {
        super("Acte medical inconnu dans la nomenclature : " + code);
    }
}
