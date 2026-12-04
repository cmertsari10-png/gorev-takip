import { Injectable } from '@angular/core';
import { Priority } from '../models/priority.model';

@Injectable({ providedIn: 'root' })
export class PriorityService {
  private key = 'priorities';

  constructor() {
    this.initDefaults();
  }

  private initDefaults(): void {
    if (!localStorage.getItem(this.key)) {
      const defaults: Priority[] = [
        { id: 'pri-1', name: 'Düşük', color: '#4caf50' },
        { id: 'pri-2', name: 'Orta', color: '#ff9800' },
        { id: 'pri-3', name: 'Yüksek', color: '#e53935' }
      ];
      localStorage.setItem(this.key, JSON.stringify(defaults));
    }
  }

  getAll(): Priority[] {
    this.initDefaults();
    return JSON.parse(localStorage.getItem(this.key) || '[]');
  }

  add(priority: Priority): void {
    const list = this.getAll();
    list.push(priority);
    localStorage.setItem(this.key, JSON.stringify(list));
  }

  update(updated: Priority): void {
    const list = this.getAll().map(p => p.id === updated.id ? updated : p);
    localStorage.setItem(this.key, JSON.stringify(list));
  }

  delete(id: string): void {
    const list = this.getAll().filter(p => p.id !== id);
    localStorage.setItem(this.key, JSON.stringify(list));
  }
}
