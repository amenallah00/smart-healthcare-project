package tn.smarthealthcare.portal.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.portal.dto.Requests.OrdonnanceRequest;
import tn.smarthealthcare.portal.entities.Ordonnance;
import tn.smarthealthcare.portal.services.OrdonnanceService;

import java.util.List;

@RestController
@RequestMapping("/api/ordonnances")
@RequiredArgsConstructor
@Tag(name = "Ordonnances", description = "Historique des prescriptions")
public class OrdonnanceController {

    private final OrdonnanceService service;

    @GetMapping
    @Operation(summary = "Historique des ordonnances (filtre optionnel : patientId)")
    public List<Ordonnance> list(@RequestParam(required = false) String patientId) { return service.list(patientId); }

    @GetMapping("/{id}")
    public Ordonnance one(@PathVariable Long id) { return service.get(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Emettre une ordonnance (medecin)")
    public Ordonnance create(@Valid @RequestBody OrdonnanceRequest r) { return service.create(r); }
}
