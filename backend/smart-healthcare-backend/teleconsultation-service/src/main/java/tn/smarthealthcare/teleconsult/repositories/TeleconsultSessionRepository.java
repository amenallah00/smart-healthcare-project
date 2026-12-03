package tn.smarthealthcare.teleconsult.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.teleconsult.entities.TeleconsultSession;

import java.util.List;
import java.util.Optional;

public interface TeleconsultSessionRepository extends JpaRepository<TeleconsultSession, Long> {
    List<TeleconsultSession> findTop50ByOrderByStartedAtDesc();
    Optional<TeleconsultSession> findFirstByRendezVousIdAndStatusOrderByStartedAtDesc(Long rendezVousId, String status);
}
