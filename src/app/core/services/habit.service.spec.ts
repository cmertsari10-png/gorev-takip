import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { HabitService } from './habit.service';
import { Habit } from '../models/habit.model';

describe('HabitService', () => {
  let service: HabitService;
  const key = 'habits';

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(HabitService);
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should return empty array when localStorage is empty', () => {
    expect(service.getAll()).toEqual([]);
  });

  it('should add habit and save to localStorage', () => {
    const habit: Habit = {
      id: '1',
      name: 'Read Books',
      frequency: 'daily',
      completedDates: [],
    };

    service.add(habit);

    const habits = service.getAll();
    expect(habits.length).toBe(1);
    expect(habits[0]).toEqual(habit);

    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    expect(stored).toEqual([habit]);
  });

  it('should update habit in localStorage', () => {
    const habit: Habit = {
      id: '1',
      name: 'Read Books',
      frequency: 'daily',
      completedDates: [],
    };

    service.add(habit);

    const updated: Habit = { ...habit, completedDates: ['2026-06-18'] };
    service.update(updated);

    const habits = service.getAll();
    expect(habits[0].completedDates).toEqual(['2026-06-18']);
  });

  it('should delete habit from localStorage', () => {
    const habit1: Habit = {
      id: '1',
      name: 'Read Books',
      frequency: 'daily',
      completedDates: [],
    };
    const habit2: Habit = {
      id: '2',
      name: 'Drink Water',
      frequency: 'daily',
      completedDates: [],
    };

    service.add(habit1);
    service.add(habit2);

    service.delete('1');

    const habits = service.getAll();
    expect(habits.length).toBe(1);
    expect(habits[0].id).toBe('2');
  });

  it('should reset and count daily completions at local midnight rather than UTC midnight', () => {
    vi.useFakeTimers();
    try {
      // Local time: 22 Nov 2026 00:30:00 (in UTC+3 this is still 21 Nov 21:30 UTC)
      vi.setSystemTime(new Date(2026, 10, 22, 0, 30, 0));

      const completedYesterdayLate = new Date(2026, 10, 21, 23, 45, 0).toISOString();
      const completedTodayAfterMidnight = new Date(2026, 10, 22, 0, 15, 0).toISOString();

      const habit: Habit = {
        id: 'midnight-habit',
        name: 'Gece Okuması',
        frequency: 'daily',
        completedDates: [completedYesterdayLate, completedTodayAfterMidnight],
      };

      expect(service.getCurrentPeriodCompletions(habit)).toBe(1);
      expect(service.isPeriodCompleted(habit)).toBe(true);

      const onlyYesterdayHabit: Habit = {
        id: 'yesterday-only',
        name: 'Dün Yapılan',
        frequency: 'daily',
        completedDates: [completedYesterdayLate],
      };

      expect(service.getCurrentPeriodCompletions(onlyYesterdayHabit)).toBe(0);
      expect(service.isPeriodCompleted(onlyYesterdayHabit)).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should count only completions within the last 30 days in getRate', () => {
    vi.useFakeTimers();
    try {
      const now = new Date(2026, 10, 28, 12, 0, 0);
      vi.setSystemTime(now);

      const recentDates = Array.from({ length: 15 }, (_, i) =>
        new Date(now.getTime() - i * 24 * 60 * 60 * 1000).toISOString(),
      );
      const oldDates = Array.from({ length: 15 }, (_, i) =>
        new Date(now.getTime() - (35 + i) * 24 * 60 * 60 * 1000).toISOString(),
      );

      const habit: Habit = {
        id: 'rate-30d',
        name: 'Günlük Yürüyüş',
        frequency: 'daily',
        targetPerPeriod: 1,
        completedDates: [...recentDates, ...oldDates],
      };

      expect(service.getRate(habit)).toBe(50);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should calculate consecutive daily and multi-day streaks in getStreak', () => {
    vi.useFakeTimers();
    try {
      const now = new Date(2026, 11, 4, 14, 0, 0);
      vi.setSystemTime(now);

      const dailyHabit: Habit = {
        id: 'h-streak-daily',
        name: 'Günlük Seri',
        frequency: 'daily',
        targetPerPeriod: 1,
        completedDates: [
          new Date(2026, 11, 4, 9, 0, 0).toISOString(),
          new Date(2026, 11, 3, 18, 0, 0).toISOString(),
          new Date(2026, 11, 2, 11, 0, 0).toISOString(),
          new Date(2026, 10, 29, 10, 0, 0).toISOString(), // gap breaks streak
        ],
      };

      expect(service.getStreak(dailyHabit, now)).toBe(3);

      const weeklyHabit: Habit = {
        id: 'h-streak-weekly',
        name: 'Haftalık Seri',
        frequency: 'weekly',
        targetPerPeriod: 1,
        completedDates: [
          new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          new Date(now.getTime() - 9 * 24 * 60 * 60 * 1000).toISOString(),
        ],
      };

      expect(service.getStreak(weeklyHabit, now)).toBe(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
