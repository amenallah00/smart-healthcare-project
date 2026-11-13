package tn.smarthealthcare.insurance.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.smarthealthcare.insurance.entities.ActeMedical;

public interface ActeMedicalRepository extends JpaRepository<ActeMedical, String> {
}
