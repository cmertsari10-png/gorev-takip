import { Injectable } from '@angular/core';
import { Frequency } from '../models/frequency.model';

@Injectable({ providedIn: 'root' })
export class FrequencyService {
  private key = 'frequencies';

  constructor() {
    this.initDefaults();
  }

  private initDefaults(): void {
    if (!localStorage.getItem(this.key)) {
      const defaults: Frequency[] = [
        { id: 'daily', name: 'Günlük', daysInterval: 1 },
        { id: 'weekly', name: 'Haftalık', daysInterval: 7 },
      ];
      localStorage.setItem(this.key, JSON.stringify(defaults));
    }
  }

  getAll(): Frequency[] {
    this.initDefaults();
    return JSON.parse(localStorage.getItem(this.key) || '[]');
  }

  getById(id: string): Frequency | undefined {
    return this.getAll().find((f) => f.id === id);
  }

  add(freq: Frequency): void {
    const list = this.getAll();
    list.push(freq);
    localStorage.setItem(this.key, JSON.stringify(list));
  }

  update(updated: Frequency): void {
    const list = this.getAll().map((f) => (f.id === updated.id ? updated : f));
    localStorage.setItem(this.key, JSON.stringify(list));
  }

  delete(id: string): void {
    const list = this.getAll().filter((f) => f.id !== id);
    localStorage.setItem(this.key, JSON.stringify(list));
  }
}
