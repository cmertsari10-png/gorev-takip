import { TestBed, ComponentFixture } from '@angular/core/testing';
import { CompletedTasksComponent } from './completed';
import { TaskService } from '../../core/services/task.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { GoalService } from '../../core/services/goal.service';
import { HabitService } from '../../core/services/habit.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { Task } from '../../core/models/task.model';

describe('CompletedTasksComponent', () => {
  let component: CompletedTasksComponent;
  let fixture: ComponentFixture<CompletedTasksComponent>;
  let taskService: TaskService;
  let goalService: GoalService;
  let habitService: HabitService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CompletedTasksComponent],
      providers: [
        TaskService,
        CategoryService,
        PriorityService,
        GoalService,
        HabitService,
        FrequencyService,
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CompletedTasksComponent);
    component = fixture.componentInstance;
    taskService = TestBed.inject(TaskService);
    goalService = TestBed.inject(GoalService);
    habitService = TestBed.inject(HabitService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create CompletedTasksComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should load only completed tasks', () => {
    const taskDone: Task = {
      id: 'task-done',
      title: 'Done Task',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
      completedAt: '24.10.2026 14:30:45',
    };
    const taskTodo: Task = {
      id: 'task-todo',
      title: 'Todo Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
    };

    taskService.add(taskDone);
    taskService.add(taskTodo);
    component.load();

    expect(component.completedTasks.length).toBe(1);
    expect(component.completedTasks[0].id).toBe('task-done');
  });

  it('should clear completedAt and remove from completed list when task is toggled back to todo', () => {
    const task: Task = {
      id: 'task-done',
      title: 'Done Task',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
      completedAt: '24.10.2026 14:30:45',
    };
    taskService.add(task);
    component.load();

    expect(component.completedTasks.length).toBe(1);

    component.toggleStatus(component.completedTasks[0]);

    const activeTasks = taskService.getAll();
    expect(activeTasks.length).toBe(1);
    expect(activeTasks[0].status).toBe('todo');
    expect(activeTasks[0].completedAt).toBeUndefined();

    expect(component.completedTasks.length).toBe(0);
  });

  it('should update task details and keep completedAt if status remains done', () => {
    const task: Task = {
      id: 'task-done',
      title: 'Done Task',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
      completedAt: '24.10.2026 14:30:45',
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = 'Updated Title';
    component.updateTask();

    expect(component.editingTask).toBeNull();
    const tasks = taskService.getAll();
    expect(tasks[0].title).toBe('Updated Title');
    expect(tasks[0].completedAt).toBe('24.10.2026 14:30:45');
  });

  it('should remove completedAt and remove from completed list when task is updated to todo status in edit modal', () => {
    const task: Task = {
      id: 'task-done',
      title: 'Done Task',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
      completedAt: '24.10.2026 14:30:45',
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.status = 'todo';
    component.updateTask();

    expect(component.completedTasks.length).toBe(0);
    const tasks = taskService.getAll();
    expect(tasks[0].status).toBe('todo');
    expect(tasks[0].completedAt).toBeUndefined();
  });

  it('should trigger date error modal and not update task on updateTask if badInput is true during edit', () => {
    const task: Task = {
      id: 'task-done',
      title: 'Done Task',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: '2026-06-25',
      categoryId: 'cat-3',
      completedAt: '24.10.2026 14:30:45',
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = 'Changed Title';
    component.updateTask(true);

    expect(component.showDateErrorModal).toBe(true);
    expect(component.editingTask).not.toBeNull();
    const tasks = taskService.getAll();
    expect(tasks[0].title).toBe('Done Task');
  });

  it('should load completed goals and completed habits', () => {
    // Add completed goal
    goalService.add({
      id: 'g1',
      title: 'Completed Goal',
      targetDate: '2026-10-10',
      isCompleted: true,
      statusNote: 'Done',
    });

    // Add active goal
    goalService.add({
      id: 'g2',
      title: 'Active Goal',
      targetDate: '2026-10-10',
      isCompleted: false,
    });

    // Add completed habit (which has completed period completions >= target)
    habitService.add({
      id: 'h1',
      name: 'Completed Habit',
      frequency: 'daily',
      targetPerPeriod: 1,
      completedDates: [new Date().toISOString()],
    });

    // Add active habit
    habitService.add({
      id: 'h2',
      name: 'Active Habit',
      frequency: 'daily',
      targetPerPeriod: 2,
      completedDates: [],
    });

    component.load();

    expect(component.completedGoals.length).toBe(1);
    expect(component.completedGoals[0].id).toBe('g1');

    expect(component.completedHabits.length).toBe(1);
    expect(component.completedHabits[0].id).toBe('h1');
  });

  it('should support independent pagination for completed goals and habits', () => {
    for (let i = 1; i <= 15; i++) {
      goalService.add({
        id: `g${i}`,
        title: `Goal ${i}`,
        targetDate: '2026-10-10',
        isCompleted: true,
      });
      habitService.add({
        id: `h${i}`,
        name: `Habit ${i}`,
        frequency: 'daily',
        targetPerPeriod: 1,
        completedDates: [new Date().toISOString()],
      });
    }

    component.load();

    expect(component.getGoalsTotalPages()).toBe(2);
    expect(component.getHabitsTotalPages()).toBe(2);

    expect(component.pagedCompletedGoals.length).toBe(10);
    expect(component.pagedCompletedHabits.length).toBe(10);

    component.changePage('goals', 1);
    expect(component.goalsPage).toBe(2);
    expect(component.pagedCompletedGoals.length).toBe(5);

    // habits page should remain 1
    expect(component.habitsPage).toBe(1);
    expect(component.pagedCompletedHabits.length).toBe(10);
  });

  it('should filter all lists by search term concurrently', () => {
    goalService.add({
      id: 'g1',
      title: 'Water plants',
      targetDate: '2026-10-10',
      isCompleted: true,
    });
    goalService.add({
      id: 'g2',
      title: 'Read book',
      targetDate: '2026-10-10',
      isCompleted: true,
    });

    habitService.add({
      id: 'h1',
      name: 'Read book daily',
      frequency: 'daily',
      targetPerPeriod: 1,
      completedDates: [new Date().toISOString()],
    });

    component.load();

    component.searchTerm = 'book';
    component.applyFilters();

    expect(component.filteredCompletedGoals.length).toBe(1);
    expect(component.filteredCompletedGoals[0].title).toBe('Read book');

    expect(component.filteredCompletedHabits.length).toBe(1);
    expect(component.filteredCompletedHabits[0].name).toBe('Read book daily');
  });

  it('should sort completed tasks chronologically with newest first across legacy and ISO formats', () => {
    taskService.add({
      id: 'older-dec-2025',
      title: 'Aralık 2025 Görevi',
      description: '',
      status: 'done',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
      completedAt: '30.12.2025 14:00:00',
    });
    taskService.add({
      id: 'newer-dec-2026-legacy',
      title: 'Aralık 2026 Eski Biçim',
      description: '',
      status: 'done',
      priorityId: 'pri-2',
      dueDate: '',
      categoryId: 'cat-1',
      completedAt: '05.12.2026 09:00:00',
    });
    taskService.add({
      id: 'newest-iso-2026',
      title: 'Aralık 2026 ISO Biçim',
      description: '',
      status: 'done',
      priorityId: 'pri-3',
      dueDate: '',
      categoryId: 'cat-1',
      completedAt: new Date(2026, 11, 20, 11, 30, 0).toISOString(),
    });

    component.load();

    expect(component.completedTasks.map((t) => t.id)).toEqual([
      'newest-iso-2026',
      'newer-dec-2026-legacy',
      'older-dec-2025',
    ]);
  });
});
