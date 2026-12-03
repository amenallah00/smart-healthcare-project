package tn.smarthealthcare.portal.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.portal.entities.PersonalVital;
import tn.smarthealthcare.portal.repositories.PersonalVitalRepository;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/patients/{patientId}/vitals")
@RequiredArgsConstructor
@Tag(name = "Carnet de constantes", description = "Suivi personnel des constantes vitales du patient")
public class PersonalVitalController {

    private final PersonalVitalRepository repo;

    public record VitalRequest(Integer systolic, Integer diastolic, Double glucose, Double weight, Integer heartRate, String notes) {}

    @GetMapping
    @Operation(summary = "Lister les constantes personnelles d'un patient")
    public List<PersonalVital> list(@PathVariable String patientId) {
        return repo.findByPatientIdOrderByRecordedAtDesc(patientId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Enregistrer une nouvelle mesure dans le carnet personnel")
    public PersonalVital create(@PathVariable String patientId, @RequestBody VitalRequest req) {
        PersonalVital vital = PersonalVital.builder()
                .patientId(patientId)
                .systolic(req.systolic())
                .diastolic(req.diastolic())
                .glucose(req.glucose())
                .weight(req.weight())
                .heartRate(req.heartRate())
                .notes(req.notes())
                .recordedAt(LocalDateTime.now())
                .build();
        return repo.save(vital);
    }

    @DeleteMapping("/{vitalId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer une mesure du carnet")
    public void delete(@PathVariable String patientId, @PathVariable Long vitalId) {
        repo.deleteById(vitalId);
    }
}
