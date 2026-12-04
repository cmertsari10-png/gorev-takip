import { Injectable } from '@angular/core';
import { Task } from '../models/task.model';
import { Habit } from '../models/habit.model';
import { Goal } from '../models/goal.model';
import { Category } from '../models/category.model';
import { Priority } from '../models/priority.model';
import { Frequency } from '../models/frequency.model';
import { CURRENT_SCHEMA_VERSION, SCHEMA_VERSION_KEY, TaskService } from './task.service';

export interface BackupPayload {
  version: number;
  schemaVersion: number;
  exportedAt: string;
  data: {
    tasks: Task[];
    habits: Habit[];
    goals: Goal[];
    categories: Category[];
    priorities: Priority[];
    frequencies: Frequency[];
  };
  settings: {
    theme: string;
    defaultPriority: string;
    notificationTime: string;
    globalNotificationsDisabled: boolean;
  };
}

export interface ImportResult {
  ok: boolean;
  error?: string;
}

const BACKUP_KEYS = [
  'tasks',
  'habits',
  'goals',
  'categories',
  'priorities',
  'frequencies',
  'theme',
  'defaultPriority',
  'notificationTime',
  'globalNotificationsDisabled',
  SCHEMA_VERSION_KEY,
];

@Injectable({ providedIn: 'root' })
export class BackupService {
  constructor(private taskService: TaskService) {}

  private safeReadArray<T>(key: string): T[] {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  createBackup(): BackupPayload {
    return {
      version: 1,
      schemaVersion: Number(localStorage.getItem(SCHEMA_VERSION_KEY) || CURRENT_SCHEMA_VERSION),
      exportedAt: new Date().toISOString(),
      data: {
        tasks: this.safeReadArray<Task>('tasks'),
        habits: this.safeReadArray<Habit>('habits'),
        goals: this.safeReadArray<Goal>('goals'),
        categories: this.safeReadArray<Category>('categories'),
        priorities: this.safeReadArray<Priority>('priorities'),
        frequencies: this.safeReadArray<Frequency>('frequencies'),
      },
      settings: {
        theme: localStorage.getItem('theme') || 'light',
        defaultPriority: localStorage.getItem('defaultPriority') || 'pri-1',
        notificationTime: localStorage.getItem('notificationTime') || '09:00',
        globalNotificationsDisabled: localStorage.getItem('globalNotificationsDisabled') === 'true',
      },
    };
  }

  serializeBackup(): string {
    return JSON.stringify(this.createBackup(), null, 2);
  }

  importBackup(rawJson: string): ImportResult {
    let parsed: any;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      return { ok: false, error: 'Geçersiz JSON dosyası. Lütfen geçerli bir yedek dosyası seçin.' };
    }

    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.data ||
      !Array.isArray(parsed.data.tasks) ||
      !Array.isArray(parsed.data.habits) ||
      !Array.isArray(parsed.data.goals)
    ) {
      return {
        ok: false,
        error: 'Yedek dosyası beklenen Görev Takip veri yapısına uymuyor.',
      };
    }

    const snapshot = new Map<string, string | null>();
    for (const key of BACKUP_KEYS) {
      snapshot.set(key, localStorage.getItem(key));
    }

    try {
      if (Array.isArray(parsed.data.categories) && parsed.data.categories.length > 0) {
        localStorage.setItem('categories', JSON.stringify(parsed.data.categories));
      }
      if (Array.isArray(parsed.data.priorities) && parsed.data.priorities.length > 0) {
        localStorage.setItem('priorities', JSON.stringify(parsed.data.priorities));
      }
      if (Array.isArray(parsed.data.frequencies) && parsed.data.frequencies.length > 0) {
        localStorage.setItem('frequencies', JSON.stringify(parsed.data.frequencies));
      }

      localStorage.setItem('tasks', JSON.stringify(parsed.data.tasks));
      localStorage.setItem('habits', JSON.stringify(parsed.data.habits));
      localStorage.setItem('goals', JSON.stringify(parsed.data.goals));

      if (parsed.settings && typeof parsed.settings === 'object') {
        if (parsed.settings.theme === 'dark' || parsed.settings.theme === 'light') {
          localStorage.setItem('theme', parsed.settings.theme);
        }
        if (typeof parsed.settings.defaultPriority === 'string') {
          localStorage.setItem('defaultPriority', parsed.settings.defaultPriority);
        }
        if (typeof parsed.settings.notificationTime === 'string') {
          localStorage.setItem('notificationTime', parsed.settings.notificationTime);
        }
        if (typeof parsed.settings.globalNotificationsDisabled === 'boolean') {
          localStorage.setItem(
            'globalNotificationsDisabled',
            String(parsed.settings.globalNotificationsDisabled),
          );
        }
      }

      localStorage.setItem(SCHEMA_VERSION_KEY, String(parsed.schemaVersion || 1));
      this.taskService.runMigrations();
      return { ok: true };
    } catch {
      for (const [key, value] of snapshot.entries()) {
        if (value === null) {
          localStorage.removeItem(key);
        } else {
          localStorage.setItem(key, value);
        }
      }
      return {
        ok: false,
        error: 'Depolama alanı yetersiz veya yazma hatası oluştu; önceki veriler korundu.',
      };
    }
  }
}
