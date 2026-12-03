package tn.smarthealthcare.portal.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.portal.dto.Requests.CreneauRequest;
import tn.smarthealthcare.portal.entities.Creneau;
import tn.smarthealthcare.portal.services.CreneauService;

import java.util.List;

@RestController
@RequestMapping("/api/creneaux")
@RequiredArgsConstructor
@Tag(name = "Creneaux", description = "Disponibilites des medecins")
public class CreneauController {

    private final CreneauService service;

    @GetMapping
    @Operation(summary = "Consulter les creneaux (filtres : disponible, specialite)")
    public List<Creneau> search(@RequestParam(required = false) Boolean disponible,
                                @RequestParam(required = false) String specialite) {
        return service.search(disponible, specialite);
    }

    @GetMapping("/{id}")
    public Creneau one(@PathVariable Long id) { return service.get(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Publier un nouveau creneau (medecin / administrateur)")
    public Creneau create(@Valid @RequestBody CreneauRequest r) { return service.create(r); }

    @PatchMapping("/{id}/toggle")
    @Operation(summary = "Ouvrir ou bloquer un creneau (medecin)")
    public Creneau toggle(@PathVariable Long id) { return service.toggleDisponible(id); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Operation(summary = "Supprimer un creneau")
    public void delete(@PathVariable Long id) { service.delete(id); }
}
