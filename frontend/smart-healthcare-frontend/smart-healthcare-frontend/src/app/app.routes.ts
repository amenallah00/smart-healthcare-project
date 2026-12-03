import { Routes } from '@angular/router';
import { Landing } from './pages/landing';
import { Home } from './pages/home';
import { Dashboard } from './pages/dashboard';
import { Portal } from './pages/portal';
import { Insurance } from './pages/insurance';
import { Emergency } from './pages/emergency';
import { Login } from './pages/login';
import { Admin } from './pages/admin';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  { path: '', component: Landing, title: 'SmartHealthcare — Accueil' },
  { path: 'login', component: Login, title: 'Connexion' },
  { path: 'supervision', component: Home, title: 'Supervision', canActivate: [authGuard], data: { roles: ['ROLE_DOCTOR', 'ROLE_ADMIN'] } },
  { path: 'dashboard', component: Dashboard, title: 'Tableau de bord médical', canActivate: [authGuard], data: { roles: ['ROLE_DOCTOR', 'ROLE_ADMIN'] } },
  { path: 'portail', component: Portal, title: 'Portail patient', canActivate: [authGuard], data: { roles: ['ROLE_PATIENT', 'ROLE_DOCTOR', 'ROLE_ADMIN'] } },
  { path: 'assurance', component: Insurance, title: 'Assurance CNAM', canActivate: [authGuard], data: { roles: ['ROLE_PATIENT', 'ROLE_DOCTOR', 'ROLE_ADMIN'] } },
  { path: 'urgences', component: Emergency, title: 'Urgences temps réel', canActivate: [authGuard], data: { roles: ['ROLE_DOCTOR', 'ROLE_ADMIN'] } },
  { path: 'admin', component: Admin, title: 'Administration', canActivate: [authGuard], data: { roles: ['ROLE_ADMIN'] } },
  { path: '**', redirectTo: '' },
];
