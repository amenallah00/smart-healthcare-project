package tn.smarthealthcare.teleconsult.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.teleconsult.entities.TeleconsultMessage;

import java.util.List;

public interface TeleconsultMessageRepository extends JpaRepository<TeleconsultMessage, Long> {
    List<TeleconsultMessage> findByRendezVousIdOrderBySentAtAsc(Long rendezVousId);
}
