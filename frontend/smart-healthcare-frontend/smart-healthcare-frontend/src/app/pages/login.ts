import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ToastService } from '../core/toast.service';
import { Icon } from '../ui/components';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, Icon],
  template: `
    <div class="auth-shell">
      <!-- Left Showcase Panel (Black + Gold + Orange) -->
      <aside class="auth-showcase">
        <a routerLink="/" class="showcase-brand">
          <span class="sb-icon">⚕️</span>
          <span>Smart<strong>Healthcare</strong></span>
        </a>

        <div class="showcase-body">
          <span class="showcase-pill">✨ Plateforme Médicale Nouvelle Génération</span>
          <h1>Votre santé connectée, en toute <span>excellence</span>.</h1>
          <p>
            Accédez à votre dossier médical, prenez rendez-vous sur le calendrier complet,
            vérifiez vos droits CNAM et suivez vos constantes vitales en temps réel.
          </p>

          <div class="showcase-features">
            <div class="sf-item">
              <span class="sf-ico">🛡️</span>
              <div>
                <strong>Authentification sécurisée JWT</strong>
                <small>Données chiffrées et isolées par rôle</small>
              </div>
            </div>
            <div class="sf-item">
              <span class="sf-ico">📅</span>
              <div>
                <strong>Calendrier mensuel complet</strong>
                <small>Réservation et déplacement instantanés</small>
              </div>
            </div>
            <div class="sf-item">
              <span class="sf-ico">⚡</span>
              <div>
                <strong>Télémétrie & Urgences 24/7</strong>
                <small>Surveillance gRPC et alertes immédiates</small>
              </div>
            </div>
          </div>
        </div>

        <div class="showcase-foot">
          <span>© 2026 SmartHealthcare Tunisie</span>
          <a routerLink="/" class="back-link-light">← Retour à l'accueil</a>
        </div>
      </aside>

      <!-- Right Form Panel (Crisp White + Gold/Orange accents) -->
      <main class="auth-main">
        <div class="auth-card">
          <div class="mobile-top">
            <a routerLink="/" class="back-home">← Retour à l'accueil</a>
          </div>

          <div class="auth-head">
            <div class="logo-badge">
              <app-icon name="heart" [size]="26" />
            </div>
            <h2>{{ isRegistering() ? 'Créer un compte' : 'Bon retour' }}</h2>
            <p class="subtitle">
              {{ isRegistering() ? 'Rejoignez la plateforme SmartHealthcare en quelques secondes' : 'Connectez-vous à votre espace personnel sécurisé' }}
            </p>
          </div>

          <div class="tabs">
            <button type="button" class="tab-btn" [class.active]="!isRegistering()" (click)="switchMode(false)">
              Connexion
            </button>
            <button type="button" class="tab-btn" [class.active]="isRegistering()" (click)="switchMode(true)">
              Inscription
            </button>
          </div>

          @if (errorMessage()) {
            <div class="login-alert error">
              <app-icon name="alert" [size]="18" />
              <span>{{ errorMessage() }}</span>
            </div>
          }
          @if (successMessage()) {
            <div class="login-alert success">
              <app-icon name="check" [size]="18" />
              <span>{{ successMessage() }}</span>
            </div>
          }

          @if (!isRegistering()) {
            <form (ngSubmit)="onSubmit()" class="login-form">
              <div class="form-group">
                <label for="username">Identifiant / Email</label>
                <div class="input-wrap">
                  <input
                    id="username"
                    type="text"
                    [(ngModel)]="username"
                    name="username"
                    required
                    placeholder="ex: admin@hopital.tn"
                    class="form-control"
                  />
                </div>
              </div>

              <div class="form-group">
                <label for="password">Mot de passe</label>
                <div class="input-wrap">
                  <input
                    id="password"
                    [type]="showPwd() ? 'text' : 'password'"
                    [(ngModel)]="password"
                    name="password"
                    required
                    placeholder="••••••••"
                    class="form-control has-eye"
                  />
                  <button type="button" class="eye-btn" (click)="showPwd.set(!showPwd())" [title]="showPwd() ? 'Masquer' : 'Afficher'">
                    {{ showPwd() ? '🙈' : '👁️' }}
                  </button>
                </div>
              </div>

              <button type="submit" class="btn-submit" [disabled]="loading()">
                @if (loading()) {
                  <span class="spinner"></span> <span>Connexion en cours...</span>
                } @else {
                  <span>Se connecter →</span>
                }
              </button>
            </form>

            <div class="demo-section">
              <p class="demo-title">⚡ Accès rapide (comptes base de données)</p>
              <div class="demo-buttons">
                <button type="button" class="demo-btn" (click)="quickLogin('dr.benali@hopital.tn', 'medecin123')">
                  <span class="role-icon">👨‍⚕️</span>
                  <div class="role-meta">
                    <strong>Dr. Sonia Ben Ali</strong>
                    <small>Médecin · ROLE_DOCTOR</small>
                  </div>
                  <span class="demo-arrow">→</span>
                </button>

                <button type="button" class="demo-btn" (click)="quickLogin('patient1@gmail.com', 'patient123')">
                  <span class="role-icon">🧑</span>
                  <div class="role-meta">
                    <strong>Ahmed Ben Salah (PAT-001)</strong>
                    <small>Patient · ROLE_PATIENT</small>
                  </div>
                  <span class="demo-arrow">→</span>
                </button>

                <button type="button" class="demo-btn" (click)="quickLogin('admin@hopital.tn', 'admin123')">
                  <span class="role-icon">🛡️</span>
                  <div class="role-meta">
                    <strong>Administrateur Général</strong>
                    <small>Superviseur · ROLE_ADMIN</small>
                  </div>
                  <span class="demo-arrow">→</span>
                </button>
              </div>
            </div>
          } @else {
            <form (ngSubmit)="onRegister()" class="login-form">
              <div class="form-group">
                <label>Nom complet</label>
                <input type="text" [(ngModel)]="regFullName" name="regFullName" required placeholder="ex: Yassine Mansour" class="form-control" />
              </div>
              <div class="form-group">
                <label>Email professionnel ou personnel</label>
                <input type="email" [(ngModel)]="regEmail" name="regEmail" required placeholder="ex: yassine@gmail.com" class="form-control" />
              </div>
              <div class="form-group">
                <label>Mot de passe</label>
                <div class="input-wrap">
                  <input [type]="showPwd() ? 'text' : 'password'" [(ngModel)]="regPassword" name="regPassword" required placeholder="Minimum 6 caractères" class="form-control has-eye" />
                  <button type="button" class="eye-btn" (click)="showPwd.set(!showPwd())">
                    {{ showPwd() ? '🙈' : '👁️' }}
                  </button>
                </div>
              </div>
              <div class="form-row-2">
                <div class="form-group">
                  <label>Rôle</label>
                  <select [(ngModel)]="regRole" name="regRole" class="form-control">
                    <option value="ROLE_PATIENT">Patient</option>
                    <option value="ROLE_DOCTOR">Médecin</option>
                    <option value="ROLE_ADMIN">Administrateur</option>
                  </select>
                </div>
                @if (regRole === 'ROLE_PATIENT') {
                  <div class="form-group">
                    <label>ID Patient (optionnel)</label>
                    <input type="text" [(ngModel)]="regPatientId" name="regPatientId" placeholder="ex: PAT-006" class="form-control" />
                  </div>
                }
              </div>
              <button type="submit" class="btn-submit" [disabled]="loading()">
                @if (loading()) {
                  <span class="spinner"></span> <span>Création en cours...</span>
                } @else {
                  <span>Créer mon compte →</span>
                }
              </button>
            </form>
          }
        </div>
      </main>
    </div>
  `,
  styles: [`
    .auth-shell {
      display: grid;
      grid-template-columns: 1.05fr 1fr;
      min-height: 100vh;
      background: #faf9f6;
    }

    /* Left Showcase */
    .auth-showcase {
      background: radial-gradient(circle at 85% 15%, rgba(245, 158, 11, 0.22), transparent 50%),
                  linear-gradient(155deg, #09090b 0%, #181411 60%, #7c2d12 100%);
      color: #ffffff;
      padding: 2.5rem 3.2rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border-right: 2px solid rgba(212, 175, 55, 0.3);
    }
    .showcase-brand {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      font-size: 1.3rem;
      font-weight: 800;
      color: #ffffff;
      text-decoration: none;
    }
    .showcase-brand strong { color: #fbbf24; }
    .sb-icon { font-size: 1.6rem; }

    .showcase-body { max-width: 480px; margin: auto 0; }
    .showcase-pill {
      display: inline-block;
      background: rgba(245, 158, 11, 0.14);
      border: 1px solid rgba(251, 191, 36, 0.35);
      color: #fbbf24;
      padding: 0.38rem 0.95rem;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 700;
      margin-bottom: 1.25rem;
    }
    .showcase-body h1 {
      font-size: 2.5rem;
      line-height: 1.15;
      color: #ffffff;
      margin: 0 0 1rem;
    }
    .showcase-body h1 span { color: #fbbf24; }
    .showcase-body > p {
      color: #d4d4d8;
      font-size: 0.98rem;
      line-height: 1.65;
      margin-bottom: 2rem;
    }
    .showcase-features { display: flex; flex-direction: column; gap: 1rem; }
    .sf-item {
      display: flex;
      align-items: center;
      gap: 0.95rem;
      padding: 0.9rem 1.1rem;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(212, 175, 55, 0.18);
      border-radius: 14px;
    }
    .sf-ico { font-size: 1.45rem; }
    .sf-item strong { display: block; color: #ffffff; font-size: 0.92rem; }
    .sf-item small { color: #a1a1aa; font-size: 0.8rem; }

    .showcase-foot {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.82rem;
      color: #a1a1aa;
    }
    .back-link-light { color: #fbbf24; font-weight: 600; text-decoration: none; }
    .back-link-light:hover { text-decoration: underline; }

    /* Right Form */
    .auth-main {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 2rem 1.5rem;
      max-width: none;
      margin: 0;
    }
    .auth-card {
      width: 100%;
      max-width: 460px;
      background: #ffffff;
      border: 1px solid #e7e2d8;
      border-radius: 22px;
      padding: 2.3rem 2.4rem;
      box-shadow: 0 22px 50px rgba(12, 12, 15, 0.08);
    }
    .mobile-top { display: none; margin-bottom: 1rem; }
    .back-home { font-size: 0.85rem; font-weight: 700; color: #ea580c; text-decoration: none; }

    .auth-head { text-align: center; margin-bottom: 1.5rem; }
    .logo-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 54px;
      height: 54px;
      background: linear-gradient(135deg, #0c0c0f, #1c1917);
      color: #fbbf24;
      border: 1.5px solid #d4af37;
      border-radius: 16px;
      margin-bottom: 0.85rem;
      box-shadow: 0 8px 20px rgba(12, 12, 15, 0.18);
    }
    .auth-head h2 { font-size: 1.65rem; font-weight: 800; color: #111114; margin: 0; }
    .subtitle { color: #6b675f; font-size: 0.88rem; margin-top: 0.35rem; }

    .tabs {
      display: flex;
      gap: 0.4rem;
      background: #f5f2eb;
      padding: 0.32rem;
      border-radius: 12px;
      margin-bottom: 1.4rem;
      border: 1px solid #e7e2d8;
    }
    .tab-btn {
      flex: 1;
      padding: 0.58rem;
      border: none;
      background: transparent;
      border-radius: 9px;
      font-size: 0.88rem;
      font-weight: 700;
      color: #6b675f;
      cursor: pointer;
      transition: all 0.2s;
    }
    .tab-btn.active {
      background: #0c0c0f;
      color: #fbbf24;
      box-shadow: 0 4px 12px rgba(12, 12, 15, 0.18);
    }

    .login-alert {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      padding: 0.78rem 1rem;
      border-radius: 10px;
      margin-bottom: 1.1rem;
      font-size: 0.86rem;
      font-weight: 500;
    }
    .login-alert.error { background: #ffe4e6; color: #be123c; border: 1px solid #fecdd3; }
    .login-alert.success { background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }

    .form-group { margin-bottom: 1rem; }
    .form-group label {
      display: block;
      font-size: 0.8rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-bottom: 0.38rem;
      color: #3f3f46;
    }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem; }
    .input-wrap { position: relative; }
    .form-control {
      width: 100%;
      padding: 0.72rem 0.95rem;
      border: 1.5px solid #e7e2d8;
      border-radius: 12px;
      font-size: 0.93rem;
      background: #ffffff;
      color: #111114;
      box-sizing: border-box;
      transition: all 0.2s;
    }
    .form-control.has-eye { padding-right: 2.6rem; }
    .form-control:focus {
      outline: none;
      border-color: #ea580c;
      box-shadow: 0 0 0 4px #fff7ed;
    }
    .eye-btn {
      position: absolute;
      right: 0.65rem;
      top: 50%;
      transform: translateY(-50%);
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1rem;
    }

    .btn-submit {
      width: 100%;
      padding: 0.88rem;
      background: linear-gradient(135deg, #f59e0b, #ea580c);
      color: #ffffff;
      border: none;
      border-radius: 12px;
      font-size: 0.98rem;
      font-weight: 700;
      cursor: pointer;
      margin-top: 0.5rem;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 0.5rem;
      box-shadow: 0 8px 22px rgba(234, 88, 12, 0.32);
      transition: all 0.2s;
    }
    .btn-submit:hover:not(:disabled) {
      transform: translateY(-2px);
      box-shadow: 0 12px 26px rgba(234, 88, 12, 0.42);
    }
    .btn-submit:disabled { opacity: 0.6; cursor: not-allowed; }

    .demo-section {
      margin-top: 1.6rem;
      padding-top: 1.2rem;
      border-top: 1px dashed #e7e2d8;
    }
    .demo-title {
      font-size: 0.76rem;
      font-weight: 700;
      color: #6b675f;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 0.75rem;
      text-align: center;
    }
    .demo-buttons { display: flex; flex-direction: column; gap: 0.5rem; }
    .demo-btn {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.65rem 0.9rem;
      border: 1px solid #e7e2d8;
      background: #faf9f6;
      border-radius: 12px;
      cursor: pointer;
      text-align: left;
      transition: all 0.2s;
    }
    .demo-btn:hover {
      background: #fff7ed;
      border-color: #f59e0b;
      transform: translateX(3px);
    }
    .role-icon { font-size: 1.25rem; }
    .role-meta strong { display: block; font-size: 0.86rem; color: #111114; }
    .role-meta small { display: block; font-size: 0.74rem; color: #6b675f; }
    .demo-arrow { margin-left: auto; color: #ea580c; font-weight: 700; }

    @media (max-width: 960px) {
      .auth-shell { grid-template-columns: 1fr; }
      .auth-showcase { display: none; }
      .mobile-top { display: block; }
    }
  `]
})
export class Login {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  username = '';
  password = '';
  loading = signal(false);
  showPwd = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  isRegistering = signal(false);

