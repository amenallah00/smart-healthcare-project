package tn.smarthealthcare.portal.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.portal.entities.Creneau;

import java.util.List;
import java.util.Optional;

public interface CreneauRepository extends JpaRepository<Creneau, Long> {
    List<Creneau> findByDisponibleOrderByDateHeure(boolean disponible);
    List<Creneau> findByDisponibleAndSpecialiteIgnoreCaseOrderByDateHeure(boolean disponible, String specialite);
    List<Creneau> findBySpecialiteIgnoreCaseOrderByDateHeure(String specialite);
    Optional<Creneau> findFirstByDisponibleAndSpecialiteIgnoreCaseOrderByDateHeure(boolean disponible, String specialite);
}
