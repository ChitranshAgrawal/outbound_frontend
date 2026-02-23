import { Routes } from '@angular/router';
import { authGuard, publicOnlyGuard } from './auth/guards/auth.guard';

export const routes: Routes = [
    {
        path: '',
        canActivate: [authGuard],
        loadComponent: () => import('./layouts/main-layout/main-layout').then(m => m.MainLayout),
    },
    {
        path: 'login',
        canActivate: [publicOnlyGuard],
        loadComponent: () =>
        import('./auth/login/login').then(m => m.Login),
    },
    {
        path: 'signup',
        canActivate: [publicOnlyGuard],
        loadComponent: () =>
        import('./auth/signup/signup').then(m => m.Signup),
    },
    {
        path: '**',
        redirectTo: '',
    }
];



