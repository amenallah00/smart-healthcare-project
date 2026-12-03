package tn.smarthealthcare.triage.services;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.smarthealthcare.triage.entities.TriageAssessment;
import tn.smarthealthcare.triage.repositories.TriageAssessmentRepository;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/** Calcul clinique du score NEWS2 (National Early Warning Score 2) et orientation hospitaliere. */
@Service
@RequiredArgsConstructor
public class News2ScoringService {

    private final TriageAssessmentRepository repo;

    public record TriageRequest(
            String patientId,
            Integer heartRate,
            Integer spo2,
            Double temperature,
            Integer systolic,
            Boolean fallDetected,
            String alertType
    ) {}

    public TriageAssessment evaluateAndSave(TriageRequest req) {
        int score = 0;
        List<String> triggers = new ArrayList<>();

        if (req.heartRate() != null && req.heartRate() > 0) {
            int hr = req.heartRate();
            if (hr <= 40 || hr >= 131) {
                score += 3;
                triggers.add("FC critique (" + hr + " bpm)");
            } else if (hr >= 111) {
                score += 2;
                triggers.add("Tachycardie (" + hr + " bpm)");
            } else if (hr <= 50 || hr >= 91) {
                score += 1;
            }
        }

        if (req.spo2() != null && req.spo2() > 0) {
            int sp = req.spo2();
            if (sp <= 91) {
                score += 3;
                triggers.add("Désaturation sévère (SpO2 " + sp + "%)");
            } else if (sp <= 93) {
                score += 2;
                triggers.add("Hypoxémie modérée (SpO2 " + sp + "%)");
            } else if (sp <= 95) {
                score += 1;
            }
        }

        if (req.temperature() != null && req.temperature() > 0) {
            double t = req.temperature();
            if (t <= 35.0) {
                score += 3;
                triggers.add("Hypothermie (" + t + " °C)");
            } else if (t >= 39.1) {
                score += 2;
                triggers.add("Hyperthermie (" + t + " °C)");
            } else if (t <= 36.0 || t >= 38.1) {
                score += 1;
            }
        }

        if (req.systolic() != null && req.systolic() > 0) {
            int sys = req.systolic();
            if (sys <= 90 || sys >= 220) {
                score += 3;
                triggers.add("Tension critique (" + sys + " mmHg)");
            } else if (sys <= 100 || sys >= 180) {
                score += 2;
                triggers.add("Tension anormale (" + sys + " mmHg)");
            } else if (sys <= 110) {
                score += 1;
            }
        }

        if (Boolean.TRUE.equals(req.fallDetected())) {
            score += 3;
            triggers.add("Chute détectée");
        }
        if ("SOS_PATIENT".equalsIgnoreCase(req.alertType()) || "CRISE_CARDIAQUE".equalsIgnoreCase(req.alertType())
                || "DETRESSE_RESPIRATOIRE".equalsIgnoreCase(req.alertType())) {
            score = Math.max(score, 7);
        }

        String level;
        String service;
        String action;
        if (score >= 7) {
            level = "ROUGE_CRITIQUE";
            service = "Réanimation / SAUV (Urgences Vitales)";
            action = "Intervention immédiate (< 5 min) : monitoring continu, voie veineuse, mobilisation équipe réanimation.";
        } else if (score >= 5) {
            level = "ORANGE_URGENT";
            service = "Cardiologie / Pneumologie (Soins Intensifs)";
            action = "Évaluation médicale urgente (< 15 min), bilan complet et surveillance rapprochée toutes les 30 min.";
        } else if (score >= 3) {
            level = "JAUNE_SURVEILLANCE";
            service = "Médecine Interne / Unité de Surveillance";
            action = "Contrôle infirmier renforcé toutes les heures et réévaluation des traitements.";
        } else {
            level = "VERT_STANDARD";
            service = "Suivi Ambulatoire / Médecine Générale";
            action = "Paramètres rassurants. Maintien du suivi à domicile programmé.";
        }

        String guidance = triggers.isEmpty()
                ? action
                : "Facteurs : " + String.join(", ", triggers) + ". " + action;

        return repo.save(TriageAssessment.builder()
                .patientId(req.patientId() != null ? req.patientId() : "PAT-001")
                .heartRate(req.heartRate())
                .spo2(req.spo2())
                .temperature(req.temperature())
                .systolic(req.systolic())
                .fallDetected(Boolean.TRUE.equals(req.fallDetected()))
                .alertType(req.alertType())
                .news2Score(score)
                .triageLevel(level)
                .recommendedService(service)
                .clinicalGuidance(guidance)
                .assessedAt(LocalDateTime.now())
                .build());
    }
}
