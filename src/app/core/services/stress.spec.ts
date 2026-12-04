import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TaskService, SCHEMA_VERSION_KEY } from './task.service';
import { CategoryService } from './category.service';
import { PriorityService } from './priority.service';
import { HabitService } from './habit.service';
import { FrequencyService } from './frequency.service';
import { BackupService } from './backup.service';
import { CompletionService } from './completion.service';
import { GoalService } from './goal.service';
import { PaginationService } from './pagination.service';
import { TasksComponent } from '../../features/tasks/tasks';
import { HabitsComponent } from '../../features/habits/habits';
import { GoalsComponent } from '../../features/goals/goals';
import { TrashComponent } from '../../features/trash/trash';
import { DashboardComponent } from '../../features/dashboard/dashboard';
import { Habit } from '../models/habit.model';
import { Task } from '../models/task.model';
import { Goal } from '../models/goal.model';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_STATUS_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
} from '../../shared/utils/text-limits';
import { toLocalDateString } from '../../shared/utils/date.utils';

describe('Application Stress & Load Tests', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('Stress 1: should migrate 2,000 legacy tasks to schemaVersion 2 with zero data loss', () => {
    const legacyTasks = Array.from({ length: 2000 }, (_, i) => ({
      id: `legacy-${i}`,
      title: `Görev ${i}`,
      description: `Açıklama metni ${i}`,
      status: i % 4 === 0 ? 'done' : i % 3 === 0 ? 'doing' : 'todo',
      priority: i % 3 === 0 ? 'high' : i % 2 === 0 ? 'medium' : 'low',
      dueDate: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      category: i % 5 === 0 ? 'iş' : i % 4 === 0 ? 'okul' : 'kişisel',
      isTrashed: i >= 1500,
      completedAt: i % 4 === 0 ? '21.11.2026 10:15:00' : undefined,
    }));
    localStorage.setItem('tasks', JSON.stringify(legacyTasks));

    const start = performance.now();
    const categoryService = new CategoryService();
    const priorityService = new PriorityService();
    const taskService = new TaskService(categoryService, priorityService);
    const elapsedMs = performance.now() - start;

    console.info(`[STRESS 1] 2,000 legacy task migration: ${elapsedMs.toFixed(1)} ms`);

    expect(localStorage.getItem(SCHEMA_VERSION_KEY)).toBe('2');
    expect(taskService.getAll().length).toBe(1500);
    expect(taskService.getTrashedTasks().length).toBe(500);
    expect(taskService.getAll().every((t) => !!t.categoryId && !!t.priorityId)).toBe(true);
    expect(elapsedMs).toBeLessThan(2000);
  });

  it('Stress 2: should compute getRate and getStreak across 300 habits (18,000 timestamps)', () => {
    const frequencyService = new FrequencyService();
    const habitService = new HabitService(frequencyService);
    const now = new Date(2026, 11, 4, 14, 0, 0);

    const sixtyDays = Array.from({ length: 60 }, (_, dayOffset) =>
      new Date(now.getTime() - dayOffset * 24 * 60 * 60 * 1000).toISOString(),
    );

    const habits: Habit[] = Array.from({ length: 300 }, (_, i) => ({
      id: `habit-${i}`,
      name: `Alışkanlık ${i}`,
      frequency: i % 5 === 0 ? 'weekly' : 'daily',
      targetPerPeriod: 1,
      completedDates: sixtyDays,
    }));

    const start = performance.now();
    let totalRate = 0;
    let minStreak = Infinity;
    for (const h of habits) {
      totalRate += habitService.getRate(h);
      const streak = habitService.getStreak(h, now);
      if (streak < minStreak) minStreak = streak;
    }
    const elapsedMs = performance.now() - start;

    console.info(
      `[STRESS 2] 300 habits x 60 dates (18,000 records) rate+streak: ${elapsedMs.toFixed(1)} ms`,
    );

    expect(totalRate / habits.length).toBeGreaterThanOrEqual(95);
    expect(minStreak).toBeGreaterThanOrEqual(8);
    expect(elapsedMs).toBeLessThan(2000);
  });

  it('Stress 3: should export and re-import 1,400 combined records via BackupService', () => {
    TestBed.configureTestingModule({});
    const backupService = TestBed.inject(BackupService);

    const tasks: Task[] = Array.from({ length: 1000 }, (_, i) => ({
      id: `t-${i}`,
      title: `Yedek Görev ${i}`,
      description: `Detay ${i}`,
      status: i % 3 === 0 ? 'done' : 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-12-15',
      categoryId: 'cat-1',
    }));
    const habits: Habit[] = Array.from({ length: 200 }, (_, i) => ({
      id: `h-${i}`,
      name: `Alışkanlık ${i}`,
      frequency: 'daily',
      completedDates: [new Date().toISOString()],
    }));
    const goals: Goal[] = Array.from({ length: 200 }, (_, i) => ({
      id: `g-${i}`,
      title: `Hedef ${i}`,
      targetDate: '2026-12-31',
      progress: i % 101,
      isCompleted: i % 101 === 100,
    }));

    localStorage.setItem('tasks', JSON.stringify(tasks));
    localStorage.setItem('habits', JSON.stringify(habits));
    localStorage.setItem('goals', JSON.stringify(goals));

    const start = performance.now();
    const serialized = backupService.serializeBackup();
    localStorage.clear();
    const res = backupService.importBackup(serialized);
    const elapsedMs = performance.now() - start;

    console.info(
      `[STRESS 3] 1,400 records JSON export+import (${(serialized.length / 1024).toFixed(1)} kB): ${elapsedMs.toFixed(1)} ms`,
    );

    expect(res.ok).toBe(true);
    expect(JSON.parse(localStorage.getItem('tasks') || '[]').length).toBe(1000);
    expect(JSON.parse(localStorage.getItem('habits') || '[]').length).toBe(200);
    expect(JSON.parse(localStorage.getItem('goals') || '[]').length).toBe(200);
    expect(elapsedMs).toBeLessThan(1500);
  });

  it('Stress 4: should handle 500 concurrent CompletionService timers with 50% undo storm', () => {
    vi.useFakeTimers();
    try {
      const completionService = new CompletionService();
      let finalizedCount = 0;
      let canceledCount = 0;

      const start = performance.now();
      for (let i = 0; i < 500; i++) {
        completionService.schedule(
          `item-${i}`,
          () => finalizedCount++,
          () => canceledCount++,
        );
      }

      vi.advanceTimersByTime(2000);
      for (let i = 0; i < 250; i++) {
        completionService.cancel(`item-${i}`);
      }

      vi.advanceTimersByTime(2000);
      const elapsedMs = performance.now() - start;

      console.info(`[STRESS 4] 500 concurrent timers + 250 undos: ${elapsedMs.toFixed(1)} ms`);

      expect(finalizedCount).toBe(250);
      expect(canceledCount).toBe(250);
      expect(completionService.isPending('item-499')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('Stress 5: should filter, sort, and paginate 2,000 tasks in TasksComponent rapidly', async () => {
    const tasks: Task[] = Array.from({ length: 2000 }, (_, i) => ({
      id: `ui-t-${i}`,
      title: i % 10 === 0 ? `istanbul raporu ${i}` : `Görev kaydı ${i}`,
      description: `Özet açıklama ${i}`,
      status: i % 5 === 0 ? 'doing' : 'todo',
      priorityId: i % 3 === 0 ? 'pri-3' : i % 2 === 0 ? 'pri-2' : 'pri-1',
      dueDate: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      categoryId: `cat-${(i % 5) + 1}`,
    }));
    localStorage.setItem('tasks', JSON.stringify(tasks));

    await TestBed.configureTestingModule({
      imports: [TasksComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(TasksComponent);
    const component = fixture.componentInstance;

    const start = performance.now();
    fixture.detectChanges();

    component.searchTerm = 'İSTANBUL';
    component.applyFilters();
    const turkishMatches = component.filtered.length;

    component.searchTerm = '';
    for (const sort of ['dueDate', 'priority', 'status']) {
      component.sortBy = sort;
      component.applyFilters();
      component.changePage(5);
    }
    const elapsedMs = performance.now() - start;

    console.info(
      `[STRESS 5] 2,000 tasks UI load + Turkish search + 3 sorts + pagination: ${elapsedMs.toFixed(1)} ms`,
    );

    expect(turkishMatches).toBe(200);
    expect(component.totalPages).toBe(200);
    expect(component.pagedTasks.length).toBe(10);
    expect(elapsedMs).toBeLessThan(2000);
  });

  it('Stress 6: should clamp 100,000-char unbroken strings & fuzz payloads across Tasks, Habits, and Goals', () => {
    TestBed.configureTestingModule({});
    const taskService = TestBed.inject(TaskService);
    const habitService = TestBed.inject(HabitService);
    const goalService = TestBed.inject(GoalService);

    const payloads = [
      'A'.repeat(100_000),
      '<script>alert("xss")</script>' + 'İıŞşĞğÜüÖöÇç'.repeat(5000),
      '\u202E' + 'Z'.repeat(50_000),
      '   ' + 'M'.repeat(20_000) + '   ',
    ];

    const start = performance.now();
    payloads.forEach((p, idx) => {
      taskService.add({
        id: `fuzz-t-${idx}`,
        title: p,
        description: p,
        status: 'todo',
        priorityId: 'pri-1',
        categoryId: 'cat-1',
        dueDate: '2026-12-20',
      });
      habitService.add({
        id: `fuzz-h-${idx}`,
        name: p,
        frequency: 'daily',
        targetPerPeriod: 1,
        completedDates: [],
      });
      goalService.add({
        id: `fuzz-g-${idx}`,
        title: p,
        targetDate: '2026-12-31',
        progress: 50,
        isCompleted: false,
        statusNote: p,
      });
    });
    const elapsedMs = performance.now() - start;

    console.info(
      `[STRESS 6] 100k-char & fuzz storm (Tasks/Habits/Goals): ${elapsedMs.toFixed(1)} ms`,
    );

    expect(taskService.getAll().every((t) => t.title.length <= MAX_TITLE_LENGTH)).toBe(true);
    expect(taskService.getAll().every((t) => t.description.length <= MAX_DESCRIPTION_LENGTH)).toBe(
      true,
    );
    expect(habitService.getAll().every((h) => h.name.length <= MAX_TITLE_LENGTH)).toBe(true);
    expect(goalService.getAll().every((g) => g.title.length <= MAX_TITLE_LENGTH)).toBe(true);
    expect(
      goalService.getAll().every((g) => (g.statusNote || '').length <= MAX_STATUS_NOTE_LENGTH),
    ).toBe(true);
    expect(elapsedMs).toBeLessThan(1000);
  });

  it('Stress 7: should thrash dynamic pageSize (5/10/20/50) across Tasks, Upcoming, Habits, Goals, Trash, and Dashboard', async () => {
    const today = toLocalDateString();
    const tasks: Task[] = Array.from({ length: 1500 }, (_, i) => ({
      id: `thrash-t-${i}`,
      title: `Görev ${i}`,
      description: `Detay ${i}`,
      status: i % 5 === 0 ? 'done' : 'todo',
      priorityId: 'pri-2',
      categoryId: 'cat-1',
      dueDate: i < 400 ? today : '2026-12-25',
      isTrashed: i >= 1200,
      completedAt: i % 5 === 0 ? new Date().toISOString() : undefined,
    }));
    const habits: Habit[] = Array.from({ length: 250 }, (_, i) => ({
      id: `thrash-h-${i}`,
      name: `Alışkanlık ${i}`,
      frequency: 'daily',
      targetPerPeriod: 1,
      completedDates: [],
    }));
    const goals: Goal[] = Array.from({ length: 250 }, (_, i) => ({
      id: `thrash-g-${i}`,
      title: `Hedef ${i}`,
      targetDate: '2026-12-31',
      progress: i % 100,
      isCompleted: false,
      statusNote: `Not ${i}`,
    }));

    localStorage.setItem('tasks', JSON.stringify(tasks));
    localStorage.setItem('habits', JSON.stringify(habits));
    localStorage.setItem('goals', JSON.stringify(goals));

    await TestBed.configureTestingModule({
      imports: [
        TasksComponent,
        HabitsComponent,
        GoalsComponent,
        TrashComponent,
        DashboardComponent,
      ],
    }).compileComponents();

    const start = performance.now();
    const tasksFix = TestBed.createComponent(TasksComponent);
    const habitsFix = TestBed.createComponent(HabitsComponent);
    const goalsFix = TestBed.createComponent(GoalsComponent);
    const trashFix = TestBed.createComponent(TrashComponent);
    const dashFix = TestBed.createComponent(DashboardComponent);

    tasksFix.detectChanges();
    habitsFix.detectChanges();
    goalsFix.detectChanges();
    trashFix.detectChanges();
    dashFix.detectChanges();

    for (const size of [5, 50, 20, 5, 10]) {
      tasksFix.componentInstance.onPageSizeChange(size);
      habitsFix.componentInstance.onPageSizeChange(size);
      goalsFix.componentInstance.onPageSizeChange(size);
      trashFix.componentInstance.onPageSizeChange(size);
      dashFix.componentInstance.onPageSizeChange(size);

      expect(tasksFix.componentInstance.pagedTasks.length).toBeLessThanOrEqual(size);
      expect(tasksFix.componentInstance.pagedUpcomingTasks.length).toBeLessThanOrEqual(size);
      expect(habitsFix.componentInstance.pagedHabits.length).toBeLessThanOrEqual(size);
      expect(goalsFix.componentInstance.pagedGoals.length).toBeLessThanOrEqual(size);
      expect(trashFix.componentInstance.pagedTrashedTasks().length).toBeLessThanOrEqual(size);
      expect(dashFix.componentInstance.pagedDashboardTasks.length).toBeLessThanOrEqual(size);
      expect(dashFix.componentInstance.pagedDashboardHabits.length).toBeLessThanOrEqual(size);
      expect(dashFix.componentInstance.pagedDashboardGoals.length).toBeLessThanOrEqual(size);
    }
    const elapsedMs = performance.now() - start;

    console.info(
      `[STRESS 7] Dynamic pageSize thrash across 5 views (2,000 total records): ${elapsedMs.toFixed(1)} ms`,
    );
    expect(elapsedMs).toBeLessThan(3000);
  });

  it('Stress 8: should survive invalid pageSize, malformed JSON import, and QuotaExceededError', () => {
    TestBed.configureTestingModule({});
    const paginationService = TestBed.inject(PaginationService);
    const backupService = TestBed.inject(BackupService);
    const taskService = TestBed.inject(TaskService);

    localStorage.setItem('pageSize', 'not-a-number');
    expect(paginationService.setPageSize(-999)).toBe(10);

    // Seed 1 valid task, then attempt malformed backup import -> original data must survive
    taskService.add({
      id: 'safe-1',
      title: 'Korunacak Görev',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      categoryId: 'cat-1',
      dueDate: '',
    });
    const badRes = backupService.importBackup('{corrupted-json');
    expect(badRes.ok).toBe(false);
    expect(taskService.getAll().some((t) => t.id === 'safe-1')).toBe(true);

    // Simulate QuotaExceededError on setItem
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });
    expect(() =>
      taskService.add({
        id: 'quota-1',
        title: 'Quota Test',
        description: '',
        status: 'todo',
        priorityId: 'pri-1',
        categoryId: 'cat-1',
        dueDate: '',
      }),
    ).not.toThrow();
    vi.restoreAllMocks();
  });
});
