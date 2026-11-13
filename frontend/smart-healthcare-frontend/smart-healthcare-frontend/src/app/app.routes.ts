import { Routes } from '@angular/router';
import { Home } from './pages/home';
import { Dashboard } from './pages/dashboard';
import { Portal } from './pages/portal';
import { Insurance } from './pages/insurance';
import { Emergency } from './pages/emergency';

export const routes: Routes = [
  { path: '', component: Home, title: 'Supervision' },
  { path: 'dashboard', component: Dashboard, title: 'Tableau de bord medical' },
  { path: 'portail', component: Portal, title: 'Portail patient' },
  { path: 'assurance', component: Insurance, title: 'Assurance CNAM' },
  { path: 'urgences', component: Emergency, title: 'Urgences temps reel' },
  { path: '**', redirectTo: '' },
];
