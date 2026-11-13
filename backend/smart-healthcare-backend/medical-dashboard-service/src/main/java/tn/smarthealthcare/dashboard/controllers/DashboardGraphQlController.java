package tn.smarthealthcare.dashboard.controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.graphql.data.method.annotation.Argument;
import org.springframework.graphql.data.method.annotation.MutationMapping;
import org.springframework.graphql.data.method.annotation.QueryMapping;
import org.springframework.graphql.data.method.annotation.SchemaMapping;
import org.springframework.stereotype.Controller;
import tn.smarthealthcare.dashboard.dto.Dtos.*;
import tn.smarthealthcare.dashboard.entities.*;
import tn.smarthealthcare.dashboard.services.DashboardService;

import java.util.List;

/**
 * Resolveurs GraphQL. Les champs de Patient (constantes, alertes, traitements, soins...) ne sont
 * charges que s'ils sont demandes par le client : c'est tout l'interet de GraphQL ici.
 */
@Controller
@RequiredArgsConstructor
public class DashboardGraphQlController {

    private final DashboardService service;

    // ---------------- Queries ----------------
    @QueryMapping
    public Patient patient(@Argument String id) { return service.patient(id).orElse(null); }

    @QueryMapping
    public List<Patient> patients(@Argument String service, @Argument String pathologie, @Argument NiveauRisque niveauRisque) {
        return this.service.filtrer(service, pathologie, niveauRisque);
    }

    @QueryMapping
    public List<String> services() { return service.services(); }

    @QueryMapping
    public List<Alerte> alertesRecentes(@Argument Integer limit, @Argument Boolean nonTraiteesSeulement) {
        return service.alertesRecentes(limit, nonTraiteesSeulement);
    }

    @QueryMapping
    public FicheIntervention ficheIntervention(@Argument Long id) { return service.fiche(id).orElse(null); }

    @QueryMapping
    public List<FicheIntervention> fichesInterventions(@Argument Integer limit) { return service.fiches(limit); }

    @QueryMapping
    public Statistiques statistiques() { return service.statistiques(); }

    // ---------------- Champs imbriques de Patient ----------------
    @SchemaMapping(typeName = "Patient", field = "constantes")
    public List<ConstanteVitale> constantes(Patient p, @Argument Integer limit) { return service.constantes(p.getId(), limit); }

    @SchemaMapping(typeName = "Patient", field = "derniereConstante")
    public ConstanteVitale derniereConstante(Patient p) {
        return service.constantes(p.getId(), 1).stream().findFirst().orElse(null);
    }

    @SchemaMapping(typeName = "Patient", field = "alertes")
    public List<Alerte> alertes(Patient p, @Argument Integer limit, @Argument Boolean nonTraiteesSeulement) {
        return service.alertes(p.getId(), limit, nonTraiteesSeulement);
    }

    @SchemaMapping(typeName = "Patient", field = "traitements")
    public List<Traitement> traitements(Patient p, @Argument Boolean enCours) { return service.traitements(p.getId(), enCours); }

    @SchemaMapping(typeName = "Patient", field = "soins")
    public List<Soin> soins(Patient p, @Argument Integer limit, @Argument String type) { return service.soins(p.getId(), limit, type); }

    @SchemaMapping(typeName = "Patient", field = "resumeSoins")
    public ResumeSoins resumeSoins(Patient p) { return service.resumeSoins(p.getId()); }

    // ---------------- Liens vers Patient ----------------
    @SchemaMapping(typeName = "Alerte", field = "patient")
    public Patient alertePatient(Alerte a) { return service.patient(a.getPatientId()).orElse(null); }

    @SchemaMapping(typeName = "FicheIntervention", field = "patient")
    public Patient fichePatient(FicheIntervention f) { return service.patient(f.getPatientId()).orElse(null); }

    // ---------------- Mutations ----------------
    @MutationMapping
    public ConstanteVitale enregistrerConstante(@Argument ConstanteInput input) { return service.enregistrer(input); }

    @MutationMapping
    public Alerte enregistrerAlerte(@Argument AlerteInput input) { return service.enregistrer(input); }

    @MutationMapping
    public Alerte traiterAlerte(@Argument Long id) { return service.traiter(id); }

    @MutationMapping
    public FicheIntervention creerFicheIntervention(@Argument FicheInterventionInput input) { return service.creer(input); }
}
