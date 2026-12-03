package tn.smarthealthcare.notifications.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.notifications.entities.NotificationRecord;

import java.util.List;
import java.util.Optional;

public interface NotificationRepository extends JpaRepository<NotificationRecord, Long> {
    List<NotificationRecord> findTop100ByOrderByTimestampDesc();
    List<NotificationRecord> findTop100ByPatientIdOrderByTimestampDesc(String patientId);
    Optional<NotificationRecord> findByExternalId(String externalId);
    boolean existsByExternalId(String externalId);
}
