package tn.smarthealthcare.dashboard.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import tn.smarthealthcare.dashboard.entities.*;
import tn.smarthealthcare.dashboard.repositories.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/** Donnees de demonstration coherentes avec les autres services (PAT-001 a PAT-005). */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final PatientRepository patients;
    private final ConstanteVitaleRepository constantes;
    private final AlerteRepository alertes;
    private final TraitementRepository traitements;
    private final SoinRepository soins;

    @Override
    public void run(String... args) {
        if (patients.count() > 0) {
            return;
        }
        patients.saveAll(List.of(
                p("PAT-001", "Ben Salah", "Ahmed",   LocalDate.of(1968, 3, 14),  "M", "Cardiologie",    "Insuffisance cardiaque",  NiveauRisque.ELEVE,    "12 Rue de Marseille, Tunis", "+216 98 111 001"),
                p("PAT-002", "Trabelsi",  "Fatma",   LocalDate.of(1954, 7, 2),   "F", "Pneumologie",    "BPCO",                    NiveauRisque.CRITIQUE, "45 Avenue Habib Bourguiba, Sousse", "+216 97 222 002"),
                p("PAT-003", "Karray",    "Mohamed", LocalDate.of(1981, 11, 23), "M", "Endocrinologie", "Diabete de type 2",       NiveauRisque.MODERE,   "8 Rue Ibn Khaldoun, Sfax", "+216 22 333 003"),
                p("PAT-004", "Jebali",    "Salma",   LocalDate.of(1992, 5, 30),  "F", "Gynecologie",    "Grossesse a risque",      NiveauRisque.MODERE,   "27 Cite Ennasr, Ariana", "+216 55 444 004"),
                p("PAT-005", "Mansouri",  "Youssef", LocalDate.of(1959, 1, 9),   "M", "Cardiologie",    "Hypertension arterielle", NiveauRisque.ELEVE,    "3 Rue de la Liberte, Nabeul", "+216 50 555 005")
        ));

        // 12 releves de constantes par patient (toutes les 10 min sur les 2 dernieres heures)
        record Base(String id, int fc, int spo2, double temp, int sys, int dia) {}
        List<Base> bases = List.of(
                new Base("PAT-001", 78, 96, 36.8, 135, 85),
                new Base("PAT-002", 92, 90, 37.1, 140, 88),
                new Base("PAT-003", 74, 98, 36.6, 128, 82),
                new Base("PAT-004", 84, 98, 36.9, 118, 76),
                new Base("PAT-005", 80, 97, 36.7, 150, 95));
        Random rnd = new Random(42);
        List<ConstanteVitale> cs = new ArrayList<>();
        for (Base b : bases) {
            for (int i = 11; i >= 0; i--) {
                cs.add(ConstanteVitale.builder().patientId(b.id()).mesureLe(LocalDateTime.now().minusMinutes(10L * i))
                        .frequenceCardiaque(b.fc() + rnd.nextInt(9) - 4).spo2(b.spo2() + rnd.nextInt(3) - 1)
                        .temperature(Math.round((b.temp() + (rnd.nextDouble() - 0.5) * 0.4) * 10) / 10.0)
                        .tensionSystolique(b.sys() + rnd.nextInt(9) - 4).tensionDiastolique(b.dia() + rnd.nextInt(5) - 2).build());
            }
        }
        constantes.saveAll(cs);

        alertes.saveAll(List.of(
                a("PAT-002", "HYPOXEMIE", "HIGH", "SpO2 basse (89 %)", 89.0, "%", LocalDateTime.now().minusHours(3), true),
                a("PAT-001", "TACHYCARDIE", "HIGH", "Frequence cardiaque elevee (128 bpm)", 128.0, "bpm", LocalDateTime.now().minusHours(5), true),
                a("PAT-005", "CRISE_HYPERTENSIVE", "HIGH", "Tension systolique elevee (186 mmHg)", 186.0, "mmHg", LocalDateTime.now().minusMinutes(45), false)
        ));

        LocalDate hier = LocalDate.now().minusDays(1);
        traitements.saveAll(List.of(
                t("PAT-001", "Bisoprolol 5 mg", "1 comprime le matin", LocalDate.now().minusMonths(8)),
                t("PAT-001", "Furosemide 40 mg", "1 comprime par jour", LocalDate.now().minusMonths(2)),
                t("PAT-002", "Tiotropium 18 µg", "1 inhalation par jour", LocalDate.now().minusYears(2)),
                t("PAT-002", "Salbutamol 100 µg", "2 bouffees si besoin", LocalDate.now().minusYears(2)),
                t("PAT-003", "Metformine 850 mg", "1 comprime matin et soir", LocalDate.now().minusYears(4)),
                t("PAT-004", "Acide folique 5 mg", "1 comprime par jour", LocalDate.now().minusMonths(3)),
                t("PAT-005", "Amlodipine 5 mg", "1 comprime par jour", LocalDate.now().minusYears(1)),
                Traitement.builder().patientId("PAT-003").medicament("Glibenclamide 5 mg").posologie("1 comprime le matin")
                        .debut(LocalDate.now().minusYears(5)).fin(LocalDate.now().minusYears(4)).build()
        ));

        soins.saveAll(List.of(
                s("PAT-001", 120, "CONSULTATION", "Consultation de suivi cardiologique", "Dr. Hichem Gharbi"),
                s("PAT-001", 60,  "ANALYSE",      "Bilan sanguin (NT-proBNP, creatinine)", "Laboratoire Central"),
                s("PAT-001", 45,  "IMAGERIE",     "Echocardiographie", "Dr. Hichem Gharbi"),
                s("PAT-001", 14,  "CONSULTATION", "Ajustement du traitement diuretique", "Dr. Hichem Gharbi"),
                s("PAT-001", 400, "HOSPITALISATION", "Decompensation cardiaque - 5 jours", "Service de Cardiologie"),
                s("PAT-002", 90,  "CONSULTATION", "Suivi BPCO", "Dr. Leila Chaabane"),
                s("PAT-002", 30,  "IMAGERIE",     "Radiographie thoracique", "Dr. Nadia Belhadj"),
                s("PAT-002", 10,  "URGENCE",      "Exacerbation de BPCO - oxygenotherapie", "Urgences"),
                s("PAT-003", 100, "ANALYSE",      "HbA1c = 7,8 %", "Laboratoire Central"),
                s("PAT-003", 20,  "CONSULTATION", "Education therapeutique diabete", "Dr. Nadia Belhadj"),
                s("PAT-004", 40,  "CONSULTATION", "Echographie obstetricale T2", "Dr. Rim Haddad"),
                s("PAT-004", 7,   "ANALYSE",      "Glycemie post-charge", "Laboratoire Central"),
                s("PAT-005", 70,  "CONSULTATION", "Suivi hypertension", "Dr. Hichem Gharbi"),
                s("PAT-005", 15,  "ANALYSE",      "Bilan lipidique", "Laboratoire Central")
        ));
    }

    private Patient p(String id, String nom, String prenom, LocalDate n, String sexe, String service, String patho, NiveauRisque r, String adr, String tel) {
        return Patient.builder().id(id).nom(nom).prenom(prenom).dateNaissance(n).sexe(sexe).service(service)
                .pathologie(patho).niveauRisque(r).adresse(adr).telephone(tel).build();
    }
    private Alerte a(String pid, String type, String g, String msg, double v, String u, LocalDateTime d, boolean traitee) {
        return Alerte.builder().patientId(pid).type(type).gravite(g).message(msg).valeur(v).unite(u).creeLe(d).traitee(traitee).build();
    }
    private Traitement t(String pid, String med, String poso, LocalDate debut) {
        return Traitement.builder().patientId(pid).medicament(med).posologie(poso).debut(debut).build();
    }
    private Soin s(String pid, int joursAvant, String type, String desc, String prat) {
        return Soin.builder().patientId(pid).date(LocalDateTime.now().minusDays(joursAvant)).type(type).description(desc).praticien(prat).build();
    }
}
