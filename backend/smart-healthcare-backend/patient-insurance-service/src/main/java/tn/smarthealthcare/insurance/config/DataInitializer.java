package tn.smarthealthcare.insurance.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import tn.smarthealthcare.insurance.entities.ActeMedical;
import tn.smarthealthcare.insurance.entities.DossierPatient;
import tn.smarthealthcare.insurance.repositories.ActeMedicalRepository;
import tn.smarthealthcare.insurance.repositories.DossierPatientRepository;
import tn.smarthealthcare.insurance.services.InsuranceService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Donnees de demonstration : nomenclature des actes + dossiers patients (identifiants PAT-xxx communs a tous les services). */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final ActeMedicalRepository actes;
    private final DossierPatientRepository patients;
    private final InsuranceService service;

    @Override
    public void run(String... args) {
        if (patients.count() > 0) {
            return;
        }
        actes.saveAll(List.of(
                acte("C",    "Consultation de medecine generale",           "35.000", 80),
                acte("CS",   "Consultation de medecin specialiste",         "45.000", 80),
                acte("V",    "Visite a domicile",                           "50.000", 80),
                acte("UR",   "Consultation d'urgence",                      "80.000", 80),
                acte("ECG",  "Electrocardiogramme (ECG)",                   "40.000", 80),
                acte("K15",  "Acte chirurgical courant (cotation K15)",     "120.000", 80),
                acte("B50",  "Analyses de biologie medicale (cotation B50)", "40.000", 50),
                acte("Z30",  "Imagerie - radiologie (cotation Z30)",        "60.000", 50)
        ));

        LocalDate futur = LocalDate.now().plusYears(1);
        patients.saveAll(List.of(
                patient("PAT-001", "Ben Salah", "Ahmed",   LocalDate.of(1968, 3, 14), "08123456", "CNAM-V010", "ACTIF",  futur, true),
                patient("PAT-002", "Trabelsi",  "Fatma",   LocalDate.of(1954, 7, 2),  "07234567", "CNAM-V020", "ACTIF",  futur, true),
                patient("PAT-003", "Karray",    "Mohamed", LocalDate.of(1981, 11, 23),"09345678", "CNAM-V010", "EXPIRE", LocalDate.now().minusMonths(2), false),
                patient("PAT-004", "Jebali",    "Salma",   LocalDate.of(1992, 5, 30), "10456789", "CNAM-V010", "ACTIF",  futur, false),
                patient("PAT-005", "Mansouri",  "Youssef", LocalDate.of(1959, 1, 9),  "06567890", "CNAM-V020", "ACTIF",  futur, false)
        ));

        // Historique certifie de demonstration
        service.emettreFeuille("PAT-001", "CS",  "Dr. Hichem Gharbi",   1);
        service.emettreFeuille("PAT-001", "ECG", "Dr. Hichem Gharbi",   1);
        service.emettreFeuille("PAT-002", "B50", "Dr. Leila Chaabane",  2);
        service.emettreFeuille("PAT-004", "C",   "Dr. Sami Ouertani",   1);
        service.emettreFeuille("PAT-005", "Z30", "Dr. Nadia Belhadj",   1);
    }

    private ActeMedical acte(String code, String libelle, String tarif, int taux) {
        return ActeMedical.builder().code(code).libelle(libelle)
                .tarifConventionne(new BigDecimal(tarif)).tauxRemboursement(taux).build();
    }

    private DossierPatient patient(String id, String nom, String prenom, LocalDate naissance, String matricule,
                                   String vignette, String statut, LocalDate fin, boolean ald) {
        return DossierPatient.builder().patientId(id).nom(nom).prenom(prenom).dateNaissance(naissance)
                .matriculeCnam(matricule).codeVignette(vignette).statutDroits(statut).dateFinDroits(fin).ald(ald).build();
    }
}
