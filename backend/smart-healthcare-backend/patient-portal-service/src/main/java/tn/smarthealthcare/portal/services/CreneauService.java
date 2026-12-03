package tn.smarthealthcare.portal.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.smarthealthcare.portal.dto.Requests.CreneauRequest;
import tn.smarthealthcare.portal.entities.Creneau;
import tn.smarthealthcare.portal.exceptions.NotFoundException;
import tn.smarthealthcare.portal.repositories.CreneauRepository;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class CreneauService {

    private final CreneauRepository repo;

    public List<Creneau> search(Boolean disponible, String specialite) {
        boolean hasSpec = specialite != null && !specialite.isBlank();
        if (disponible == null) {
            return hasSpec ? repo.findBySpecialiteIgnoreCaseOrderByDateHeure(specialite)
                           : repo.findAll().stream().sorted((a, b) -> a.getDateHeure().compareTo(b.getDateHeure())).toList();
        }
        List<Creneau> found = hasSpec ? repo.findByDisponibleAndSpecialiteIgnoreCaseOrderByDateHeure(disponible, specialite)
                                      : repo.findByDisponibleOrderByDateHeure(disponible);
        if (Boolean.TRUE.equals(disponible)) {
            LocalDateTime cutoff = LocalDateTime.now().minusMinutes(30);
            return found.stream().filter(c -> c.getDateHeure() != null && !c.getDateHeure().isBefore(cutoff)).toList();
        }
        return found;
    }

    public Creneau get(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Creneau introuvable : " + id));
    }

    public Creneau create(CreneauRequest r) {
        return repo.save(Creneau.builder().medecin(r.medecin()).specialite(r.specialite())
                .dateHeure(r.dateHeure()).dureeMinutes(r.dureeMinutes()).disponible(true).build());
    }

    public Creneau toggleDisponible(Long id) {
        Creneau c = get(id);
        c.setDisponible(!c.isDisponible());
        return repo.save(c);
    }

    public void delete(Long id) {
        repo.deleteById(id);
    }
}
