import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'admin',
    pathMatch: 'full'
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'auth/callback',
    loadComponent: () =>
      import('./pages/auth-callback/auth-callback.component').then(
        m => m.AuthCallbackComponent
      )
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/admin-dashboard/admin-dashboard.component').then(
        m => m.AdminDashboardComponent
      )
  },
  {
    path: 'check-in',
    title: 'Chore Check-In',
    loadComponent: () =>
      import('./pages/check-in/check-in.component').then(
        m => m.CheckInComponent
      )
  },
  {
    path: 'check-in/:taskId',
    title: 'Chore Check-In',
    loadComponent: () =>
      import('./pages/check-in/check-in.component').then(
        m => m.CheckInComponent
      )
  },
  {
    path: 'check-in.html',
    redirectTo: 'check-in',
    pathMatch: 'full'
  },
  {
    path: '**',
    redirectTo: 'admin'
  }
];
