package tn.smarthealthcare.portal.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.portal.dto.Requests.*;
import tn.smarthealthcare.portal.entities.RendezVous;
import tn.smarthealthcare.portal.services.AppointmentReminderScheduler;
import tn.smarthealthcare.portal.services.RendezVousService;

import java.util.List;

@RestController
@RequestMapping("/api/rendez-vous")
@RequiredArgsConstructor
@Tag(name = "Rendez-vous", description = "CRUD des rendez-vous medicaux")
public class RendezVousController {

    private final RendezVousService service;
    private final AppointmentReminderScheduler reminderScheduler;

    @GetMapping
    @Operation(summary = "Lister les rendez-vous (filtre optionnel : patientId)")
    public List<RendezVous> list(@RequestParam(required = false) String patientId) { return service.list(patientId); }

    @GetMapping("/{id}")
    public RendezVous one(@PathVariable Long id) { return service.get(id); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Prendre un rendez-vous sur un creneau disponible")
    public RendezVous book(@Valid @RequestBody RendezVousRequest r) { return service.book(r); }

    @PutMapping("/{id}")
    @Operation(summary = "Modifier un rendez-vous (changer de creneau / de motif)")
    public RendezVous update(@PathVariable Long id, @RequestBody RendezVousUpdateRequest r) { return service.update(id, r); }

    @DeleteMapping("/{id}")
    @Operation(summary = "Annuler un rendez-vous (le creneau est libere)")
    public RendezVous cancel(@PathVariable Long id) { return service.cancel(id); }

    @PostMapping("/urgence")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Reserver automatiquement un creneau de consultation d'urgence",
               description = "Appele par l'orchestrateur lors d'une alerte medicale.")
    public RendezVous urgence(@Valid @RequestBody UrgenceRequest r) { return service.urgence(r); }

    @GetMapping("/reminders")
    @Operation(summary = "Lister les rappels automatiques 24h envoyes")
    public List<AppointmentReminderScheduler.ReminderRecord> reminders(@RequestParam(required = false) String patientId) {
        return reminderScheduler.getReminders(patientId);
    }
}
