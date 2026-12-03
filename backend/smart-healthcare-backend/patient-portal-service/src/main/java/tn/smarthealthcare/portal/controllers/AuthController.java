package tn.smarthealthcare.portal.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.smarthealthcare.portal.entities.AuditLog;
import tn.smarthealthcare.portal.entities.Patient;
import tn.smarthealthcare.portal.entities.User;
import tn.smarthealthcare.portal.repositories.AuditLogRepository;
import tn.smarthealthcare.portal.repositories.PatientRepository;
import tn.smarthealthcare.portal.repositories.UserRepository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final AuditLogRepository auditRepository;
    private final PatientRepository patientRepository;

    public AuthController(UserRepository userRepository, AuditLogRepository auditRepository, PatientRepository patientRepository) {
        this.userRepository = userRepository;
        this.auditRepository = auditRepository;
        this.patientRepository = patientRepository;
    }

    public record LoginRequest(String username, String password) {}
    public record RegisterRequest(String email, String password, String fullName, String role, String patientId) {}
    public record UserUpdateRequest(String fullName, String role, String patientId, Boolean active, Boolean approved) {}
    public record AuthResponse(String token, String username, String role, String fullName, String patientId) {}

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {
        if (request.username() == null || request.password() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email et mot de passe requis"));
        }

        String email = request.username().trim();
        Optional<User> userOpt = userRepository.findByEmail(email);

        if (userOpt.isEmpty() || !userOpt.get().getPassword().equals(request.password())) {
            logAudit(email, null, "LOGIN", "FAILED", "Identifiants incorrects");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("message", "Identifiants incorrects"));
        }

        User user = userOpt.get();
        if (!user.isActive()) {
            logAudit(email, user.getRole(), "LOGIN", "FAILED", "Compte désactivé");
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Ce compte a été désactivé par l'administrateur."));
        }
        if (!user.isApproved()) {
            logAudit(email, user.getRole(), "LOGIN", "FAILED", "En attente d'approbation");
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("message", "Votre inscription est en attente d'approbation par l'administrateur."));
        }

        if ("ROLE_PATIENT".equals(user.getRole()) && (user.getPatientId() == null || user.getPatientId().isBlank())) {
            user.setPatientId(ensurePatientRecord(null, user.getFullName(), user.getEmail()));
            userRepository.save(user);
        }

        String tokenPayload = user.getEmail() + ":" + user.getRole() + ":" + System.currentTimeMillis();
        String token = Base64.getEncoder().encodeToString(tokenPayload.getBytes());
        logAudit(email, user.getRole(), "LOGIN", "SUCCESS", "Connexion réussie");

        return ResponseEntity.ok(new AuthResponse(
                token,
                user.getEmail(),
                user.getRole(),
                user.getFullName(),
                user.getPatientId()
        ));
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        if (req.email() == null || req.password() == null || req.fullName() == null || req.role() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Tous les champs sont obligatoires"));
        }

        String normalizedEmail = req.email().trim().toLowerCase();
        if (userRepository.existsByEmail(normalizedEmail)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Cet email est déjà utilisé"));
        }

        String role = req.role().trim().toUpperCase();
        boolean autoApprove = !"ROLE_DOCTOR".equals(role);
        String resolvedPatientId = "ROLE_PATIENT".equals(role)
                ? ensurePatientRecord(req.patientId(), req.fullName().trim(), normalizedEmail)
                : (req.patientId() != null && !req.patientId().isBlank() ? req.patientId().trim() : null);

        User newUser = User.builder()
                .email(normalizedEmail)
                .password(req.password())
                .fullName(req.fullName().trim())
                .role(role)
                .patientId(resolvedPatientId)
                .active(true)
                .approved(autoApprove)
                .build();

        User saved = userRepository.save(newUser);
        logAudit(saved.getEmail(), saved.getRole(), "REGISTER", "SUCCESS",
                autoApprove ? "Compte créé et actif" : "Inscription médecin en attente d'approbation");

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    private String ensurePatientRecord(String requestedId, String fullName, String email) {
        String patId = (requestedId != null && !requestedId.isBlank()) ? requestedId.trim().toUpperCase() : null;
        if (patId == null) {
            long num = patientRepository.count() + 1;
            patId = String.format("PAT-%03d", num);
            while (patientRepository.existsById(patId)) {
                num++;
                patId = String.format("PAT-%03d", num);
            }
        }
        if (!patientRepository.existsById(patId)) {
            String[] parts = (fullName == null ? "Patient Nouveau" : fullName.trim()).split("\\s+", 2);
            String prenom = parts[0];
            String nom = parts.length > 1 ? parts[1] : parts[0];
            patientRepository.save(Patient.builder()
                    .id(patId)
                    .prenom(prenom)
                    .nom(nom)
                    .dateNaissance(LocalDate.of(1990, 1, 1))
                    .email(email)
                    .telephone("+216 20 000 000")
                    .adresse("Tunis")
                    .groupeSanguin("O+")
                    .build());
        }
        return patId;
    }

    @GetMapping("/users")
    public ResponseEntity<List<User>> getAllUsers() {
        return ResponseEntity.ok(userRepository.findAll());
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Long id, @RequestBody UserUpdateRequest req) {
        return userRepository.findById(id).map(user -> {
            if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
            if (req.role() != null && !req.role().isBlank()) user.setRole(req.role().trim().toUpperCase());
            if (req.patientId() != null) user.setPatientId(req.patientId().isBlank() ? null : req.patientId().trim());
            if (req.active() != null) user.setActive(req.active());
            if (req.approved() != null) user.setApproved(req.approved());
            User saved = userRepository.save(user);
            logAudit(saved.getEmail(), saved.getRole(), "USER_UPDATE", "SUCCESS", "Mise à jour par administrateur");
            return ResponseEntity.ok((Object) saved);
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        return userRepository.findById(id).map(user -> {
            userRepository.delete(user);
            logAudit(user.getEmail(), user.getRole(), "USER_DELETE", "SUCCESS", "Suppression par administrateur");
            return ResponseEntity.noContent().build();
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @GetMapping("/audit")
    public List<AuditLog> auditLogs() {
        return auditRepository.findTop100ByOrderByTimestampDesc();
    }

    private void logAudit(String username, String role, String action, String status, String detail) {
        auditRepository.save(AuditLog.builder()
                .username(username)
                .role(role)
                .action(action)
                .status(status)
                .detail(detail)
                .timestamp(LocalDateTime.now())
                .build());
    }
}
