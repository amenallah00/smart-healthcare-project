package tn.smarthealthcare.orchestrator.clients;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.w3c.dom.Document;
import org.w3c.dom.NodeList;
import tn.smarthealthcare.orchestrator.config.HttpClients;
import tn.smarthealthcare.orchestrator.config.OrchestratorProperties;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Client du service SOAP (patient-insurance-service).
 * Construit l'enveloppe SOAP a la main et lit la reponse en XML : aucune classe generee requise.
 */
@Component
public class InsuranceSoapClient {

    private static final String NS = "http://smarthealthcare.tn/insurance";
    private static final Pattern FAULT = Pattern.compile("<faultstring[^>]*>(.*?)</faultstring>", Pattern.DOTALL);

    private final RestClient rest;

    public InsuranceSoapClient(OrchestratorProperties props) {
        this.rest = HttpClients.create(props.insuranceUrl(), 5000);
    }

    public record DroitsCnam(boolean droitsOuverts, int taux, String message, String nomComplet,
                             String matriculeCnam, String statutDroits, String codeVignette) {}

    public record FeuilleInfo(String numero, String statut, String montantRembourse, String signature) {}

    public DroitsCnam verifierDroits(String patientId, String codeActe) {
        Document d = call("<ins:verifierDroitsCNAMRequest><ins:patientId>" + esc(patientId) + "</ins:patientId>"
                + "<ins:codeActe>" + esc(codeActe) + "</ins:codeActe></ins:verifierDroitsCNAMRequest>");
        return new DroitsCnam(
                Boolean.parseBoolean(text(d, "droitsOuverts")),
                Integer.parseInt(text(d, "tauxRemboursement")),
                text(d, "message"), text(d, "nomComplet"), text(d, "matriculeCnam"),
                text(d, "statutDroits"), text(d, "codeVignette"));
    }

    public FeuilleInfo emettreFeuille(String patientId, String codeActe, String praticien) {
        Document d = call("<ins:emettreFeuilleDeSoinsRequest><ins:patientId>" + esc(patientId) + "</ins:patientId>"
                + "<ins:codeActe>" + esc(codeActe) + "</ins:codeActe><ins:praticien>" + esc(praticien) + "</ins:praticien>"
                + "<ins:quantite>1</ins:quantite></ins:emettreFeuilleDeSoinsRequest>");
        return new FeuilleInfo(text(d, "numero"), text(d, "statut"), text(d, "montantRembourse"), text(d, "signature"));
    }

    /** Ping : le WSDL est-il servi ? */
    public boolean isUp() {
        try {
            String wsdl = rest.get().uri("/ws/patient-insurance.wsdl").retrieve().body(String.class);
            return wsdl != null && wsdl.contains("definitions");
        } catch (Exception e) {
            return false;
        }
    }

    // ------------------------------------------------------------------
    private Document call(String bodyXml) {
        String envelope = "<soapenv:Envelope xmlns:soapenv=\"http://schemas.xmlsoap.org/soap/envelope/\" xmlns:ins=\"" + NS + "\">"
                + "<soapenv:Header/><soapenv:Body>" + bodyXml + "</soapenv:Body></soapenv:Envelope>";
        try {
            String xml = rest.post().uri("/ws").contentType(MediaType.TEXT_XML).accept(MediaType.TEXT_XML, MediaType.APPLICATION_XML)
                    .body(envelope).retrieve().body(String.class);
            return parse(xml);
        } catch (RestClientResponseException e) {
            // Un SOAP Fault est renvoye avec le statut HTTP 500
            Matcher m = FAULT.matcher(e.getResponseBodyAsString());
            throw new IllegalStateException("SOAP Fault : " + (m.find() ? m.group(1).trim() : e.getMessage()), e);
        }
    }

    private Document parse(String xml) {
        try {
            DocumentBuilderFactory f = DocumentBuilderFactory.newInstance();
            f.setNamespaceAware(true);
            f.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
            f.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
            return f.newDocumentBuilder().parse(new ByteArrayInputStream(xml.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("Reponse SOAP illisible", e);
        }
    }

    private static String text(Document d, String localName) {
        NodeList nl = d.getElementsByTagNameNS("*", localName);
        return nl.getLength() == 0 ? null : nl.item(0).getTextContent();
    }

    private static String esc(String s) {
        return s == null ? "" : s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
