package tn.smarthealthcare.portal.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.smarthealthcare.portal.dto.Requests.PatientRequest;
import tn.smarthealthcare.portal.dto.Requests.PatientUpdateRequest;
import tn.smarthealthcare.portal.entities.Patient;
import tn.smarthealthcare.portal.exceptions.ConflictException;
import tn.smarthealthcare.portal.exceptions.NotFoundException;
import tn.smarthealthcare.portal.repositories.PatientRepository;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PatientService {

    private final PatientRepository repo;

    public List<Patient> findAll() { return repo.findAll(); }

    public Patient get(String id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Patient introuvable : " + id));
    }

    public Patient create(PatientRequest r) {
        if (repo.existsById(r.id())) throw new ConflictException("Patient deja existant : " + r.id());
        return repo.save(Patient.builder().id(r.id()).nom(r.nom()).prenom(r.prenom())
                .dateNaissance(r.dateNaissance()).telephone(r.telephone()).email(r.email())
                .adresse(r.adresse()).groupeSanguin(r.groupeSanguin()).build());
    }

    /** Mise a jour partielle : seuls les champs fournis sont modifies. */
    public Patient update(String id, PatientUpdateRequest r) {
        Patient p = get(id);
        if (r.nom() != null) p.setNom(r.nom());
        if (r.prenom() != null) p.setPrenom(r.prenom());
        if (r.telephone() != null) p.setTelephone(r.telephone());
        if (r.email() != null) p.setEmail(r.email());
        if (r.adresse() != null) p.setAdresse(r.adresse());
        return repo.save(p);
    }

    public void delete(String id) {
        repo.delete(get(id));
    }
}
