import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: 'sign-in',
    title: 'Sign in · MS API',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/sign-in/sign-in').then((m) => m.SignIn),
  },
  {
    path: 'register',
    title: 'Create account · MS API',
    canActivate: [guestGuard],
    loadComponent: () => import('./pages/register/register').then((m) => m.Register),
  },
  {
    path: 'w/:token',
    title: 'Wishlist · MS API',
    loadComponent: () => import('./pages/shared/shared').then((m) => m.Shared),
  },
  {
    path: 'items',
    title: 'My wishlists · MS API',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/items/items').then((m) => m.Items),
  },
  { path: '', pathMatch: 'full', redirectTo: 'items' },
  { path: '**', redirectTo: 'items' },
];
