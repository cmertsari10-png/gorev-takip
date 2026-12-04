import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard').then((m) => m.DashboardComponent),
    data: { animation: 'DashboardPage' },
  },
  {
    path: 'tasks',
    loadComponent: () => import('./features/tasks/tasks').then((m) => m.TasksComponent),
    data: { animation: 'TasksPage' },
  },
  {
    path: 'completed',
    loadComponent: () =>
      import('./features/completed/completed').then((m) => m.CompletedTasksComponent),
    data: { animation: 'CompletedPage' },
  },
  {
    path: 'habits',
    loadComponent: () => import('./features/habits/habits').then((m) => m.HabitsComponent),
    data: { animation: 'HabitsPage' },
  },
  {
    path: 'goals',
    loadComponent: () => import('./features/goals/goals').then((m) => m.GoalsComponent),
    data: { animation: 'GoalsPage' },
  },
  {
    path: 'settings',
    loadComponent: () => import('./features/settings/settings').then((m) => m.SettingsComponent),
    data: { animation: 'SettingsPage' },
  },
  {
    path: 'trash',
    loadComponent: () => import('./features/trash/trash').then((m) => m.TrashComponent),
    data: { animation: 'TrashPage' },
  },
  { path: '**', redirectTo: 'dashboard' },
];
