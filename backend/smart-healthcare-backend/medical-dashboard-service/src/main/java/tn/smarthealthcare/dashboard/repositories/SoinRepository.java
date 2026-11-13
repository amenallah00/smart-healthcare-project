package tn.smarthealthcare.dashboard.repositories;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import tn.smarthealthcare.dashboard.entities.Soin;

import java.util.List;

public interface SoinRepository extends JpaRepository<Soin, Long> {
    List<Soin> findByPatientIdOrderByDateDesc(String patientId, Pageable pageable);
    List<Soin> findByPatientIdAndTypeIgnoreCaseOrderByDateDesc(String patientId, String type, Pageable pageable);

    /** Agregation cote base de donnees : (type, nombre). */
    @Query("select s.type, count(s) from Soin s where s.patientId = :patientId group by s.type order by count(s) desc")
    List<Object[]> countByType(String patientId);
}
