package tn.smarthealthcare.portal.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import tn.smarthealthcare.portal.dto.Requests.OrdonnanceRequest;
import tn.smarthealthcare.portal.dto.Requests.RendezVousRequest;
import tn.smarthealthcare.portal.entities.Creneau;
import tn.smarthealthcare.portal.entities.LigneOrdonnance;
import tn.smarthealthcare.portal.entities.Patient;
import tn.smarthealthcare.portal.repositories.CreneauRepository;
import tn.smarthealthcare.portal.repositories.PatientRepository;
import tn.smarthealthcare.portal.services.OrdonnanceService;
import tn.smarthealthcare.portal.services.RendezVousService;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/** Donnees de demonstration (memes identifiants patients que les autres services). */
@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final PatientRepository patients;
    private final CreneauRepository creneaux;
    private final RendezVousService rendezVous;
    private final OrdonnanceService ordonnances;

    @Override
    public void run(String... args) {
        patients.saveAll(List.of(
                p("PAT-001", "Ben Salah", "Ahmed",   LocalDate.of(1968, 3, 14),  "+216 98 111 001", "ahmed.bensalah@mail.tn",  "12 Rue de Marseille, Tunis",     "A+"),
                p("PAT-002", "Trabelsi",  "Fatma",   LocalDate.of(1954, 7, 2),   "+216 97 222 002", "fatma.trabelsi@mail.tn",  "45 Avenue Habib Bourguiba, Sousse", "O-"),
                p("PAT-003", "Karray",    "Mohamed", LocalDate.of(1981, 11, 23), "+216 22 333 003", "m.karray@mail.tn",        "8 Rue Ibn Khaldoun, Sfax",       "B+"),
                p("PAT-004", "Jebali",    "Salma",   LocalDate.of(1992, 5, 30),  "+216 55 444 004", "salma.jebali@mail.tn",    "27 Cite Ennasr, Ariana",         "AB+"),
                p("PAT-005", "Mansouri",  "Youssef", LocalDate.of(1959, 1, 9),   "+216 50 555 005", "y.mansouri@mail.tn",      "3 Rue de la Liberte, Nabeul",    "A-")
        ));

        // Creneaux des 5 prochains jours
        record Med(String nom, String spec) {}
        List<Med> medecins = List.of(
                new Med("Dr. Hichem Gharbi", "Cardiologie"),
                new Med("Dr. Leila Chaabane", "Pneumologie"),
                new Med("Dr. Sami Ouertani", "Medecine generale"),
                new Med("Dr. Nadia Belhadj", "Endocrinologie"),
                new Med("Dr. Rim Haddad", "Gynecologie"));
        List<Creneau> slots = new ArrayList<>();
        for (int d = 1; d <= 5; d++) {
            for (Med m : medecins) {
                for (int h : new int[]{9, 10, 14}) {
                    slots.add(Creneau.builder().medecin(m.nom()).specialite(m.spec())
                            .dateHeure(LocalDateTime.of(LocalDate.now().plusDays(d), LocalTime.of(h, 0)))
                            .dureeMinutes(30).disponible(true).build());
                }
            }
        }
        // Creneaux d'urgence reserves pour les alertes
        for (int i = 0; i < 4; i++) {
            slots.add(Creneau.builder().medecin("Dr. de garde (Urgences)").specialite("Urgences")
                    .dateHeure(LocalDateTime.now().plusMinutes(15L + 20L * i)).dureeMinutes(30).disponible(true).build());
        }
        creneaux.saveAll(slots);

        // Un rendez-vous et des ordonnances de demonstration
        Long premier = creneaux.findBySpecialiteIgnoreCaseOrderByDateHeure("Cardiologie").get(0).getId();
        rendezVous.book(new RendezVousRequest("PAT-001", premier, "Suivi insuffisance cardiaque"));

        ordonnances.create(new OrdonnanceRequest("PAT-001", "Dr. Hichem Gharbi", "Regime hyposode",
                List.of(new LigneOrdonnance("Bisoprolol 5 mg", "1 comprime le matin", "3 mois"),
                        new LigneOrdonnance("Furosemide 40 mg", "1 comprime par jour", "1 mois"))));
        ordonnances.create(new OrdonnanceRequest("PAT-002", "Dr. Leila Chaabane", "Eviter le tabac",
                List.of(new LigneOrdonnance("Salbutamol 100 µg", "2 bouffees si besoin", "3 mois"),
                        new LigneOrdonnance("Tiotropium 18 µg", "1 inhalation par jour", "3 mois"))));
        ordonnances.create(new OrdonnanceRequest("PAT-003", "Dr. Nadia Belhadj", "Controle glycemique",
                List.of(new LigneOrdonnance("Metformine 850 mg", "1 comprime matin et soir", "3 mois"))));
        ordonnances.create(new OrdonnanceRequest("PAT-005", "Dr. Hichem Gharbi", null,
                List.of(new LigneOrdonnance("Amlodipine 5 mg", "1 comprime par jour", "3 mois"))));
    }

    private Patient p(String id, String nom, String prenom, LocalDate naissance, String tel, String email, String adresse, String gs) {
        return Patient.builder().id(id).nom(nom).prenom(prenom).dateNaissance(naissance).telephone(tel)
                .email(email).adresse(adresse).groupeSanguin(gs).build();
    }
}
