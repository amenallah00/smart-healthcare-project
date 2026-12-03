package tn.smarthealthcare.portal.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.portal.entities.AuditLog;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {
    List<AuditLog> findTop100ByOrderByTimestampDesc();
}
