package tn.smarthealthcare.portal.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.smarthealthcare.portal.dto.Requests.CreneauRequest;
import tn.smarthealthcare.portal.entities.Creneau;
import tn.smarthealthcare.portal.exceptions.NotFoundException;
import tn.smarthealthcare.portal.repositories.CreneauRepository;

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
        return hasSpec ? repo.findByDisponibleAndSpecialiteIgnoreCaseOrderByDateHeure(disponible, specialite)
                       : repo.findByDisponibleOrderByDateHeure(disponible);
    }

    public Creneau get(Long id) {
        return repo.findById(id).orElseThrow(() -> new NotFoundException("Creneau introuvable : " + id));
    }

    public Creneau create(CreneauRequest r) {
        return repo.save(Creneau.builder().medecin(r.medecin()).specialite(r.specialite())
                .dateHeure(r.dateHeure()).dureeMinutes(r.dureeMinutes()).disponible(true).build());
    }
}