  // Inscription
  regFullName = '';
  regEmail = '';
  regPassword = '';
  regRole = 'ROLE_PATIENT';
  regPatientId = '';

  switchMode(reg: boolean): void {
    this.isRegistering.set(reg);
    this.errorMessage.set(null);
    this.successMessage.set(null);
  }

  quickLogin(u: string, p: string): void {
    this.username = u;
    this.password = p;
    this.onSubmit();
  }

  onRegister(): void {
    if (!this.regEmail || !this.regPassword || !this.regFullName) {
      this.errorMessage.set('Veuillez remplir tous les champs obligatoires.');
      this.toast.warn('Champs requis', 'Veuillez compléter le formulaire.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.auth.register({
      email: this.regEmail,
      password: this.regPassword,
      fullName: this.regFullName,
      role: this.regRole,
      patientId: this.regRole === 'ROLE_PATIENT' ? this.regPatientId : undefined
    }).subscribe({
      next: () => {
        this.loading.set(false);
        this.successMessage.set('Compte créé avec succès en base de données ! Vous pouvez vous connecter.');
        this.username = this.regEmail;
        this.password = this.regPassword;
        this.isRegistering.set(false);
        this.toast.success('Inscription réussie', 'Votre compte est prêt.');
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.message || 'Erreur lors de l\'enregistrement.');
        this.toast.error('Erreur', this.errorMessage() ?? undefined);
      }
    });
  }

  onSubmit(): void {
    if (!this.username || !this.password) {
      this.errorMessage.set('Veuillez renseigner tous les champs.');
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    this.auth.login(this.username, this.password).subscribe({
      next: (user) => {
        this.loading.set(false);
        this.toast.success(`Bienvenue, ${user.fullName}`, user.role);

        const returnUrl = this.route.snapshot.queryParams['returnUrl'];
        if (returnUrl) {
          void this.router.navigateByUrl(returnUrl);
        } else {
          if (user.role === 'ROLE_PATIENT') {
            void this.router.navigate(['/portail']);
          } else {
            void this.router.navigate(['/supervision']);
          }
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(err.error?.message || 'Identifiants invalides ou serveur indisponible');
        this.toast.error('Erreur de connexion', this.errorMessage() ?? undefined);
      }
    });
  }
}
