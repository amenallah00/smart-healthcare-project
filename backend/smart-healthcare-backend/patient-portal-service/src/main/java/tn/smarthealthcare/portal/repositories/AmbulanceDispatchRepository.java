package tn.smarthealthcare.portal.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.portal.entities.AmbulanceDispatch;

import java.util.List;

public interface AmbulanceDispatchRepository extends JpaRepository<AmbulanceDispatch, Long> {
    List<AmbulanceDispatch> findByPatientIdOrderByCreeLeDesc(String patientId);
}
