import { Injectable } from '@angular/core';
import { Habit } from '../models/habit.model';
import { FrequencyService } from './frequency.service';
import { parseCompletedAt, toLocalDateString } from '../../shared/utils/date.utils';
import { clampText, MAX_TITLE_LENGTH, safeStorageSet } from '../../shared/utils/text-limits';

@Injectable({ providedIn: 'root' })
export class HabitService {
  private key = 'habits';

  constructor(private frequencyService: FrequencyService) {}

  private getSafeInterval(habit: Habit): number {
    const freq = this.frequencyService.getById(habit.frequency);
    const rawInterval = freq ? freq.daysInterval : habit.frequency === 'weekly' ? 7 : 1;
    return rawInterval > 0 ? rawInterval : 1;
  }

  private getSafeTarget(habit: Habit): number {
    return habit.targetPerPeriod && habit.targetPerPeriod > 0 ? habit.targetPerPeriod : 1;
  }

  getCurrentPeriodCompletions(habit: Habit): number {
    const interval = this.getSafeInterval(habit);
    const now = new Date();

    if (interval === 1) {
      const todayStr = toLocalDateString(now);
      return habit.completedDates.filter((d) => {
        const parsed = parseCompletedAt(d);
        if (parsed) {
          return toLocalDateString(parsed) === todayStr;
        }
        return d === todayStr;
      }).length;
    }

    const limitTime = now.getTime() - interval * 24 * 60 * 60 * 1000;
    return habit.completedDates.filter((d) => {
      const time = new Date(d).getTime();
      return !isNaN(time) && time >= limitTime;
    }).length;
  }

  isPeriodCompleted(habit: Habit): boolean {
    const target = this.getSafeTarget(habit);
    return this.getCurrentPeriodCompletions(habit) >= target;
  }

  getPeriodPercent(habit: Habit): number {
    const current = this.getCurrentPeriodCompletions(habit);
    const target = this.getSafeTarget(habit);
    return Math.min(100, Math.round((current / target) * 100));
  }

  getRate(habit: Habit): number {
    const interval = this.getSafeInterval(habit);
    const target = this.getSafeTarget(habit);
    const expectedPerMonth = (30 / interval) * target;
    const now = Date.now();
    const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
    const recentCompletions = habit.completedDates.filter((d) => {
      const parsed = parseCompletedAt(d);
      if (!parsed) return false;
      const time = parsed.getTime();
      return time >= thirtyDaysAgo && time <= now;
    }).length;
    return Math.min(100, Math.round((recentCompletions / expectedPerMonth) * 100));
  }

  getStreak(habit: Habit, now: Date = new Date()): number {
    if (!habit.completedDates || habit.completedDates.length === 0) return 0;

    const interval = this.getSafeInterval(habit);
    const target = this.getSafeTarget(habit);

    if (interval === 1) {
      const countsByDay = new Map<string, number>();
      for (const raw of habit.completedDates) {
        const parsed = parseCompletedAt(raw);
        const dayKey = parsed ? toLocalDateString(parsed) : raw;
        countsByDay.set(dayKey, (countsByDay.get(dayKey) || 0) + 1);
      }

      const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const todayKey = toLocalDateString(cursor);
      if ((countsByDay.get(todayKey) || 0) < target) {
        cursor.setDate(cursor.getDate() - 1);
      }

      let streak = 0;
      while ((countsByDay.get(toLocalDateString(cursor)) || 0) >= target) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      }
      return streak;
    }

    const windowMs = interval * 24 * 60 * 60 * 1000;
    const timestamps = habit.completedDates
      .map((d) => parseCompletedAt(d)?.getTime())
      .filter((t): t is number => typeof t === 'number' && !isNaN(t));

    let streak = 0;
    let windowEnd = now.getTime();
    const currentWindowCount = timestamps.filter(
      (t) => t > windowEnd - windowMs && t <= windowEnd,
    ).length;
    if (currentWindowCount < target) {
      windowEnd -= windowMs;
    }

    while (streak < 365) {
      const windowStart = windowEnd - windowMs;
      const count = timestamps.filter((t) => t > windowStart && t <= windowEnd).length;
      if (count >= target) {
        streak++;
        windowEnd = windowStart;
      } else {
        break;
      }
    }
    return streak;
  }

  getAll(): Habit[] {
    return JSON.parse(localStorage.getItem(this.key) || '[]');
  }

  private sanitizeHabit(habit: Habit): Habit {
    return {
      ...habit,
      name: clampText(habit.name, MAX_TITLE_LENGTH),
    };
  }

  add(habit: Habit): void {
    const habits = this.getAll();
    habits.push(this.sanitizeHabit(habit));
    safeStorageSet(this.key, JSON.stringify(habits));
  }

  update(updated: Habit): void {
    const sanitized = this.sanitizeHabit(updated);
    const habits = this.getAll().map((h) => (h.id === sanitized.id ? sanitized : h));
    safeStorageSet(this.key, JSON.stringify(habits));
  }

  delete(id: string): void {
    const habits = this.getAll().filter((h) => h.id !== id);
    safeStorageSet(this.key, JSON.stringify(habits));
  }

  isFrequencyInUse(frequencyId: string): boolean {
    return this.getAll().some((h) => h.frequency === frequencyId);
  }
}
