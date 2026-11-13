package tn.smarthealthcare.portal.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.smarthealthcare.portal.dto.Requests.*;
import tn.smarthealthcare.portal.entities.Creneau;
import tn.smarthealthcare.portal.entities.RendezVous;
import tn.smarthealthcare.portal.exceptions.ConflictException;
import tn.smarthealthcare.portal.exceptions.NotFoundException;
import tn.smarthealthcare.portal.repositories.CreneauRepository;
import tn.smarthealthcare.portal.repositories.RendezVousRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RendezVousService {

    private static final String SPECIALITE_URGENCE = "Urgences";

    private final RendezVousRepository rdvRepo;
    private final CreneauRepository creneauRepo;
    private final PatientService patients;

    public List<RendezVous> list(String patientId) {
        return patientId == null || patientId.isBlank()
                ? rdvRepo.findAll()
                : rdvRepo.findByPatientIdOrderByCreneauDateHeureDesc(patientId);
    }

    public RendezVous get(Long id) {
        return rdvRepo.findById(id).orElseThrow(() -> new NotFoundException("Rendez-vous introuvable : " + id));
    }

    @Transactional
    public RendezVous book(RendezVousRequest r) {
        patients.get(r.patientId());
        Creneau c = takeSlot(r.creneauId());
        return rdvRepo.save(RendezVous.builder().patientId(r.patientId()).creneau(c).motif(r.motif())
                .statut("PLANIFIE").urgent(false).creeLe(LocalDateTime.now()).build());
    }

    /** Modification : deplacement vers un autre creneau (l'ancien est libere) et/ou changement de motif. */
    @Transactional
    public RendezVous update(Long id, RendezVousUpdateRequest r) {
        RendezVous rdv = get(id);
        if (!"PLANIFIE".equals(rdv.getStatut()))
            throw new ConflictException("Seul un rendez-vous PLANIFIE peut etre modifie (statut actuel : " + rdv.getStatut() + ")");
        if (r.creneauId() != null && !r.creneauId().equals(rdv.getCreneau().getId())) {
            Creneau nouveau = takeSlot(r.creneauId());
            Creneau ancien = rdv.getCreneau();
            ancien.setDisponible(true);
            creneauRepo.save(ancien);
            rdv.setCreneau(nouveau);
        }
        if (r.motif() != null) rdv.setMotif(r.motif());
        return rdvRepo.save(rdv);
    }

    /** Annulation : le creneau redevient disponible. */
    @Transactional
    public RendezVous cancel(Long id) {
        RendezVous rdv = get(id);
        if ("ANNULE".equals(rdv.getStatut())) return rdv;
        Creneau c = rdv.getCreneau();
        c.setDisponible(true);
        creneauRepo.save(c);
        rdv.setStatut("ANNULE");
        return rdvRepo.save(rdv);
    }

    /**
     * Rendez-vous d'urgence (utilise par l'orchestrateur) : premier creneau "Urgences" libre,
     * sinon creation immediate d'un creneau pour le medecin de garde.
     */
    @Transactional
    public RendezVous urgence(UrgenceRequest r) {
        patients.get(r.patientId());
        Creneau c = creneauRepo.findFirstByDisponibleAndSpecialiteIgnoreCaseOrderByDateHeure(true, SPECIALITE_URGENCE)
                .orElseGet(() -> Creneau.builder().medecin("Dr. de garde").specialite(SPECIALITE_URGENCE)
                        .dateHeure(LocalDateTime.now().plusMinutes(10)).dureeMinutes(30).build());
        c.setDisponible(false);
        c = creneauRepo.save(c);
        String motif = (r.motif() == null || r.motif().isBlank()) ? "Alerte medicale a domicile" : r.motif();
        return rdvRepo.save(RendezVous.builder().patientId(r.patientId()).creneau(c)
                .motif("[URGENCE " + (r.gravite() == null ? "HIGH" : r.gravite()) + "] " + motif)
                .statut("URGENCE").urgent(true).creeLe(LocalDateTime.now()).build());
    }

    private Creneau takeSlot(Long creneauId) {
        Creneau c = creneauRepo.findById(creneauId)
                .orElseThrow(() -> new NotFoundException("Creneau introuvable : " + creneauId));
        if (!c.isDisponible()) throw new ConflictException("Ce creneau n'est plus disponible : " + creneauId);
        c.setDisponible(false);
        return creneauRepo.save(c);
    }
}
