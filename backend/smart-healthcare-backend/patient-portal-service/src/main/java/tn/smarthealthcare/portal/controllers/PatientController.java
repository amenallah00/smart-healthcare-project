package tn.smarthealthcare.portal.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.portal.dto.Requests.PatientRequest;
import tn.smarthealthcare.portal.dto.Requests.PatientUpdateRequest;
import tn.smarthealthcare.portal.entities.Patient;
import tn.smarthealthcare.portal.services.PatientService;

import java.util.List;

@RestController
@RequestMapping("/api/patients")
@RequiredArgsConstructor
@Tag(name = "Patients", description = "Profil patient et coordonnees")
public class PatientController {

    private final PatientService service;

    @GetMapping
    @Operation(summary = "Lister les patients")
    public List<Patient> all() { return service.findAll(); }

    @GetMapping("/{id}")
    @Operation(summary = "Consulter un profil patient")
    public Patient one(@PathVariable String id) { return service.get(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Creer un patient")
    public Patient create(@Valid @RequestBody PatientRequest r) { return service.create(r); }

    @PutMapping("/{id}")
    @Operation(summary = "Mettre a jour le profil et les coordonnees")
    public Patient update(@PathVariable String id, @Valid @RequestBody PatientUpdateRequest r) { return service.update(id, r); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer un patient")
    public void delete(@PathVariable String id) { service.delete(id); }
}
