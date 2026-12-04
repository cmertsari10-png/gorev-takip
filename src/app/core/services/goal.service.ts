import { Injectable } from '@angular/core';
import { Goal } from '../models/goal.model';

@Injectable({ providedIn: 'root' })
export class GoalService {
  private key = 'goals';

  getAll(): Goal[] {
    const raw = localStorage.getItem(this.key);
    const goals: any[] = JSON.parse(raw || '[]');
    let migrated = false;
    
    goals.forEach(g => {
      if (g.isCompleted === undefined) {
        if (g.progress === 100) {
          g.isCompleted = true;
          g.statusNote = g.statusNote || 'Tamamlandı';
        } else {
          g.isCompleted = false;
          g.statusNote = g.statusNote || '';
        }
        migrated = true;
      }
    });

    if (migrated) {
      localStorage.setItem(this.key, JSON.stringify(goals));
    }
    return goals;
  }

  add(goal: Goal): void {
    const goals = this.getAll();
    goals.push(goal);
    localStorage.setItem(this.key, JSON.stringify(goals));
  }

  update(updated: Goal): void {
    const goals = this.getAll().map(g => g.id === updated.id ? updated : g);
    localStorage.setItem(this.key, JSON.stringify(goals));
  }

  delete(id: string): void {
    const goals = this.getAll().filter(g => g.id !== id);
    localStorage.setItem(this.key, JSON.stringify(goals));
  }
}