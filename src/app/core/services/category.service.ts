import { Injectable } from '@angular/core';
import { Category } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private key = 'categories';

  constructor() {
    this.initDefaults();
  }

  private initDefaults(): void {
    if (!localStorage.getItem(this.key)) {
      const defaults: Category[] = [
        { id: 'cat-1', name: 'İş', color: '#3f51b5' },
        { id: 'cat-2', name: 'Okul', color: '#ff9800' },
        { id: 'cat-3', name: 'Kişisel', color: '#4caf50' },
        { id: 'cat-4', name: 'Sağlık', color: '#e53935' },
        { id: 'cat-5', name: 'Finans', color: '#9c27b0' }
      ];
      localStorage.setItem(this.key, JSON.stringify(defaults));
    }
  }

  getAll(): Category[] {
    this.initDefaults();
    return JSON.parse(localStorage.getItem(this.key) || '[]');
  }

  add(category: Category): void {
    const list = this.getAll();
    list.push(category);
    localStorage.setItem(this.key, JSON.stringify(list));
  }

  update(updated: Category): void {
    const list = this.getAll().map(c => c.id === updated.id ? updated : c);
    localStorage.setItem(this.key, JSON.stringify(list));
  }

  delete(id: string): void {
    const list = this.getAll().filter(c => c.id !== id);
    localStorage.setItem(this.key, JSON.stringify(list));
  }
}
