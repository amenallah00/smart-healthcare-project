package tn.smarthealthcare.portal.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.portal.entities.ConsultationMessage;

import java.util.List;

public interface ConsultationMessageRepository extends JpaRepository<ConsultationMessage, Long> {
    List<ConsultationMessage> findByRendezVousIdOrderBySentAtAsc(Long rendezVousId);
}
