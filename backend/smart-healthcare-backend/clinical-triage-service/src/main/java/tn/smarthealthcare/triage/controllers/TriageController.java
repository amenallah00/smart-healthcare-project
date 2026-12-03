package tn.smarthealthcare.triage.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.triage.entities.TriageAssessment;
import tn.smarthealthcare.triage.repositories.TriageAssessmentRepository;
import tn.smarthealthcare.triage.services.News2ScoringService;
import tn.smarthealthcare.triage.services.News2ScoringService.TriageRequest;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/triage")
@RequiredArgsConstructor
@Tag(name = "Triage Clinique NEWS2", description = "Microservice d'aide à la décision clinique et d'orientation hospitalière")
public class TriageController {

    private final News2ScoringService scoring;
    private final TriageAssessmentRepository repo;

    @PostMapping("/evaluate")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(summary = "Calculer le score NEWS2 et recommander le service hospitalier")
    public TriageAssessment evaluate(@RequestBody TriageRequest req) {
        return scoring.evaluateAndSave(req);
    }

    @GetMapping("/patient/{patientId}")
    @Operation(summary = "Historique des évaluations NEWS2 d'un patient")
    public List<TriageAssessment> byPatient(@PathVariable String patientId) {
        return repo.findTop20ByPatientIdOrderByAssessedAtDesc(patientId);
    }

    @GetMapping("/recent")
    @Operation(summary = "Dernières évaluations de triage de l'établissement")
    public List<TriageAssessment> recent() {
        return repo.findTop50ByOrderByAssessedAtDesc();
    }

    @GetMapping("/stats")
    @Operation(summary = "Répartition statistique par niveau de triage")
    public Map<String, Object> stats() {
        List<TriageAssessment> all = repo.findTop50ByOrderByAssessedAtDesc();
        Map<String, Long> byLevel = new LinkedHashMap<>();
        for (String lvl : List.of("ROUGE_CRITIQUE", "ORANGE_URGENT", "JAUNE_SURVEILLANCE", "VERT_STANDARD")) {
            byLevel.put(lvl, all.stream().filter(a -> lvl.equals(a.getTriageLevel())).count());
        }
        return Map.of("total", all.size(), "byLevel", byLevel);
    }
}
