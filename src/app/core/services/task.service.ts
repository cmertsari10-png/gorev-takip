import { Injectable } from '@angular/core';
import { Task } from '../models/task.model';
import { migrateCompletedAtToIso } from '../../shared/utils/date.utils';
import {
  clampText,
  MAX_DESCRIPTION_LENGTH,
  MAX_TITLE_LENGTH,
  safeStorageSet,
} from '../../shared/utils/text-limits';
import { CategoryService } from './category.service';
import { PriorityService } from './priority.service';

export const SCHEMA_VERSION_KEY = 'schemaVersion';
export const CURRENT_SCHEMA_VERSION = 2;

const LEGACY_CATEGORY_NAME_MAP: Record<string, string> = {
  iş: 'İş',
  okul: 'Okul',
  kişisel: 'Kişisel',
  sağlık: 'Sağlık',
  finans: 'Finans',
};

const LEGACY_PRIORITY_NAME_MAP: Record<string, string> = {
  low: 'Düşük',
  medium: 'Orta',
  high: 'Yüksek',
};

@Injectable({ providedIn: 'root' })
export class TaskService {
  private key = 'tasks';

  constructor(
    private categoryService: CategoryService,
    private priorityService: PriorityService,
  ) {
    this.runMigrations();
  }

  runMigrations(): void {
    const storedVersion = Number(localStorage.getItem(SCHEMA_VERSION_KEY) || '0');
    const rawTasks = this.readRawFromStorage();
    const hasLegacyShape = rawTasks.some(
      (t) =>
        'category' in t ||
        'priority' in t ||
        !t.categoryId ||
        !t.priorityId ||
        (t.completedAt && migrateCompletedAtToIso(t.completedAt) !== t.completedAt),
    );

    if (storedVersion >= CURRENT_SCHEMA_VERSION && !hasLegacyShape) {
      return;
    }

    const categories = this.categoryService.getAll();
    const priorities = this.priorityService.getAll();
    let migrated = false;

    const migratedTasks: Task[] = rawTasks.map((raw) => {
      const task: any = { ...raw };

      // Resolve categoryId from legacy category name if needed
      if (!task.categoryId || 'category' in task) {
        const legacyCat = LEGACY_CATEGORY_NAME_MAP[task.category] || task.category;
        let matchedCat = categories.find(
          (c) => c.id === task.categoryId || c.id === legacyCat || c.name === legacyCat,
        );
        if (!matchedCat && legacyCat) {
          matchedCat = {
            id: crypto.randomUUID(),
            name: legacyCat,
            color: '#9e9e9e',
          };
          this.categoryService.add(matchedCat);
          categories.push(matchedCat);
        }
        task.categoryId = matchedCat ? matchedCat.id : categories[0]?.id || 'cat-3';
        delete task.category;
        migrated = true;
      }

      // Resolve priorityId from legacy priority name if needed
      if (!task.priorityId || 'priority' in task) {
        const legacyPri = LEGACY_PRIORITY_NAME_MAP[task.priority] || task.priority;
        let matchedPri = priorities.find(
          (p) => p.id === task.priorityId || p.id === legacyPri || p.name === legacyPri,
        );
        if (!matchedPri && legacyPri) {
          matchedPri = {
            id: crypto.randomUUID(),
            name: legacyPri,
            color: '#9e9e9e',
          };
          this.priorityService.add(matchedPri);
          priorities.push(matchedPri);
        }
        task.priorityId = matchedPri ? matchedPri.id : priorities[0]?.id || 'pri-1';
        delete task.priority;
        migrated = true;
      }

      // Migrate legacy tr-TR completedAt timestamps to ISO 8601
      if (task.completedAt) {
        const normalizedCompletedAt = migrateCompletedAtToIso(task.completedAt);
        if (normalizedCompletedAt !== task.completedAt) {
          task.completedAt = normalizedCompletedAt;
          migrated = true;
        }
      }

      return task as Task;
    });

    // Migrate defaultPriority to Priority.id
    const rawDefaultPriority = localStorage.getItem('defaultPriority');
    if (rawDefaultPriority) {
      const normalizedName = LEGACY_PRIORITY_NAME_MAP[rawDefaultPriority] || rawDefaultPriority;
      const matchedDefault = priorities.find(
        (p) => p.id === rawDefaultPriority || p.name === normalizedName,
      );
      if (matchedDefault && matchedDefault.id !== rawDefaultPriority) {
        localStorage.setItem('defaultPriority', matchedDefault.id);
      }
    }

    if (migrated) {
      this.writeAllToStorage(migratedTasks);
    }
    localStorage.setItem(SCHEMA_VERSION_KEY, String(CURRENT_SCHEMA_VERSION));
  }

  private readRawFromStorage(): any[] {
    return JSON.parse(localStorage.getItem(this.key) || '[]');
  }

  private readAllFromStorage(): Task[] {
    return this.readRawFromStorage();
  }

  private sanitizeTask(task: Task): Task {
    return {
      ...task,
      title: clampText(task.title, MAX_TITLE_LENGTH),
      description: clampText(task.description, MAX_DESCRIPTION_LENGTH),
    };
  }

  private writeAllToStorage(tasks: Task[]): void {
    safeStorageSet(this.key, JSON.stringify(tasks));
  }

  getAll(): Task[] {
    return this.readAllFromStorage().filter((t) => !t.isTrashed);
  }

  getTrashedTasks(): Task[] {
    return this.readAllFromStorage().filter((t) => !!t.isTrashed);
  }

  add(task: Task): void {
    const tasks = this.readAllFromStorage();
    tasks.push(this.sanitizeTask(task));
    this.writeAllToStorage(tasks);
  }

  update(updated: Task): void {
    const sanitized = this.sanitizeTask(updated);
    const tasks = this.readAllFromStorage().map((t) => (t.id === sanitized.id ? sanitized : t));
    this.writeAllToStorage(tasks);
  }

  delete(id: string): void {
    this.hardDelete(id);
  }

  moveToTrash(task: Task): void {
    task.isTrashed = true;
    this.update(task);
  }

  hardDelete(id: string): void {
    const tasks = this.readAllFromStorage().filter((t) => t.id !== id);
    this.writeAllToStorage(tasks);
  }

  emptyTrash(): void {
    const tasks = this.readAllFromStorage().filter((t) => !t.isTrashed);
    this.writeAllToStorage(tasks);
  }

  reassignCategory(oldCategoryId: string, fallbackCategoryId: string): void {
    const tasks = this.readAllFromStorage().map((t) => {
      if (t.categoryId === oldCategoryId) {
        t.categoryId = fallbackCategoryId;
      }
      return t;
    });
    this.writeAllToStorage(tasks);
  }

  reassignPriority(oldPriorityId: string, fallbackPriorityId: string): void {
    const tasks = this.readAllFromStorage().map((t) => {
      if (t.priorityId === oldPriorityId) {
        t.priorityId = fallbackPriorityId;
      }
      return t;
    });
    this.writeAllToStorage(tasks);
  }

  isCategoryInUse(categoryId: string): boolean {
    return this.readAllFromStorage().some((t) => t.categoryId === categoryId);
  }

  isPriorityInUse(priorityId: string): boolean {
    return this.readAllFromStorage().some((t) => t.priorityId === priorityId);
  }
}
