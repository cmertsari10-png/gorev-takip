import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import {
  clampText,
  MAX_DESCRIPTION_LENGTH,
  MAX_STATUS_NOTE_LENGTH,
  MAX_TITLE_LENGTH,
  safeStorageSet,
} from './text-limits';
import { TaskService } from '../../core/services/task.service';
import { HabitService } from '../../core/services/habit.service';
import { GoalService } from '../../core/services/goal.service';

describe('Text Limits & Extreme Long Input Guards', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should clamp 50,000-char unbroken strings cleanly', () => {
    const huge = '  ' + 'A'.repeat(50_000) + '  ';
    expect(clampText(huge, MAX_TITLE_LENGTH).length).toBe(MAX_TITLE_LENGTH);
    expect(clampText(huge, MAX_DESCRIPTION_LENGTH).length).toBe(MAX_DESCRIPTION_LENGTH);
    expect(clampText(null, 50)).toBe('');
    expect(clampText(undefined, 50)).toBe('');
  });

  it('should catch QuotaExceededError in safeStorageSet without crashing', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    expect(() => safeStorageSet('tasks', 'x'.repeat(10_000))).not.toThrow();
    expect(safeStorageSet('tasks', 'x'.repeat(10_000))).toBe(false);
    expect(consoleSpy).toHaveBeenCalled();
  });

  it('should clamp extreme long text in TaskService, HabitService, and GoalService on add and update', () => {
    const taskService = TestBed.inject(TaskService);
    const habitService = TestBed.inject(HabitService);
    const goalService = TestBed.inject(GoalService);

    const hugeUnbroken = 'X'.repeat(50_000);

    taskService.add({
      id: 'long-task-1',
      title: hugeUnbroken,
      description: hugeUnbroken,
      status: 'todo',
      priorityId: 'pri-1',
      categoryId: 'cat-1',
      dueDate: '',
    });
    const savedTask = taskService.getAll().find((t) => t.id === 'long-task-1')!;
    expect(savedTask.title.length).toBe(MAX_TITLE_LENGTH);
    expect(savedTask.description.length).toBe(MAX_DESCRIPTION_LENGTH);

    habitService.add({
      id: 'long-habit-1',
      name: hugeUnbroken,
      frequency: 'freq-1',
      targetPerPeriod: 1,
      completedDates: [],
    });
    const savedHabit = habitService.getAll().find((h) => h.id === 'long-habit-1')!;
    expect(savedHabit.name.length).toBe(MAX_TITLE_LENGTH);

    goalService.add({
      id: 'long-goal-1',
      title: hugeUnbroken,
      targetDate: '',
      progress: 0,
      isCompleted: false,
      statusNote: hugeUnbroken,
    });
    const savedGoal = goalService.getAll().find((g) => g.id === 'long-goal-1')!;
    expect(savedGoal.title.length).toBe(MAX_TITLE_LENGTH);
    expect(savedGoal.statusNote?.length).toBe(MAX_STATUS_NOTE_LENGTH);

    // Also verify update clamps
    goalService.update({ ...savedGoal, title: 'Y'.repeat(10_000), statusNote: 'Z'.repeat(10_000) });
    const updatedGoal = goalService.getAll().find((g) => g.id === 'long-goal-1')!;
    expect(updatedGoal.title.length).toBe(MAX_TITLE_LENGTH);
    expect(updatedGoal.statusNote?.length).toBe(MAX_STATUS_NOTE_LENGTH);
  });

  it('should not crash TaskService, HabitService, or GoalService if localStorage throws QuotaExceededError', () => {
    const taskService = TestBed.inject(TaskService);
    const habitService = TestBed.inject(HabitService);
    const goalService = TestBed.inject(GoalService);

    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    expect(() =>
      taskService.add({
        id: 'q-1',
        title: 'Test',
        description: '',
        status: 'todo',
        priorityId: 'pri-1',
        categoryId: 'cat-1',
        dueDate: '',
      }),
    ).not.toThrow();

    expect(() =>
      habitService.add({
        id: 'q-2',
        name: 'Test',
        frequency: 'freq-1',
        targetPerPeriod: 1,
        completedDates: [],
      }),
    ).not.toThrow();

    expect(() =>
      goalService.add({
        id: 'q-3',
        title: 'Test',
        targetDate: '',
        progress: 0,
        isCompleted: false,
        statusNote: '',
      }),
    ).not.toThrow();
  });
});
