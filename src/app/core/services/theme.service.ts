import { Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { StorageSyncService } from './storage-sync.service';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  readonly isDarkMode = signal<boolean>(false);

  constructor(private storageSyncService: StorageSyncService) {
    this.syncFromStorage();
    this.storageSyncService
      .onKeys(['theme'])
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.syncFromStorage());
  }

  syncFromStorage(): void {
    const dark = typeof localStorage !== 'undefined' && localStorage.getItem('theme') === 'dark';
    this.applyDomClass(dark);
    this.isDarkMode.set(dark);
  }

  setDarkMode(dark: boolean): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
    }
    this.applyDomClass(dark);
    this.isDarkMode.set(dark);
  }

  toggleTheme(): void {
    this.setDarkMode(!this.isDarkMode());
  }

  private applyDomClass(dark: boolean): void {
    if (typeof document === 'undefined') return;
    document.body.classList.toggle('dark-theme', dark);
  }
}
