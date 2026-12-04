import { Injectable } from '@angular/core';
import { Goal } from '../models/goal.model';
import {
  clampText,
  MAX_STATUS_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  safeStorageSet,
} from '../../shared/utils/text-limits';

@Injectable({ providedIn: 'root' })
export class GoalService {
  private key = 'goals';

  getAll(): Goal[] {
    const raw = localStorage.getItem(this.key);
    const goals: any[] = JSON.parse(raw || '[]');
    let migrated = false;

    goals.forEach((g) => {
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
      safeStorageSet(this.key, JSON.stringify(goals));
    }
    return goals;
  }

  private sanitizeGoal(goal: Goal): Goal {
    return {
      ...goal,
      title: clampText(goal.title, MAX_TITLE_LENGTH),
      statusNote: clampText(goal.statusNote, MAX_STATUS_NOTE_LENGTH),
    };
  }

  add(goal: Goal): void {
    const goals = this.getAll();
    goals.push(this.sanitizeGoal(goal));
    safeStorageSet(this.key, JSON.stringify(goals));
  }

  update(updated: Goal): void {
    const sanitized = this.sanitizeGoal(updated);
    const goals = this.getAll().map((g) => (g.id === sanitized.id ? sanitized : g));
    safeStorageSet(this.key, JSON.stringify(goals));
  }

  delete(id: string): void {
    const goals = this.getAll().filter((g) => g.id !== id);
    safeStorageSet(this.key, JSON.stringify(goals));
  }
}
