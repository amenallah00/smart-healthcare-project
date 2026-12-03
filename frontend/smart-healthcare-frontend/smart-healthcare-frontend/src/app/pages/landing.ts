import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <!-- NAVBAR -->
    <nav class="lp-nav">
      <div class="lp-nav-inner">
        <a class="lp-brand" routerLink="/">
          <span class="lp-logo-icon">⚕️</span>
          <span class="lp-brand-name">Smart<span>Healthcare</span></span>
        </a>
        <ul class="lp-nav-links">
          <li><a href="#accueil">Accueil</a></li>
          <li><a href="#services">Services</a></li>
          <li><a href="#medecins">Médecins</a></li>
          <li><a href="#temoignages">Témoignages</a></li>
          <li><a href="#contact">Contact</a></li>
        </ul>
        <div class="lp-nav-cta">
          <a routerLink="/login" class="btn-nav-login">Se connecter</a>
        </div>
        <button class="lp-hamburger" (click)="menuOpen = !menuOpen">☰</button>
      </div>
      @if (menuOpen) {
        <div class="lp-mobile-menu">
          <a href="#accueil" (click)="menuOpen=false">Accueil</a>
          <a href="#services" (click)="menuOpen=false">Services</a>
          <a href="#medecins" (click)="menuOpen=false">Médecins</a>
          <a href="#temoignages" (click)="menuOpen=false">Témoignages</a>
          <a routerLink="/login" class="btn-mobile-login">Se connecter</a>
        </div>
      }
    </nav>

    <!-- HERO SECTION -->
    <section class="lp-hero" id="accueil">
      <div class="hero-bg-shapes">
        <div class="shape shape-1"></div>
        <div class="shape shape-2"></div>
        <div class="shape shape-3"></div>
      </div>
      <div class="lp-container hero-grid">
        <div class="hero-text">
          <div class="hero-badge">🏥 Excellence Médicale · Plateforme Connectée</div>
          <h1 class="hero-title">
            Soins Experts,<br>
            <span class="highlight">Professionnels de Confiance</span>
          </h1>
          <p class="hero-desc">
            SmartHealthcare connecte patients, médecins et administrateurs dans une plateforme
            intelligente de surveillance médicale en temps réel. Votre santé, notre priorité absolue.
          </p>
          <div class="hero-avatars">
            <div class="avatar-stack">
              <span>👨‍⚕️</span><span>👩‍⚕️</span><span>🧑‍⚕️</span>
            </div>
            <span class="avatar-label">+500 Médecins disponibles 24/7</span>
          </div>
          <div class="hero-actions">
            <a routerLink="/login" class="btn-primary-lg">Commencer maintenant →</a>
            <a href="#services" class="btn-outline-lg">Découvrir nos services</a>
          </div>
        </div>
        <div class="hero-visual">
          <div class="hero-card-wrapper">
            <div class="floating-card card-top-right">
              <span class="fc-icon">❤️</span>
              <div>
                <div class="fc-label">Fréquence cardiaque</div>
                <div class="fc-value">72 bpm <span class="fc-ok">Normal</span></div>
              </div>
            </div>
            <div class="hero-doctor-circle">
              <div class="hero-emoji-doc">👩‍⚕️</div>
              <div class="pulse-ring"></div>
              <div class="pulse-ring delay"></div>
            </div>
            <div class="floating-card card-bottom-left">
              <span class="fc-icon">🩺</span>
              <div>
                <div class="fc-label">Consultations aujourd'hui</div>
                <div class="fc-value">24 patients suivis</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- Doctor search bar -->
      <div class="lp-container">
        <div class="search-bar-wrapper">
          <div class="search-bar-title">Trouver Votre Médecin Idéal</div>
          <p class="search-bar-sub">Consultation, télémédecine, suivi en temps réel — tout en un seul espace.</p>
          <div class="search-bar-row">
            <input type="text" placeholder="🔍 Rechercher un médecin, spécialité..." class="search-input" />
            <button class="btn-search" routerLink="/login">Rechercher</button>
          </div>
        </div>
      </div>
    </section>

    <!-- SPECIALIST SECTION -->
    <section class="lp-section" id="services">
      <div class="lp-container">
        <div class="section-header">
          <div class="section-badge">— Nos Spécialités</div>
          <h2 class="section-title">Nos Spécialistes Consultants</h2>
        </div>
        <div class="specialist-grid">
          @for (spec of specialists; track spec.icon) {
            <div class="spec-card" [class.active]="spec.active">
              <div class="spec-icon">{{ spec.icon }}</div>
              <h3>{{ spec.title }}</h3>
              <p>{{ spec.desc }}</p>
              <a routerLink="/login" class="spec-link">En savoir plus →</a>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- STATS BAR -->
    <div class="stats-bar">
      <div class="lp-container stats-inner">
        @for (s of stats; track s.label) {
          <div class="stat-item">
            <span class="stat-num">{{ s.num }}</span>
            <span class="stat-label">{{ s.label }}</span>
          </div>
        }
        <div class="stat-contacts">
          <span class="contact-item">📧 contact&#64;smarthealthcare.tn</span>
          <span class="contact-item">📞 +216 71 000 000</span>
          <span class="contact-item">⏰ 24/7 Disponible</span>
        </div>
      </div>
    </div>

    <!-- INSURANCE SECTION -->
    <section class="lp-section insurance-section">
      <div class="lp-container insurance-grid">
        <div class="insurance-visual">
          <div class="ins-emoji-wrap">
            <span class="ins-emoji">👨‍⚕️</span>
            <span class="ins-emoji small">👩‍⚕️</span>
            <div class="ins-badge">🏥 CNAM Partenaire Certifié</div>
          </div>
        </div>
        <div class="insurance-content">
          <div class="section-badge">— Assurance & Facturation</div>
          <h2 class="section-title">Assistance Assurance<br>et Facturation CNAM</h2>
          <p class="insurance-desc">
            Notre plateforme s'intègre directement avec la CNAM et les principaux organismes
            d'assurance tunisiens. Gérez vos remboursements, consultez votre couverture et
            suivez vos demandes en temps réel.
          </p>
          <ul class="insurance-features">
            <li>✅ Vérification automatique des droits CNAM</li>
            <li>✅ Suivi des demandes de remboursement</li>
            <li>✅ Facturation électronique certifiée</li>
            <li>✅ Historique complet des soins couverts</li>
          </ul>
          <a routerLink="/login" class="btn-primary-dark">Accéder à mon assurance →</a>
        </div>
      </div>
    </section>

    <!-- COMPASSIONATE CARE -->
    <section class="lp-section care-section">
      <div class="lp-container care-grid">
        <div class="care-content">
          <div class="section-badge">— Soins Avancés</div>
          <h2 class="section-title">Soins Bienveillants,<br>Médecine Avancée</h2>
          <p class="care-desc">
            Notre équipe pluridisciplinaire utilise les technologies les plus avancées pour
            offrir des soins personnalisés à chaque patient.
          </p>
          <ul class="care-list">
            <li>
              <span class="care-dot"></span>
              <div>
                <strong>Surveillance temps réel</strong>
                <p>Télémétrie gRPC pour constantes vitales 24h/24</p>
              </div>
            </li>
            <li>
              <span class="care-dot"></span>
              <div>
                <strong>Alertes intelligentes</strong>
                <p>Détection automatique des anomalies critiques</p>
              </div>
            </li>
            <li>
              <span class="care-dot"></span>
              <div>
                <strong>Dossier médical unifié</strong>
                <p>Accès sécurisé à toutes vos données de santé</p>
              </div>
            </li>
          </ul>
        </div>
        <div class="care-visual">
          <div class="care-img-wrap">
            <div class="care-emoji-group">
              <span>🏥</span>
              <span>🩺</span>
              <span>💊</span>
              <span>🩻</span>
            </div>
            <div class="care-stat-cards">
              <div class="care-stat-card">
                <span class="cs-num">1,235+</span>
                <span class="cs-label">Patients suivis</span>
              </div>
              <div class="care-stat-card accent">
                <span class="cs-num">2,340+</span>
                <span class="cs-label">Consultations</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- SERVICES WE PROVIDE -->
    <section class="lp-section services-section" id="medecins">
      <div class="lp-container">
        <div class="section-header center">
          <div class="section-badge">— Nos Services</div>
          <h2 class="section-title">Services que Nous Proposons</h2>
          <p class="section-sub">Une plateforme complète pour tous vos besoins de santé</p>
        </div>
        <div class="services-grid">
          @for (svc of services; track svc.icon) {
            <div class="service-card">
              <div class="svc-icon">{{ svc.icon }}</div>
              <h3>{{ svc.title }}</h3>
              <p>{{ svc.desc }}</p>
              <ul class="svc-features">
                @for (f of svc.features; track f) {
                  <li>✓ {{ f }}</li>
                }
              </ul>
              <a routerLink="/login" class="svc-link">Accéder →</a>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- TESTIMONIALS -->
    <section class="lp-section testimonials-section" id="temoignages">
      <div class="lp-container">
        <div class="section-header center">
          <div class="section-badge">— Témoignages</div>
          <h2 class="section-title">Ce que Disent nos Patients</h2>
        </div>
        <div class="testimonials-grid">
          @for (t of testimonials; track t.name) {
            <div class="testimonial-card">
              <div class="quote-mark">"</div>
              <p class="testimonial-text">{{ t.text }}</p>
              <div class="testimonial-author">
                <span class="t-avatar">{{ t.emoji }}</span>
                <div>
                  <div class="t-name">{{ t.name }}</div>
                  <div class="t-role">{{ t.role }}</div>
                </div>
                <div class="t-stars">⭐⭐⭐⭐⭐</div>
              </div>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- CTA SECTION -->
    <section class="lp-cta" id="contact">
      <div class="cta-shapes">
        <div class="cta-shape-1"></div>
        <div class="cta-shape-2"></div>
      </div>
      <div class="lp-container cta-inner">
        <h2>Prêt à transformer votre expérience santé ?</h2>
        <p>Rejoignez des milliers de patients et médecins qui font confiance à SmartHealthcare</p>
        <div class="cta-actions">
          <a routerLink="/login" class="btn-cta-primary">Commencer gratuitement</a>
          <a href="mailto:contact@smarthealthcare.tn" class="btn-cta-outline">Nous contacter</a>
        </div>
      </div>
    </section>

    <!-- FOOTER -->
    <footer class="lp-footer" id="footer">
      <div class="lp-container footer-grid">
        <div class="footer-brand">
          <div class="lp-brand footer-logo">
            <span class="lp-logo-icon">⚕️</span>
            <span class="lp-brand-name">Smart<span>Healthcare</span></span>
          </div>
          <p class="footer-tagline">Plateforme intelligente de santé connectée pour la Tunisie</p>
        </div>
        <div class="footer-col">
          <h4>Spécialités</h4>
          <ul>
            <li><a href="#services">Cardiologie</a></li>
            <li><a href="#services">Pédiatrie</a></li>
            <li><a href="#services">Neurologie</a></li>
            <li><a href="#services">Urgences</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Plateforme</h4>
          <ul>
            <li><a routerLink="/login">Portail Patient</a></li>
            <li><a routerLink="/login">Espace Médecin</a></li>
            <li><a routerLink="/login">Assurance CNAM</a></li>
            <li><a routerLink="/login">Télémétrie gRPC</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Contact</h4>
          <ul>
            <li>📧 contact&#64;smarthealthcare.tn</li>
            <li>📞 +216 71 000 000</li>
            <li>📍 Tunis, Tunisie</li>
            <li>⏰ 24h/24, 7j/7</li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <div class="lp-container footer-bottom-inner">
          <span>© 2026 SmartHealthcare. Tous droits réservés.</span>
          <span>Excellence Médicale · Noir, Or, Blanc & Orange</span>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    :host { display: block; font-family: 'Plus Jakarta Sans', Inter, sans-serif; color: #111114; overflow-x: hidden; background: #faf9f6; }

    /* NAV */
    .lp-nav {
      position: sticky; top: 0; z-index: 100;
      background: rgba(12, 12, 15, 0.96);
      backdrop-filter: blur(16px);
      border-bottom: 1px solid rgba(212, 175, 55, 0.25);
    }
    .lp-nav-inner {
      max-width: 1200px; margin: 0 auto;
      display: flex; align-items: center; gap: 2rem;
      padding: 0.9rem 1.5rem;
    }
    .lp-brand { display: flex; align-items: center; gap: 0.55rem; text-decoration: none; }
    .lp-logo-icon { font-size: 1.6rem; }
    .lp-brand-name { font-size: 1.15rem; font-weight: 800; color: #ffffff; }
    .lp-brand-name span { color: #fbbf24; }
    .lp-nav-links { display: flex; gap: 1.8rem; list-style: none; margin: 0; padding: 0; flex: 1; }
    .lp-nav-links a { font-size: 0.9rem; font-weight: 500; color: #d4d4d8; text-decoration: none; transition: color 0.2s; }
    .lp-nav-links a:hover { color: #fbbf24; }
    .btn-nav-login {
      padding: 0.6rem 1.5rem; background: linear-gradient(135deg, #f59e0b, #ea580c);
      color: #ffffff; border-radius: 100px; font-size: 0.88rem; font-weight: 700;
      text-decoration: none; transition: all 0.2s; white-space: nowrap;
      box-shadow: 0 4px 16px rgba(234, 88, 12, 0.35);
    }
    .btn-nav-login:hover { transform: translateY(-2px); box-shadow: 0 8px 22px rgba(245, 158, 11, 0.45); }
    .lp-hamburger { display: none; background: none; border: none; font-size: 1.5rem; cursor: pointer; color: #fbbf24; margin-left: auto; }
    .lp-mobile-menu { display: flex; flex-direction: column; gap: 0.5rem; padding: 1rem 1.5rem; border-top: 1px solid rgba(212,175,55,0.2); background: #141418; }
    .lp-mobile-menu a { padding: 0.5rem; color: #e4e4e7; text-decoration: none; font-weight: 500; }
    .btn-mobile-login { background: linear-gradient(135deg, #f59e0b, #ea580c); color: white; padding: 0.6rem 1rem; border-radius: 8px; text-align: center; }

    /* CONTAINER */
    .lp-container { max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; }

    /* HERO */
    .lp-hero {
      position: relative; overflow: hidden;
      background: radial-gradient(circle at 80% 20%, rgba(245, 158, 11, 0.22), transparent 50%),
                  linear-gradient(135deg, #09090b 0%, #1c1917 50%, #c2410c 100%);
      padding: 5rem 0 0;
    }
    .hero-bg-shapes { position: absolute; inset: 0; pointer-events: none; }
    .shape { position: absolute; border-radius: 50%; opacity: 0.12; }
    .shape-1 { width: 600px; height: 600px; background: #fbbf24; top: -220px; right: -150px; }
    .shape-2 { width: 320px; height: 320px; background: #f97316; bottom: -100px; left: 8%; }
    .shape-3 { width: 180px; height: 180px; background: #ffffff; top: 30%; left: 5%; }
    .hero-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 3rem; align-items: center; padding-top: 1rem; }
    .hero-badge {
      display: inline-block; background: rgba(245, 158, 11, 0.16); color: #fbbf24;
      padding: 0.42rem 1.05rem; border-radius: 100px; font-size: 0.82rem; font-weight: 700;
      margin-bottom: 1.2rem; border: 1px solid rgba(251, 191, 36, 0.35);
    }
    .hero-title { font-size: 3rem; font-weight: 800; color: #ffffff; line-height: 1.12; margin: 0 0 1rem; }
    .hero-title .highlight { color: #fbbf24; }
    .hero-desc { color: rgba(255,255,255,0.82); font-size: 1rem; line-height: 1.65; margin-bottom: 1.5rem; }
    .hero-avatars { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1.5rem; }
    .avatar-stack { display: flex; }
    .avatar-stack span { font-size: 1.5rem; margin-left: -0.4rem; border-radius: 50%; background: rgba(255,255,255,0.15); padding: 0.1rem; }
    .avatar-stack span:first-child { margin-left: 0; }
    .avatar-label { color: #fbbf24; font-size: 0.86rem; font-weight: 600; }
    .hero-actions { display: flex; gap: 1rem; flex-wrap: wrap; }
    .btn-primary-lg {
      display: inline-block; padding: 0.88rem 2.1rem;
      background: linear-gradient(135deg, #f59e0b, #ea580c); color: #ffffff;
      border-radius: 100px; font-size: 0.95rem; font-weight: 700;
      text-decoration: none; transition: all 0.2s;
      box-shadow: 0 10px 26px rgba(234, 88, 12, 0.4);
    }
    .btn-primary-lg:hover { transform: translateY(-3px); box-shadow: 0 16px 34px rgba(245, 158, 11, 0.45); }
    .btn-outline-lg {
      display: inline-block; padding: 0.88rem 2rem;
      background: rgba(255,255,255,0.08); color: #ffffff;
      border: 1.5px solid rgba(251, 191, 36, 0.55);
      border-radius: 100px; font-size: 0.95rem; font-weight: 600;
      text-decoration: none; transition: all 0.2s;
    }
    .btn-outline-lg:hover { background: rgba(251, 191, 36, 0.16); transform: translateY(-2px); }

    /* Hero Visual */
    .hero-visual { display: flex; justify-content: center; align-items: center; }
    .hero-card-wrapper { position: relative; width: 300px; height: 320px; }
    .hero-doctor-circle {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      width: 180px; height: 180px; border-radius: 50%;
      background: linear-gradient(135deg, rgba(251, 191, 36, 0.22), rgba(234, 88, 12, 0.15));
      border: 3px solid rgba(251, 191, 36, 0.55);
      display: flex; align-items: center; justify-content: center;
    }
    .hero-emoji-doc { font-size: 5rem; }
    .pulse-ring {
      position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%);
      width: 220px; height: 220px; border-radius: 50%;
      border: 2px solid rgba(251, 191, 36, 0.35);
      animation: pulse-expand 2s ease-out infinite;
    }
    .pulse-ring.delay { animation-delay: 1s; width: 260px; height: 260px; border-color: rgba(249, 115, 22, 0.22); }
    @keyframes pulse-expand { 0% { transform: translate(-50%,-50%) scale(0.9); opacity: 1; } 100% { transform: translate(-50%,-50%) scale(1.2); opacity: 0; } }
    .floating-card {
      position: absolute; background: #ffffff; border-radius: 14px;
      padding: 0.75rem 1.05rem; display: flex; align-items: center; gap: 0.65rem;
      box-shadow: 0 12px 28px rgba(0,0,0,0.28); font-size: 0.8rem;
      border: 1px solid #fde68a;
      animation: float 3s ease-in-out infinite;
    }
    .card-top-right { top: 0; right: -20px; }
    .card-bottom-left { bottom: 10px; left: -20px; animation-delay: 1.5s; }
    @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
    .fc-icon { font-size: 1.3rem; }
    .fc-label { color: #6b675f; font-size: 0.72rem; }
    .fc-value { font-weight: 700; color: #111114; font-size: 0.85rem; }
    .fc-ok { color: #10b981; font-size: 0.72rem; font-weight: 600; }

    /* SEARCH BAR */
    .search-bar-wrapper {
      background: #ffffff; border-radius: 20px; padding: 2rem;
      margin: 3rem 0 0; box-shadow: 0 20px 60px rgba(12, 12, 15, 0.16);
      border: 1px solid #e7e2d8; text-align: center;
    }
    .search-bar-title { font-size: 1.3rem; font-weight: 800; color: #111114; margin-bottom: 0.4rem; }
    .search-bar-sub { color: #6b675f; font-size: 0.9rem; margin-bottom: 1.2rem; }
    .search-bar-row { display: flex; gap: 0.75rem; max-width: 600px; margin: 0 auto; }
    .search-input {
      flex: 1; padding: 0.85rem 1.2rem; border: 2px solid #e7e2d8; border-radius: 100px;
      font-size: 0.9rem; outline: none; transition: border-color 0.2s;
    }
    .search-input:focus { border-color: #ea580c; }
    .btn-search {
      padding: 0.85rem 1.8rem; background: linear-gradient(135deg, #f59e0b, #ea580c);
      color: white; border: none; border-radius: 100px; font-weight: 700; cursor: pointer;
      transition: all 0.2s; white-space: nowrap;
    }
    .btn-search:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(234, 88, 12, 0.35); }

    /* SECTION SHARED */
    .lp-section { padding: 5rem 0; }
    .section-header { margin-bottom: 3rem; }
    .section-header.center { text-align: center; }
    .section-badge {
      font-size: 0.82rem; font-weight: 700; color: #ea580c;
      text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 0.6rem;
    }
    .section-title { font-size: 2.2rem; font-weight: 800; color: #111114; line-height: 1.2; margin: 0 0 0.8rem; }
    .section-sub { color: #6b675f; font-size: 1rem; }

    /* SPECIALIST CARDS */
    .specialist-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1.5rem; }
    .spec-card {
      background: #ffffff; border-radius: 16px; padding: 1.8rem 1.4rem;
      text-align: center; border: 1.5px solid #e7e2d8; transition: all 0.3s;
    }
    .spec-card:hover { transform: translateY(-5px); box-shadow: 0 20px 40px rgba(12, 12, 15, 0.08); border-color: #d4af37; }
    .spec-card.active {
      background: linear-gradient(135deg, #0c0c0f, #271a0c); color: #ffffff;
      border-color: #d4af37; box-shadow: 0 20px 40px rgba(12, 12, 15, 0.24);
    }
    .spec-card.active h3 { color: #fbbf24; }
    .spec-card.active p { color: #e4e4e7; }
    .spec-card.active .spec-link { color: #fbbf24; }
    .spec-icon { font-size: 2.5rem; margin-bottom: 1rem; }
    .spec-card h3 { font-size: 1rem; font-weight: 700; color: #111114; margin-bottom: 0.5rem; }
    .spec-card p { font-size: 0.82rem; color: #6b675f; line-height: 1.5; margin-bottom: 1rem; }
    .spec-link { font-size: 0.82rem; font-weight: 700; color: #ea580c; text-decoration: none; }

    /* STATS BAR */
    .stats-bar {
      background: linear-gradient(135deg, #09090b, #1c1917);
      border-top: 2px solid #d4af37; border-bottom: 2px solid #ea580c;
      padding: 1.6rem 0; color: white;
    }
    .stats-inner { display: flex; align-items: center; gap: 2rem; flex-wrap: wrap; justify-content: space-between; }
    .stat-item { display: flex; flex-direction: column; align-items: center; }
    .stat-num { font-size: 1.85rem; font-weight: 800; color: #fbbf24; }
    .stat-label { font-size: 0.75rem; color: rgba(255,255,255,0.75); text-align: center; }
    .stat-contacts { display: flex; gap: 1.5rem; flex-wrap: wrap; }
    .contact-item { font-size: 0.82rem; color: rgba(255,255,255,0.85); }

    /* INSURANCE */
    .insurance-section { background: #fff7ed; }
    .insurance-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4rem; align-items: center; }
    .ins-emoji-wrap {
      position: relative; display: flex; justify-content: center; align-items: center;
      background: linear-gradient(135deg, #0c0c0f, #271a0c); border-radius: 24px;
      border: 2px solid #d4af37;
      padding: 3rem 2rem; min-height: 300px;
    }
    .ins-emoji { font-size: 6rem; }
    .ins-emoji.small { font-size: 3.5rem; margin-left: -1rem; }
    .ins-badge {
      position: absolute; bottom: -1rem; right: 1rem;
      background: #ffffff; border-radius: 12px; padding: 0.65rem 1.2rem;
      font-size: 0.85rem; font-weight: 700; color: #ea580c;
      border: 1px solid #fde68a;
      box-shadow: 0 8px 24px rgba(12, 12, 15, 0.15);
    }
    .insurance-desc { color: #3f3f46; line-height: 1.6; margin: 1rem 0; }
    .insurance-features { list-style: none; padding: 0; margin: 1.2rem 0 1.8rem; display: flex; flex-direction: column; gap: 0.5rem; }
    .insurance-features li { color: #18181b; font-size: 0.9rem; font-weight: 500; }
    .btn-primary-dark {
      display: inline-block; padding: 0.85rem 2rem;
      background: #0c0c0f; color: #fbbf24; border: 1px solid #d4af37;
      border-radius: 100px; font-size: 0.95rem; font-weight: 700;
      text-decoration: none; transition: all 0.2s;
    }
    .btn-primary-dark:hover { background: #1c1917; transform: translateY(-2px); }

    /* CARE */
    .care-section { background: #ffffff; }
    .care-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 4rem; align-items: center; }
    .care-desc { color: #3f3f46; line-height: 1.6; margin: 1rem 0; }
    .care-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 1rem; }
    .care-list li { display: flex; gap: 1rem; align-items: flex-start; }
    .care-dot { width: 12px; height: 12px; border-radius: 50%; background: #ea580c; flex-shrink: 0; margin-top: 5px; }
    .care-list strong { display: block; font-size: 0.95rem; color: #111114; }
    .care-list p { font-size: 0.85rem; color: #6b675f; margin: 0.2rem 0 0; }
    .care-img-wrap {
      background: linear-gradient(135deg, #fef9c3, #ffedd5);
      border: 1px solid #fde68a;
      border-radius: 24px; padding: 2rem; min-height: 320px;
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1.5rem;
    }
    .care-emoji-group { display: flex; gap: 1rem; font-size: 2.5rem; }
    .care-stat-cards { display: flex; gap: 1rem; }
    .care-stat-card {
      background: #ffffff; border-radius: 12px; padding: 1rem 1.5rem;
      text-align: center; box-shadow: 0 4px 14px rgba(12, 12, 15, 0.08);
    }
    .care-stat-card.accent { background: linear-gradient(135deg, #f59e0b, #ea580c); }
    .care-stat-card.accent .cs-num, .care-stat-card.accent .cs-label { color: #ffffff; }
    .cs-num { display: block; font-size: 1.5rem; font-weight: 800; color: #111114; }
    .cs-label { font-size: 0.75rem; color: #6b675f; }

    /* SERVICES */
    .services-section { background: #faf9f6; }
    .services-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
    .service-card {
      background: #ffffff; border-radius: 16px; padding: 2rem;
      border: 1px solid #e7e2d8; transition: all 0.3s;
    }
    .service-card:hover { transform: translateY(-5px); box-shadow: 0 20px 40px rgba(12, 12, 15, 0.08); border-color: #ea580c; }
    .svc-icon { font-size: 2rem; margin-bottom: 1rem; }
    .service-card h3 { font-size: 1.05rem; font-weight: 700; color: #111114; margin-bottom: 0.5rem; }
    .service-card p { color: #6b675f; font-size: 0.85rem; line-height: 1.5; margin-bottom: 1rem; }
    .svc-features { list-style: none; padding: 0; margin: 0 0 1.2rem; display: flex; flex-direction: column; gap: 0.3rem; }
    .svc-features li { font-size: 0.82rem; color: #3f3f46; }
    .svc-link { font-size: 0.85rem; font-weight: 700; color: #ea580c; text-decoration: none; }

    /* TESTIMONIALS */
    .testimonials-section { background: linear-gradient(135deg, #09090b 0%, #1c1917 65%, #7c2d12 100%); }
    .testimonials-section .section-badge { color: #fbbf24; }
    .testimonials-section .section-title { color: #ffffff; }
    .testimonials-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.5rem; }
    .testimonial-card {
      background: rgba(255,255,255,0.06); border-radius: 16px; padding: 1.8rem;
      border: 1px solid rgba(212, 175, 55, 0.25); transition: all 0.3s;
    }
    .testimonial-card:hover { background: rgba(255,255,255,0.1); transform: translateY(-3px); }
    .quote-mark { font-size: 4rem; color: rgba(251, 191, 36, 0.35); line-height: 0.5; margin-bottom: 1rem; font-family: serif; }
    .testimonial-text { color: rgba(255,255,255,0.88); font-size: 0.9rem; line-height: 1.6; margin-bottom: 1.2rem; }
    .testimonial-author { display: flex; align-items: center; gap: 0.75rem; }
    .t-avatar { font-size: 1.5rem; }
    .t-name { font-weight: 700; color: #fbbf24; font-size: 0.9rem; }
    .t-role { font-size: 0.75rem; color: rgba(255,255,255,0.65); }
    .t-stars { margin-left: auto; font-size: 0.8rem; }

    /* CTA */
    .lp-cta {
      position: relative; overflow: hidden;
      background: linear-gradient(135deg, #f59e0b 0%, #ea580c 100%);
      padding: 4.5rem 0; text-align: center;
    }
    .cta-shapes { position: absolute; inset: 0; pointer-events: none; }
    .cta-shape-1 { position: absolute; width: 400px; height: 400px; border-radius: 50%; background: rgba(255,255,255,0.1); top: -200px; right: -100px; }
    .cta-shape-2 { position: absolute; width: 300px; height: 300px; border-radius: 50%; background: rgba(12,12,15,0.12); bottom: -150px; left: -100px; }
    .cta-inner { position: relative; }
    .lp-cta h2 { font-size: 2.3rem; font-weight: 800; color: #ffffff; margin: 0 0 0.8rem; }
    .lp-cta p { color: rgba(255,255,255,0.9); font-size: 1rem; margin-bottom: 2rem; }
    .cta-actions { display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap; }
    .btn-cta-primary {
      padding: 1rem 2.5rem; background: #0c0c0f; color: #fbbf24;
      border-radius: 100px; font-weight: 700; font-size: 1rem;
      text-decoration: none; transition: all 0.2s;
      box-shadow: 0 10px 26px rgba(0,0,0,0.25);
    }
    .btn-cta-primary:hover { transform: translateY(-3px); }
    .btn-cta-outline {
      padding: 1rem 2.5rem; background: transparent; color: #ffffff;
      border: 2px solid #ffffff; border-radius: 100px;
      font-weight: 700; font-size: 1rem; text-decoration: none; transition: all 0.2s;
    }
    .btn-cta-outline:hover { background: rgba(255,255,255,0.15); }

    /* FOOTER */
    .lp-footer { background: #09090b; color: rgba(255,255,255,0.75); padding: 4rem 0 0; border-top: 2px solid #d4af37; }
    .footer-grid { display: grid; grid-template-columns: 2fr 1fr 1fr 1fr; gap: 2rem; padding-bottom: 3rem; }
    .footer-tagline { font-size: 0.85rem; color: #a1a1aa; margin-top: 0.75rem; line-height: 1.5; }
    .footer-col h4 { font-size: 0.9rem; font-weight: 700; color: #fbbf24; margin: 0 0 1rem; }
    .footer-col ul { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.5rem; }
    .footer-col ul li, .footer-col ul li a { font-size: 0.82rem; color: #a1a1aa; text-decoration: none; transition: color 0.2s; }
    .footer-col ul li a:hover { color: #fbbf24; }
    .footer-bottom { border-top: 1px solid rgba(255,255,255,0.08); padding: 1.2rem 0; }
    .footer-bottom-inner { display: flex; justify-content: space-between; align-items: center; font-size: 0.8rem; color: #71717a; }

    @media (max-width: 1024px) {
      .specialist-grid { grid-template-columns: repeat(2, 1fr); }
      .services-grid { grid-template-columns: repeat(2, 1fr); }
      .footer-grid { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 768px) {
      .lp-nav-links { display: none; }
      .lp-hamburger { display: block; }
      .hero-grid, .insurance-grid, .care-grid { grid-template-columns: 1fr; }
      .hero-visual { display: none; }
      .hero-title { font-size: 2.2rem; }
      .specialist-grid, .testimonials-grid, .services-grid, .footer-grid { grid-template-columns: 1fr; }
      .footer-bottom-inner { flex-direction: column; gap: 0.5rem; text-align: center; }
      .search-bar-row { flex-direction: column; }
    }
  `]
})
export class Landing {
  menuOpen = false;

  specialists = [
    { icon: '💉', title: 'Vaccination', desc: 'Programme complet de vaccination pour toute la famille avec suivi médical.', active: false },
    { icon: '🚑', title: 'Urgences', desc: 'Service d\'urgences 24h/24 avec équipes médicales spécialisées.', active: true },
    { icon: '🏥', title: 'Centre Médical', desc: 'Consultations pluridisciplinaires dans un cadre moderne et équipé.', active: false },
    { icon: '👨‍⚕️', title: 'Spécialistes', desc: 'Plus de 50 spécialités médicales disponibles avec prise de RDV en ligne.', active: false },
  ];

  stats = [
    { num: '20+', label: 'Années d\'expérience' },
    { num: '459+', label: 'Services disponibles' },
    { num: '1,235+', label: 'Patients suivis' },
    { num: '37+', label: 'Spécialités médicales' },
  ];

  services = [
    {
      icon: '❤️',
      title: 'Cardiologie & Orthopédie',
      desc: 'Soins experts, résultats exceptionnels. Suivi continu de votre santé cardiovasculaire.',
      features: ['Suivi cardiaque continu', 'Échocardiographie avancée', 'Prise en charge personnalisée']
    },
    {
      icon: '🌿',
      title: 'Clinique Bien-être',
      desc: 'Soins à chaque étape de votre vie. Approche holistique pour votre équilibre santé.',
      features: ['Bilan complet annuel', 'Nutrition & prévention', 'Accompagnement personnalisé']
    },
    {
      icon: '🧠',
      title: 'Neurologie & Pédiatrie',
      desc: 'Équipes spécialisées dédiées aux soins neurologiques et pédiatriques avancés.',
      features: ['Spécialistes certifiés', 'Suivi pédiatrique complet', 'Prise en charge rapide']
    },
  ];

  testimonials = [
    {
      emoji: '👩',
      name: 'Fatma S.',
      role: 'Patient — Tunis',
      text: 'SmartHealthcare a complètement transformé mon suivi médical. Je peux consulter mes résultats en temps réel et contacter mon médecin à tout moment.'
    },
    {
      emoji: '👨‍⚕️',
      name: 'Dr. Mohamed K.',
      role: 'Médecin — Sousse',
      text: 'En tant que médecin, SmartHealthcare me permet de surveiller mes patients à distance et d\'intervenir rapidement en cas d\'alerte.'
    },
    {
      emoji: '👨',
      name: 'Yassine B.',
      role: 'Patient — Sfax',
      text: 'La prise de rendez-vous sur le calendrier complet et le système d\'assurance CNAM intégré simplifient vraiment toutes les démarches.'
    },
  ];
}
