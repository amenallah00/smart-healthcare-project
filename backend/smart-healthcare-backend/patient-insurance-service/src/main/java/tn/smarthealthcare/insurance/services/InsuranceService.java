package tn.smarthealthcare.insurance.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.smarthealthcare.insurance.entities.ActeMedical;
import tn.smarthealthcare.insurance.entities.DossierPatient;
import tn.smarthealthcare.insurance.entities.FeuilleSoins;
import tn.smarthealthcare.insurance.exceptions.ActeInconnuException;
import tn.smarthealthcare.insurance.exceptions.PatientIntrouvableException;
import tn.smarthealthcare.insurance.repositories.ActeMedicalRepository;
import tn.smarthealthcare.insurance.repositories.DossierPatientRepository;
import tn.smarthealthcare.insurance.repositories.FeuilleSoinsRepository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

/** Logique metier : droits CNAM, calcul de couverture, feuilles de soins certifiees. */
@Service
@RequiredArgsConstructor
public class InsuranceService {

    private final DossierPatientRepository patients;
    private final ActeMedicalRepository actes;
    private final FeuilleSoinsRepository feuilles;

    private final AtomicLong sequence = new AtomicLong(1000);

    /** Resultat d'un calcul de couverture. */
    public record Couverture(int taux, BigDecimal total, BigDecimal rembourse, BigDecimal reste) {}

    public DossierPatient getPatient(String patientId) {
        return patients.findById(patientId).orElseThrow(() -> new PatientIntrouvableException(patientId));
    }

    public ActeMedical getActe(String code) {
        return actes.findById(code).orElseThrow(() -> new ActeInconnuException(code));
    }

    /**
     * Taux applique : 0 % si droits fermes ; 100 % pour une ALD ; sinon taux de la nomenclature (80 % / 50 %).
     */
    public Couverture calculer(DossierPatient p, ActeMedical a, int quantite) {
        int taux = !p.droitsOuverts() ? 0 : (p.isAld() ? 100 : a.getTauxRemboursement());
        BigDecimal total = a.getTarifConventionne().multiply(BigDecimal.valueOf(quantite)).setScale(3, RoundingMode.HALF_UP);
        BigDecimal rembourse = total.multiply(BigDecimal.valueOf(taux)).divide(BigDecimal.valueOf(100), 3, RoundingMode.HALF_UP);
        return new Couverture(taux, total, rembourse, total.subtract(rembourse));
    }

    @Transactional
    public FeuilleSoins emettreFeuille(String patientId, String codeActe, String praticien, int quantite) {
        DossierPatient p = getPatient(patientId);
        ActeMedical a = getActe(codeActe);
        Couverture c = calculer(p, a, quantite);
        LocalDateTime now = LocalDateTime.now();
        long n = Math.max(sequence.get(), 1000 + feuilles.count());
        String numero;
        do {
            n++;
            numero = "FS-%d-%06d".formatted(now.getYear(), n);
        } while (feuilles.existsByNumero(numero));
        sequence.set(n);
        FeuilleSoins fs = FeuilleSoins.builder()
                .numero(numero).patientId(patientId).codeActe(a.getCode()).libelleActe(a.getLibelle())
                .praticien(praticien).dateSoins(now).quantite(quantite)
                .montantTotal(c.total()).tauxApplique(c.taux()).montantRembourse(c.rembourse()).resteACharge(c.reste())
                .statut(p.droitsOuverts() ? "CERTIFIEE" : "REFUSEE")
                .build();
        fs.setSignature(signer(fs));
        return feuilles.save(fs);
    }

    public List<FeuilleSoins> historique(String patientId) {
        getPatient(patientId);
        return feuilles.findByPatientIdOrderByDateSoinsDesc(patientId);
    }

    /** Certification : SHA-256 des champs financiers + identifiants de la feuille. */
    public String signer(FeuilleSoins f) {
        try {
            String payload = String.join("|", f.getNumero(), f.getPatientId(), f.getCodeActe(),
                    String.valueOf(f.getQuantite()), f.getMontantTotal().toPlainString(),
                    f.getMontantRembourse().toPlainString(), String.valueOf(f.getDateSoins()));
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (Exception e) {
            throw new IllegalStateException("Signature impossible", e);
        }
    }
}
