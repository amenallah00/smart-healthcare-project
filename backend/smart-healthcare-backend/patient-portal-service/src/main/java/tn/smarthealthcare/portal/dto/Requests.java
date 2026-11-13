package tn.smarthealthcare.portal.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import tn.smarthealthcare.portal.entities.LigneOrdonnance;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

/** Objets de requete (avec validation Bean Validation). */
public final class Requests {
    private Requests() {}

    public record PatientRequest(
            @NotBlank String id,
            @NotBlank String nom,
            @NotBlank String prenom,
            LocalDate dateNaissance,
            @Pattern(regexp = "^[+0-9 ]{8,15}$", message = "telephone invalide") String telephone,
            @Email String email,
            String adresse,
            String groupeSanguin) {}

    /** Mise a jour du profil / des coordonnees. */
    public record PatientUpdateRequest(
            String nom, String prenom,
            @Pattern(regexp = "^[+0-9 ]{8,15}$", message = "telephone invalide") String telephone,
            @Email String email,
            String adresse) {}

    public record CreneauRequest(
            @NotBlank String medecin,
            @NotBlank String specialite,
            @NotNull @Future LocalDateTime dateHeure,
            @Min(5) int dureeMinutes) {}

    public record RendezVousRequest(
            @NotBlank String patientId,
            @NotNull Long creneauId,
            String motif) {}

    /** Modification : changer de creneau et/ou de motif. */
    public record RendezVousUpdateRequest(Long creneauId, String motif) {}

    public record UrgenceRequest(
            @NotBlank String patientId,
            String motif,
            /** HIGH ou CRITICAL */
            String gravite) {}

    public record AmbulanceRequest(
            @NotBlank String patientId,
            String adresse,
            String motif) {}

    public record OrdonnanceRequest(
            @NotBlank String patientId,
            @NotBlank String medecin,
            String remarques,
            @NotEmpty @Valid List<LigneOrdonnance> lignes) {}
}
