package tn.smarthealthcare.portal.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.smarthealthcare.portal.dto.Requests.AmbulanceRequest;
import tn.smarthealthcare.portal.entities.AmbulanceDispatch;
import tn.smarthealthcare.portal.entities.Patient;
import tn.smarthealthcare.portal.repositories.AmbulanceDispatchRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

@Service
@RequiredArgsConstructor
public class AmbulanceService {

    private final AmbulanceDispatchRepository repo;
    private final PatientService patients;

    public AmbulanceDispatch dispatch(AmbulanceRequest r) {
        Patient p = patients.get(r.patientId());
        String adresse = (r.adresse() == null || r.adresse().isBlank()) ? p.getAdresse() : r.adresse();
        ThreadLocalRandom rnd = ThreadLocalRandom.current();
        return repo.save(AmbulanceDispatch.builder().patientId(p.getId()).adresse(adresse)
                .motif(r.motif() == null ? "Urgence medicale a domicile" : r.motif())
                .immatriculation("SAMU-" + (100 + rnd.nextInt(900)))
                .etaMinutes(7 + rnd.nextInt(9))
                .statut("EN_ROUTE").creeLe(LocalDateTime.now()).build());
    }

    public List<AmbulanceDispatch> list(String patientId) {
        return patientId == null || patientId.isBlank() ? repo.findAll() : repo.findByPatientIdOrderByCreeLeDesc(patientId);
    }
}
