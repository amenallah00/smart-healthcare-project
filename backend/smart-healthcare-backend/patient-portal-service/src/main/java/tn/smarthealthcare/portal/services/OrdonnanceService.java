package tn.smarthealthcare.portal.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.smarthealthcare.portal.dto.Requests.OrdonnanceRequest;
import tn.smarthealthcare.portal.entities.Ordonnance;
import tn.smarthealthcare.portal.exceptions.NotFoundException;
import tn.smarthealthcare.portal.repositories.OrdonnanceRepository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class OrdonnanceService {

    private final OrdonnanceRepository repo;
    private final PatientService patients;

    public List<Ordonnance> list(String patientId) {
        return patientId == null || patientId.isBlank() ? repo.findAll() : repo.findByPatientIdOrderByDateEmissionDesc(patientId);
    }

    public Ordonnance get(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Ordonnance introuvable : " + id));
    }

    public Ordonnance create(OrdonnanceRequest r) {
        patients.get(r.patientId());
        return repo.save(Ordonnance.builder().patientId(r.patientId()).medecin(r.medecin())
                .remarques(r.remarques()).dateEmission(LocalDate.now()).lignes(new ArrayList<>(r.lignes())).build());
    }
}
