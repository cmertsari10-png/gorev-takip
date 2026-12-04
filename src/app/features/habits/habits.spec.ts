import { TestBed, ComponentFixture } from '@angular/core/testing';
import { vi } from 'vitest';
import { HabitsComponent } from './habits';
import { HabitService } from '../../core/services/habit.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { Habit } from '../../core/models/habit.model';

describe('HabitsComponent', () => {
  let component: HabitsComponent;
  let fixture: ComponentFixture<HabitsComponent>;
  let habitService: HabitService;
  let frequencyService: FrequencyService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [HabitsComponent],
      providers: [HabitService, FrequencyService],
    }).compileComponents();

    fixture = TestBed.createComponent(HabitsComponent);
    component = fixture.componentInstance;
    habitService = TestBed.inject(HabitService);
    frequencyService = TestBed.inject(FrequencyService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create HabitsComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should calculate getRate correctly for different frequencies', () => {
    const recentIso = new Date().toISOString();
    // 1. Daily frequency (daysInterval = 1, expectedPerMonth = 30)
    // 15 completions should yield Math.min(100, Math.round((15/30)*100)) = 50%
    const habitDaily: Habit = {
      id: 'habit-1',
      name: 'Exercise daily',
      frequency: 'daily',
      completedDates: Array(15).fill(recentIso),
    };

    // 2. Weekly frequency (daysInterval = 7, expectedPerMonth = 4.285)
    // 3 completions should yield Math.min(100, Math.round((3 / (30/7)) * 100)) = 70%
    const habitWeekly: Habit = {
      id: 'habit-2',
      name: 'Read weekly',
      frequency: 'weekly',
      completedDates: Array(3).fill(recentIso),
    };

    // 3. Custom 2-week interval frequency (daysInterval = 14, expectedPerMonth = 2.14)
    // 2 completions should yield Math.min(100, Math.round((2 / (30/14)) * 100)) = 93%
    const habitCustom: Habit = {
      id: 'habit-3',
      name: 'Custom habit',
      frequency: 'custom-freq-id',
      completedDates: Array(2).fill(recentIso),
    };

    // Mock custom frequency in Service
    frequencyService.add({
      id: 'custom-freq-id',
      name: '2 Haftada 1',
      daysInterval: 14,
    });
    component.ngOnInit(); // reload frequencies list

    expect(component.getRate(habitDaily)).toBe(50);
    expect(component.getRate(habitWeekly)).toBe(70);
    expect(component.getRate(habitCustom)).toBe(93);
  });

  it('should format frequency name correctly', () => {
    frequencyService.add({
      id: 'custom-freq-id',
      name: '2 Haftada 1',
      daysInterval: 14,
    });
    component.ngOnInit();

    expect(component.getFrequencyName('daily')).toBe('Günlük');
    expect(component.getFrequencyName('weekly')).toBe('Haftalık');
    expect(component.getFrequencyName('custom-freq-id')).toBe('2 Haftada 1');
    expect(component.getFrequencyName('nonexistent')).toBe('Günlük'); // fallback
  });

  it('should add habit with selected frequency', () => {
    component.newHabit = {
      name: 'New Habit Test',
      frequency: 'weekly',
    };
    component.addHabit();

    const habits = habitService.getAll();
    expect(habits.length).toBe(1);
    expect(habits[0].name).toBe('New Habit Test');
    expect(habits[0].frequency).toBe('weekly');
  });

  it('should correctly calculate current period completions for daily habit', () => {
    const habitDaily: Habit = {
      id: 'habit-d',
      name: 'Water',
      frequency: 'daily',
      targetPerPeriod: 3,
      completedDates: [
        new Date().toISOString(), // today
        new Date(Date.now() - 2 * 60 * 1000).toISOString(), // today (2m ago)
        new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString(), // yesterday (25h ago)
      ],
    };
    expect(component.getCurrentPeriodCompletions(habitDaily)).toBe(2);
  });

  it('should correctly calculate current period completions for weekly habit', () => {
    const habitWeekly: Habit = {
      id: 'habit-w',
      name: 'Gym',
      frequency: 'weekly',
      targetPerPeriod: 3,
      completedDates: [
        new Date().toISOString(), // today
        new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
        new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), // 8 days ago
      ],
    };
    expect(component.getCurrentPeriodCompletions(habitWeekly)).toBe(2);
  });

  it('should determine isPeriodCompleted and getPeriodPercent correctly', () => {
    const habit: Habit = {
      id: 'habit-p',
      name: 'Read',
      frequency: 'daily',
      targetPerPeriod: 2,
      completedDates: [new Date().toISOString()],
    };
    expect(component.isPeriodCompleted(habit)).toBe(false);
    expect(component.getPeriodPercent(habit)).toBe(50);

    habit.completedDates.push(new Date().toISOString());
    expect(component.isPeriodCompleted(habit)).toBe(true);
    expect(component.getPeriodPercent(habit)).toBe(100);
  });

  it('should markDone only if period is not completed', () => {
    vi.useFakeTimers();
    try {
      const habit: Habit = {
        id: 'habit-md',
        name: 'Write',
        frequency: 'daily',
        targetPerPeriod: 1,
        completedDates: [],
      };
      habitService.add(habit);
      component.ngOnInit();

      const loaded = component.habits.find((h) => h.id === 'habit-md')!;
      component.markDone(loaded);
      expect(component.completionService.isPending('habit-md')).toBe(true);
      vi.advanceTimersByTime(4000);
      expect(habitService.getAll()[0].completedDates.length).toBe(1);

      // Should not allow marking done again since target is 1 and it's already completed
      const reloaded = component.habits.find((h) => h.id === 'habit-md')!;
      component.markDone(reloaded);
      vi.advanceTimersByTime(4000);
      expect(habitService.getAll()[0].completedDates.length).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should calculate getRate with targetPerPeriod correctly', () => {
    const habitDaily: Habit = {
      id: 'habit-r',
      name: 'Drink',
      frequency: 'daily',
      targetPerPeriod: 2, // 2 times per day -> expected 60 completions per month
      completedDates: Array(30).fill(new Date().toISOString()),
    };
    // 30 completions / 60 expected = 50%
    expect(component.getRate(habitDaily)).toBe(50);
  });

  it('should handle edit modal open, save, and close flows', () => {
    const habit: Habit = {
      id: 'h-edit',
      name: 'Old Name',
      frequency: 'daily',
      targetPerPeriod: 1,
      completedDates: [],
    };
    habitService.add(habit);
    component.ngOnInit();

    const loaded = component.habits.find((h) => h.id === 'h-edit')!;

    // 1. Open Modal
    component.openEditModal(loaded);
    expect(component.editingHabit).not.toBeNull();
    expect(component.editingHabit!.name).toBe('Old Name');

    // Make edit
    component.editingHabit!.name = 'New Name';

    // 2. Cancel Modal
    component.closeHabitModal();
    expect(component.editingHabit).toBeNull();
    expect(habitService.getAll().find((h) => h.id === 'h-edit')!.name).toBe('Old Name');

    // 3. Open and Save Modal
    component.openEditModal(loaded);
    component.editingHabit!.name = 'New Name Updated';
    component.editingHabit!.targetPerPeriod = 3;
    component.saveHabitEdit();

    expect(component.editingHabit).toBeNull();
    const updated = habitService.getAll().find((h) => h.id === 'h-edit')!;
    expect(updated.name).toBe('New Name Updated');
    expect(updated.targetPerPeriod).toBe(3);
  });

  it('should paginate habits list correctly', () => {
    // Add 12 habits
    for (let i = 1; i <= 12; i++) {
      habitService.add({
        id: `h-pag-${i}`,
        name: `Habit ${i}`,
        frequency: 'daily',
        targetPerPeriod: 1,
        completedDates: [],
      });
    }
    component.ngOnInit(); // triggers updatePagination

    expect(component.habits.length).toBe(12);
    expect(component.pagedHabits.length).toBe(10); // page 1 has 10 items
    expect(component.currentPage).toBe(1);
    expect(component.totalPages).toBe(2);

    // Change to page 2
    component.changePage(1);
    expect(component.currentPage).toBe(2);
    expect(component.pagedHabits.length).toBe(2); // page 2 has 2 items

    // Delete one habit and reload
    component.deleteHabit('h-pag-1');
    expect(component.habits.length).toBe(11);
    expect(component.pagedHabits.length).toBe(1); // page 2 now has 1 item
  });

  it('should trigger delete confirmation flow for habits', () => {
    const habit: Habit = {
      id: 'h-del-flow',
      name: 'Drink Coffee',
      frequency: 'daily',
      targetPerPeriod: 1,
      completedDates: [],
    };
    habitService.add(habit);
    component.ngOnInit();

    expect(component.habits.some((h) => h.id === 'h-del-flow')).toBe(true);
    expect(component.habitToDelete).toBeNull();

    // Trigger requestDeleteHabit
    component.requestDeleteHabit(habit);
    expect(component.habitToDelete).toEqual(habit);

    // Cancel deletion
    component.cancelDeleteHabit();
    expect(component.habitToDelete).toBeNull();
    expect(component.habits.some((h) => h.id === 'h-del-flow')).toBe(true);

    // Trigger delete again
    component.requestDeleteHabit(habit);
    expect(component.habitToDelete).toEqual(habit);

    // Confirm deletion
    component.confirmDeleteHabit();
    expect(component.habitToDelete).toBeNull();
    expect(component.habits.some((h) => h.id === 'h-del-flow')).toBe(false);
  });

  it('should filter habits by search term and frequency', () => {
    const habit1: Habit = {
      id: 'h-fl-1',
      name: 'Read Book',
      frequency: 'daily',
      targetPerPeriod: 1,
      completedDates: [],
    };
    const habit2: Habit = {
      id: 'h-fl-2',
      name: 'Go Gym',
      frequency: 'weekly',
      targetPerPeriod: 2,
      completedDates: [],
    };
    habitService.add(habit1);
    habitService.add(habit2);
    component.ngOnInit();

    // Filter by search term
    component.searchTerm = 'Gym';
    component.applyFilters();
    expect(component.filteredHabits.length).toBe(1);
    expect(component.filteredHabits[0].name).toBe('Go Gym');

    // Filter by frequency
    component.searchTerm = '';
    component.filterFrequency = 'daily';
    component.applyFilters();
    expect(component.filteredHabits.every((h) => h.frequency === 'daily')).toBe(true);
  });
});
