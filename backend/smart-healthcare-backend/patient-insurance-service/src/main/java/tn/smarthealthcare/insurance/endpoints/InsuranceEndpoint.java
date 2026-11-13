package tn.smarthealthcare.insurance.endpoints;

import lombok.RequiredArgsConstructor;
import org.springframework.ws.server.endpoint.annotation.Endpoint;
import org.springframework.ws.server.endpoint.annotation.PayloadRoot;
import org.springframework.ws.server.endpoint.annotation.RequestPayload;
import org.springframework.ws.server.endpoint.annotation.ResponsePayload;
import tn.smarthealthcare.insurance.config.WebServiceConfig;
import tn.smarthealthcare.insurance.entities.ActeMedical;
import tn.smarthealthcare.insurance.entities.DossierPatient;
import tn.smarthealthcare.insurance.entities.FeuilleSoins;
import tn.smarthealthcare.insurance.services.InsuranceService;
import tn.smarthealthcare.insurance.services.InsuranceService.Couverture;
import tn.smarthealthcare.insurance.soap.*;

import java.math.BigDecimal;
import java.util.List;

/** Endpoint SOAP : 4 operations (verifierDroitsCNAM, emettreFeuilleDeSoins, consulterHistorique, comparerGaranties). */
@Endpoint
@RequiredArgsConstructor
public class InsuranceEndpoint {

    private static final String NS = WebServiceConfig.NAMESPACE;
    private final InsuranceService service;

    @PayloadRoot(namespace = NS, localPart = "verifierDroitsCNAMRequest")
    @ResponsePayload
    public VerifierDroitsCNAMResponse verifierDroits(@RequestPayload VerifierDroitsCNAMRequest req) {
        DossierPatient p = service.getPatient(req.getPatientId());
        ActeMedical a = service.getActe(req.getCodeActe());
        Couverture c = service.calculer(p, a, 1);

        VerifierDroitsCNAMResponse r = new VerifierDroitsCNAMResponse();
        r.setPatientId(p.getPatientId());
        r.setNomComplet(p.nomComplet());
        r.setMatriculeCnam(p.getMatriculeCnam());
        r.setCodeVignette(p.getCodeVignette());
        r.setDroitsOuverts(p.droitsOuverts());
        r.setStatutDroits(p.getStatutDroits());
        r.setDateFinDroits(String.valueOf(p.getDateFinDroits()));
        r.setCodeActe(a.getCode());
        r.setLibelleActe(a.getLibelle());
        r.setTarifConventionne(c.total());
        r.setTauxRemboursement(c.taux());
        r.setMontantRembourse(c.rembourse());
        r.setResteACharge(c.reste());
        r.setMessage(p.droitsOuverts()
                ? (p.isAld() ? "Droits ouverts - ALD : prise en charge a 100 %"
                             : "Droits ouverts - remboursement a " + c.taux() + " %")
                : "Droits CNAM expires ou fermes - aucune prise en charge");
        return r;
    }

    @PayloadRoot(namespace = NS, localPart = "emettreFeuilleDeSoinsRequest")
    @ResponsePayload
    public EmettreFeuilleDeSoinsResponse emettreFeuille(@RequestPayload EmettreFeuilleDeSoinsRequest req) {
        int quantite = req.getQuantite() == null || req.getQuantite() < 1 ? 1 : req.getQuantite();
        FeuilleSoins fs = service.emettreFeuille(req.getPatientId(), req.getCodeActe(), req.getPraticien(), quantite);
        EmettreFeuilleDeSoinsResponse r = new EmettreFeuilleDeSoinsResponse();
        r.setFeuille(toSoap(fs));
        return r;
    }

    @PayloadRoot(namespace = NS, localPart = "consulterHistoriqueRequest")
    @ResponsePayload
    public ConsulterHistoriqueResponse consulterHistorique(@RequestPayload ConsulterHistoriqueRequest req) {
        DossierPatient p = service.getPatient(req.getPatientId());
        List<FeuilleSoins> list = service.historique(req.getPatientId());
        ConsulterHistoriqueResponse r = new ConsulterHistoriqueResponse();
        r.setPatientId(p.getPatientId());
        r.setNomComplet(p.nomComplet());
        BigDecimal total = BigDecimal.ZERO;
        for (FeuilleSoins fs : list) {
            r.getFeuilles().add(toSoap(fs));
            total = total.add(fs.getMontantRembourse());
        }
        r.setTotalRembourse(total);
        return r;
    }

    @PayloadRoot(namespace = NS, localPart = "comparerGarantiesRequest")
    @ResponsePayload
    public ComparerGarantiesResponse comparerGaranties(@RequestPayload ComparerGarantiesRequest req) {
        DossierPatient p = service.getPatient(req.getPatientId());
        ActeMedical a1 = service.getActe(req.getCodeActe1());
        ActeMedical a2 = service.getActe(req.getCodeActe2());
        Couverture c1 = service.calculer(p, a1, 1);
        Couverture c2 = service.calculer(p, a2, 1);

        ComparerGarantiesResponse r = new ComparerGarantiesResponse();
        r.setPatientId(p.getPatientId());
        r.setGarantie1(toGarantie(a1, c1));
        r.setGarantie2(toGarantie(a2, c2));
        int cmp = Integer.compare(c1.taux(), c2.taux());
        r.setMeilleureCouverture(cmp == 0 ? "EGALE" : (cmp > 0 ? a1.getCode() : a2.getCode()));
        r.setDifferenceRemboursement(c1.rembourse().subtract(c2.rembourse()).abs());
        r.setCommentaire(cmp == 0
                ? "Les deux prises en charge ont le meme taux (" + c1.taux() + " %)"
                : "Ecart de taux : " + Math.abs(c1.taux() - c2.taux()) + " points en faveur de "
                  + (cmp > 0 ? a1.getCode() : a2.getCode()));
        return r;
    }

    // ---- mappers entite -> message SOAP ----
    private FeuilleDeSoins toSoap(FeuilleSoins f) {
        FeuilleDeSoins x = new FeuilleDeSoins();
        x.setNumero(f.getNumero());
        x.setPatientId(f.getPatientId());
        x.setCodeActe(f.getCodeActe());
        x.setLibelleActe(f.getLibelleActe());
        x.setPraticien(f.getPraticien());
        x.setDateSoins(String.valueOf(f.getDateSoins()));
        x.setQuantite(f.getQuantite());
        x.setMontantTotal(f.getMontantTotal());
        x.setTauxApplique(f.getTauxApplique());
        x.setMontantRembourse(f.getMontantRembourse());
        x.setResteACharge(f.getResteACharge());
        x.setSignature(f.getSignature());
        x.setStatut(f.getStatut());
        return x;
    }

    private Garantie toGarantie(ActeMedical a, Couverture c) {
        Garantie g = new Garantie();
        g.setCodeActe(a.getCode());
        g.setLibelleActe(a.getLibelle());
        g.setTarifConventionne(c.total());
        g.setTauxRemboursement(c.taux());
        g.setMontantRembourse(c.rembourse());
        g.setResteACharge(c.reste());
        return g;
    }
}
