package tn.smarthealthcare.dashboard.services;

import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import tn.smarthealthcare.dashboard.dto.Dtos.*;
import tn.smarthealthcare.dashboard.entities.*;
import tn.smarthealthcare.dashboard.repositories.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final PatientRepository patients;
    private final ConstanteVitaleRepository constantes;
    private final AlerteRepository alertes;
    private final TraitementRepository traitements;
    private final SoinRepository soins;
    private final FicheInterventionRepository fiches;

    private static Pageable page(Integer limit, int defaut) {
        int l = (limit == null || limit < 1) ? defaut : Math.min(limit, 500);
        return PageRequest.of(0, l);
    }

    // ---------- patients ----------
    public Optional<Patient> patient(String id) { return patients.findById(id); }

    /** Filtrage dynamique : chaque critere non nul ajoute une clause AND. */
    public List<Patient> filtrer(String service, String pathologie, NiveauRisque risque) {
        Specification<Patient> spec = (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if (service != null && !service.isBlank())
                p.add(cb.equal(cb.lower(root.get("service")), service.toLowerCase()));
            if (pathologie != null && !pathologie.isBlank())
                p.add(cb.like(cb.lower(root.get("pathologie")), "%" + pathologie.toLowerCase() + "%"));
            if (risque != null)
                p.add(cb.equal(root.get("niveauRisque"), risque));
            return cb.and(p.toArray(new Predicate[0]));
        };
        return patients.findAll(spec).stream()
                .sorted(Comparator.comparing(Patient::getNiveauRisque).reversed().thenComparing(Patient::getNom))
                .toList();
    }

    public List<String> services() {
        return patients.findAll().stream().map(Patient::getService).distinct().sorted().toList();
    }

    // ---------- sous-objets du patient ----------
    public List<ConstanteVitale> constantes(String patientId, Integer limit) {
        return constantes.findByPatientIdOrderByMesureLeDesc(patientId, page(limit, 5));
    }

    public List<Alerte> alertes(String patientId, Integer limit, Boolean nonTraitees) {
        return Boolean.TRUE.equals(nonTraitees)
                ? alertes.findByPatientIdAndTraiteeOrderByCreeLeDesc(patientId, false, page(limit, 5))
                : alertes.findByPatientIdOrderByCreeLeDesc(patientId, page(limit, 5));
    }

    public List<Traitement> traitements(String patientId, Boolean enCours) {
        return Boolean.FALSE.equals(enCours)
                ? traitements.findByPatientIdOrderByDebutDesc(patientId)
                : traitements.findByPatientIdAndFinIsNullOrderByDebutDesc(patientId);
    }

    public List<Soin> soins(String patientId, Integer limit, String type) {
        return (type == null || type.isBlank())
                ? soins.findByPatientIdOrderByDateDesc(patientId, page(limit, 10))
                : soins.findByPatientIdAndTypeIgnoreCaseOrderByDateDesc(patientId, type, page(limit, 10));
    }

    public ResumeSoins resumeSoins(String patientId) {
        List<Compte> parType = soins.countByType(patientId).stream()
                .map(r -> new Compte((String) r[0], ((Number) r[1]).intValue())).toList();
        int total = parType.stream().mapToInt(Compte::nombre).sum();
        String derniere = soins.findByPatientIdOrderByDateDesc(patientId, PageRequest.of(0, 1)).stream()
                .findFirst().map(s -> String.valueOf(s.getDate())).orElse(null);
        return new ResumeSoins(total, derniere, parType);
    }

    // ---------- alertes / fiches ----------
    public List<Alerte> alertesRecentes(Integer limit, Boolean nonTraiteesSeulement) {
        return Boolean.TRUE.equals(nonTraiteesSeulement)
                ? alertes.findByTraiteeOrderByCreeLeDesc(false, page(limit, 10))
                : alertes.findAllByOrderByCreeLeDesc(page(limit, 10));
    }

    public Optional<FicheIntervention> fiche(Long id) { return fiches.findById(id); }

    public List<FicheIntervention> fiches(Integer limit) { return fiches.findAllByOrderByCreeLeDesc(page(limit, 10)); }

    public Statistiques statistiques() {
        List<Patient> all = patients.findAll();
        List<Compte> risque = all.stream().collect(Collectors.groupingBy(p -> p.getNiveauRisque().name(), TreeMap::new, Collectors.counting()))
                .entrySet().stream().map(e -> new Compte(e.getKey(), e.getValue().intValue())).toList();
        List<Compte> service = all.stream().collect(Collectors.groupingBy(Patient::getService, TreeMap::new, Collectors.counting()))
                .entrySet().stream().map(e -> new Compte(e.getKey(), e.getValue().intValue())).toList();
        return new Statistiques(all.size(), (int) alertes.countByTraitee(false), risque, service);
    }

    // ---------- mutations ----------
    public ConstanteVitale enregistrer(ConstanteInput in) {
        requirePatient(in.patientId());
        return constantes.save(ConstanteVitale.builder().patientId(in.patientId()).mesureLe(LocalDateTime.now())
                .frequenceCardiaque(in.frequenceCardiaque()).spo2(in.spo2()).temperature(in.temperature())
                .tensionSystolique(in.tensionSystolique()).tensionDiastolique(in.tensionDiastolique()).build());
    }

    public Alerte enregistrer(AlerteInput in) {
        requirePatient(in.patientId());
        return alertes.save(Alerte.builder().patientId(in.patientId()).type(in.type()).gravite(in.gravite())
                .message(in.message()).valeur(in.valeur()).unite(in.unite()).creeLe(LocalDateTime.now()).traitee(false).build());
    }

    public Alerte traiter(Long id) {
        Alerte a = alertes.findById(id).orElseThrow(() -> new IllegalArgumentException("Alerte introuvable : " + id));
        a.setTraitee(true);
        return alertes.save(a);
    }

    public FicheIntervention creer(FicheInterventionInput in) {
        requirePatient(in.patientId());
        return fiches.save(FicheIntervention.builder().patientId(in.patientId()).alerteType(in.alerteType())
                .gravite(in.gravite()).valeurMesuree(in.valeurMesuree()).unite(in.unite()).statut("EN_COURS")
                .priseEnChargeCnam(in.priseEnChargeCnam()).tauxRemboursement(in.tauxRemboursement())
                .feuilleSoinsNumero(in.feuilleSoinsNumero()).rendezVousId(in.rendezVousId())
                .medecinAssigne(in.medecinAssigne()).creneauDateHeure(in.creneauDateHeure())
                .ambulanceDispatchee(Boolean.TRUE.equals(in.ambulanceDispatchee()))
                .ambulanceImmatriculation(in.ambulanceImmatriculation()).ambulanceEta(in.ambulanceEta())
                .recommandations(in.recommandations()).creeLe(LocalDateTime.now()).build());
    }

    private void requirePatient(String id) {
        if (!patients.existsById(id)) throw new IllegalArgumentException("Patient introuvable : " + id);
    }
}
