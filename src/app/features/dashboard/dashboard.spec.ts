import { TestBed, ComponentFixture } from '@angular/core/testing';
import { vi } from 'vitest';
import { DashboardComponent } from './dashboard';
import { TaskService } from '../../core/services/task.service';
import { HabitService } from '../../core/services/habit.service';
import { GoalService } from '../../core/services/goal.service';
import { Task } from '../../core/models/task.model';
import { toLocalDateString } from '../../shared/utils/date.utils';

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let fixture: ComponentFixture<DashboardComponent>;
  let taskService: TaskService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [DashboardComponent],
      providers: [TaskService, HabitService, GoalService],
    }).compileComponents();

    fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;
    taskService = TestBed.inject(TaskService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create DashboardComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should load incomplete tasks due today or in the past', () => {
    const now = new Date();
    const today = toLocalDateString(now);
    const yesterday = toLocalDateString(
      new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
    );
    const tomorrow = toLocalDateString(
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
    );

    const task1: Task = {
      id: '1',
      title: 'Due Yesterday',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: yesterday,
      categoryId: 'cat-1',
    };
    const task2: Task = {
      id: '2',
      title: 'Due Today',
      description: '',
      status: 'doing',
      priorityId: 'pri-3',
      dueDate: today,
      categoryId: 'cat-5',
    };
    const task3: Task = {
      id: '3',
      title: 'Due Tomorrow',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: tomorrow,
      categoryId: 'cat-2',
    };
    const task4: Task = {
      id: '4',
      title: 'Done Past Due',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: yesterday,
      categoryId: 'cat-3',
    };

    taskService.add(task1);
    taskService.add(task2);
    taskService.add(task3);
    taskService.add(task4);

    component.loadDashboardData();

    // todayTasks should contain 1 and 2, but not 3 (tomorrow) or 4 (done)
    expect(component.todayTasks.length).toBe(2);
    const ids = component.todayTasks.map((t) => t.id);
    expect(ids).toContain('1');
    expect(ids).toContain('2');
    expect(ids).not.toContain('3');
    expect(ids).not.toContain('4');
  });

  it('should toggle task status and reload dashboard stats/lists', () => {
    vi.useFakeTimers();
    try {
      const today = toLocalDateString();
      const task: Task = {
        id: '1',
        title: 'Task today',
        description: '',
        status: 'todo',
        priorityId: 'pri-2',
        dueDate: today,
        categoryId: 'cat-1',
      };
      taskService.add(task);
      component.loadDashboardData();

      expect(component.todayTasks.length).toBe(1);
      expect(component.doneTasks).toBe(0);

      // Toggle to completed -> wait 4s
      component.toggleTaskStatus(component.todayTasks[0]);
      expect(component.completionService.isPending('1')).toBe(true);
      vi.advanceTimersByTime(4000);

      // Check updated stats
      expect(component.todayTasks.length).toBe(0); // since it's completed now
      expect(component.doneTasks).toBe(1);
      expect(taskService.getAll()[0].status).toBe('done');
    } finally {
      vi.useRealTimers();
    }
  });

  it('should open confirmation modal and move task to trash only after confirm', () => {
    const today = toLocalDateString();
    const task: Task = {
      id: '1',
      title: 'Task today',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: today,
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.loadDashboardData();
    expect(component.todayTasks.length).toBe(1);

    component.triggerDelete(component.todayTasks[0]);
    expect(component.taskToDelete?.id).toBe('1');
    expect(component.todayTasks.length).toBe(1);
    expect(taskService.getTrashedTasks().length).toBe(0);

    component.confirmMoveToTrash();

    expect(component.taskToDelete).toBeNull();
    expect(component.todayTasks.length).toBe(0);
    expect(taskService.getTrashedTasks().length).toBe(1);
    expect(taskService.getTrashedTasks()[0].title).toBe('Task today');
  });

  it('should keep task active when delete confirmation modal is canceled', () => {
    const today = toLocalDateString();
    const task: Task = {
      id: '1',
      title: 'Task today',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: today,
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.loadDashboardData();

    component.triggerDelete(component.todayTasks[0]);
    component.cancelMoveToTrash();

    expect(component.taskToDelete).toBeNull();
    expect(component.todayTasks.length).toBe(1);
    expect(taskService.getTrashedTasks().length).toBe(0);
  });

  it('should set editingTask and update task on saveEdit', () => {
    const today = toLocalDateString();
    const task: Task = {
      id: '1',
      title: 'Original Title',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: today,
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.loadDashboardData();

    component.editTask(component.todayTasks[0]);
    expect(component.editingTask).toEqual(task);

    component.editingTask!.title = 'Updated Title';
    component.saveEdit();

    expect(component.editingTask).toBeNull();
    expect(taskService.getAll()[0].title).toBe('Updated Title');
  });

  it('should trigger date error modal and not update task on saveEdit if badInput is true', () => {
    const today = toLocalDateString();
    const task: Task = {
      id: '1',
      title: 'Original Title',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: today,
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.loadDashboardData();

    component.editTask(component.todayTasks[0]);
    component.editingTask!.title = 'Changed Title';
    component.saveEdit(true);

    expect(component.showDateErrorModal).toBe(true);
    expect(component.editingTask).not.toBeNull();
    expect(taskService.getAll()[0].title).toBe('Original Title');
  });

  it('should update goal completion status and reload dashboard', () => {
    vi.useFakeTimers();
    try {
      const goalService = TestBed.inject(GoalService);
      const goal = {
        id: 'g1',
        title: 'Run Marathon',
        targetDate: '2026-12-31',
        isCompleted: false,
        statusNote: 'Başlanacak',
      };
      goalService.add(goal);
      component.loadDashboardData();

      expect(component.avgGoalProgress).toBe(0);

      const loadedGoal = component.goals[0];
      loadedGoal.statusNote = 'Yapılıyor';
      component.updateGoal(loadedGoal);

      expect(component.avgGoalProgress).toBe(0);
      expect(goalService.getAll()[0].statusNote).toBe('Yapılıyor');

      component.markGoalCompleted(loadedGoal);
      vi.advanceTimersByTime(4000);
      expect(component.avgGoalProgress).toBe(100);
      expect(goalService.getAll()[0].isCompleted).toBe(true);
      expect(goalService.getAll()[0].statusNote).toBe('Yapılıyor');

      // Test default note when empty
      const goal2 = {
        id: 'g2',
        title: 'Goal without note',
        targetDate: '2026-12-31',
        isCompleted: false,
        statusNote: '',
      };
      goalService.add(goal2);
      component.loadDashboardData();
      const loadedGoal2 = component.goals.find((g) => g.id === 'g2')!;
      component.markGoalCompleted(loadedGoal2);
      vi.advanceTimersByTime(4000);
      expect(goalService.getAll().find((g) => g.id === 'g2')!.statusNote).toBe('Tamamlandı');
    } finally {
      vi.useRealTimers();
    }
  });

  it('should mark habit done and reload dashboard', () => {
    vi.useFakeTimers();
    try {
      const habitService = TestBed.inject(HabitService);
      const habit = {
        id: 'h1',
        name: 'Drink Water',
        frequency: 'daily',
        targetPerPeriod: 2,
        completedDates: [],
      };
      habitService.add(habit);
      component.loadDashboardData();

      expect(component.completedTodayHabits).toBe(0);
      expect(component.getCurrentPeriodCompletions(component.habits[0])).toBe(0);

      component.markHabitDone(component.habits[0]);
      vi.advanceTimersByTime(4000);
      expect(component.getCurrentPeriodCompletions(component.habits[0])).toBe(1);
      expect(component.completedTodayHabits).toBe(0);

      component.markHabitDone(component.habits[0]);
      vi.advanceTimersByTime(4000);
      expect(component.getCurrentPeriodCompletions(component.habits[0])).toBe(2);
      expect(component.completedTodayHabits).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should filter today completed tasks correctly', () => {
    const task1: Task = {
      id: 't1',
      title: 'Task Done Today',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: '2026-06-19',
      categoryId: 'cat-1',
      completedAt: new Date().toISOString(),
    };
    const task2: Task = {
      id: 't2',
      title: 'Task Done Yesterday',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: '2026-06-19',
      categoryId: 'cat-1',
      completedAt: '18.06.2025 10:00:00',
    };
    taskService.add(task1);
    taskService.add(task2);
    component.loadDashboardData();

    expect(component.todayCompletedTasks.length).toBe(1);
    expect(component.todayCompletedTasks[0].id).toBe('t1');
  });

  it('should handle habit edit modal flows in dashboard', () => {
    const habitService = TestBed.inject(HabitService);
    const habit = {
      id: 'h-dash-edit',
      name: 'Drink Soda',
      frequency: 'daily',
      targetPerPeriod: 1,
      completedDates: [],
    };
    habitService.add(habit);
    component.loadDashboardData();

    const loaded = component.habits.find((h) => h.id === 'h-dash-edit')!;

    // 1. Open
    component.openHabitEditModal(loaded);
    expect(component.editingHabit).not.toBeNull();
    expect(component.editingHabit!.name).toBe('Drink Soda');

    // Edit name
    component.editingHabit!.name = 'Drink Juice';

    // 2. Cancel
    component.closeHabitModal();
    expect(component.editingHabit).toBeNull();
    expect(habitService.getAll().find((h) => h.id === 'h-dash-edit')!.name).toBe('Drink Soda');

    // 3. Save
    component.openHabitEditModal(loaded);
    component.editingHabit!.name = 'Drink Water (Edited)';
    component.editingHabit!.targetPerPeriod = 4;
    component.saveHabitEdit();

    expect(component.editingHabit).toBeNull();
    const updated = habitService.getAll().find((h) => h.id === 'h-dash-edit')!;
    expect(updated.name).toBe('Drink Water (Edited)');
    expect(updated.targetPerPeriod).toBe(4);
  });

  it('should filter dashboard lists case-insensitively with Turkish characters', () => {
    const today = toLocalDateString();
    taskService.add({
      id: 't-tr-dash',
      title: 'istanbul raporu',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: today,
      categoryId: 'cat-1',
    });
    component.loadDashboardData();

    component.searchTerm = 'İSTANBUL';
    component.applyFilters();

    expect(component.filteredTodayTasks.length).toBe(1);
    expect(component.filteredTodayTasks[0].id).toBe('t-tr-dash');
  });
});
