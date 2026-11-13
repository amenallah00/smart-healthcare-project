package tn.smarthealthcare.portal.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.portal.dto.Requests.AmbulanceRequest;
import tn.smarthealthcare.portal.entities.AmbulanceDispatch;
import tn.smarthealthcare.portal.services.AmbulanceService;

import java.util.List;

@RestController
@RequestMapping("/api/ambulances")
@RequiredArgsConstructor
@Tag(name = "Ambulances", description = "Envoi d'une ambulance en cas d'urgence critique")
public class AmbulanceController {

    private final AmbulanceService service;

    @PostMapping("/dispatch")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Declencher l'envoi d'une ambulance vers le domicile du patient")
    public AmbulanceDispatch dispatch(@Valid @RequestBody AmbulanceRequest r) { return service.dispatch(r); }

    @GetMapping
    @Operation(summary = "Lister les interventions d'ambulance (filtre optionnel : patientId)")
    public List<AmbulanceDispatch> list(@RequestParam(required = false) String patientId) { return service.list(patientId); }
}
