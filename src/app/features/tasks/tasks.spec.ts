import { TestBed, ComponentFixture } from '@angular/core/testing';
import { vi } from 'vitest';
import { TasksComponent } from './tasks';
import { TaskService } from '../../core/services/task.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { Task } from '../../core/models/task.model';
import { toLocalDateString } from '../../shared/utils/date.utils';

describe('TasksComponent', () => {
  let component: TasksComponent;
  let fixture: ComponentFixture<TasksComponent>;
  let taskService: TaskService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TasksComponent],
      providers: [TaskService, CategoryService, PriorityService],
    }).compileComponents();

    fixture = TestBed.createComponent(TasksComponent);
    component = fixture.componentInstance;
    taskService = TestBed.inject(TaskService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create TasksComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should read defaultPriority from localStorage on init', () => {
    localStorage.setItem('defaultPriority', 'Yüksek');
    component.resetNewTaskForm();
    expect(component.newTask.priorityId).toBe('pri-3');
  });

  it('should add a task and reload', () => {
    component.newTask = {
      title: 'New Task Title',
      description: 'New Task Desc',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
      priorityId: 'pri-2',
    };
    component.addTask();

    const tasks = taskService.getAll();
    expect(tasks.length).toBe(1);
    expect(tasks[0].title).toBe('New Task Title');
    expect(component.tasks.length).toBe(1);
  });

  it('should trigger date error modal and not add task if badInput is true', () => {
    component.newTask = {
      title: 'Bad Date Task',
      description: 'Desc',
      dueDate: '',
      categoryId: 'cat-1',
      priorityId: 'pri-2',
    };
    component.addTask(true);

    expect(component.showDateErrorModal).toBe(true);
    expect(taskService.getAll().length).toBe(0);
  });

  it('should truncate title to 80 chars and description to 300 chars when adding a task', () => {
    const longTitle = 'a'.repeat(100);
    const longDesc = 'b'.repeat(350);
    component.newTask = {
      title: longTitle,
      description: longDesc,
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
      priorityId: 'pri-2',
    };
    component.addTask();

    const tasks = taskService.getAll();
    expect(tasks.length).toBe(1);
    expect(tasks[0].title.length).toBe(80);
    expect(tasks[0].title).toBe('a'.repeat(80));
    expect(tasks[0].description.length).toBe(300);
    expect(tasks[0].description).toBe('b'.repeat(300));
  });

  it('should validate date correctly', () => {
    expect(component.minDate).toBe('2000-01-01');
    expect(component.maxDate).toBe('2099-12-31');
    expect(component.isValidDate('2026-06-25')).toBe(true);
    expect(component.isValidDate('2099-12-31')).toBe(true);
    expect(component.isValidDate('2000-01-01')).toBe(true);
    expect(component.isValidDate('1999-12-31')).toBe(false);
    expect(component.isValidDate('2100-01-01')).toBe(false);
    expect(component.isValidDate('20245-06-25')).toBe(false);
    expect(component.isValidDate('2026-02-30')).toBe(false);
    expect(component.isValidDate('')).toBe(false);
    expect(component.isValidDate(undefined)).toBe(false);

    const dateInput = fixture.nativeElement.querySelector('input[type="date"]') as HTMLInputElement;
    expect(dateInput.min).toBe(component.minDate);
    expect(dateInput.max).toBe(component.maxDate);
  });

  it('should not add task if dueDate is invalid', () => {
    component.newTask = {
      title: 'Invalid Date Task',
      dueDate: '20245-06-25',
    };
    component.addTask();

    expect(taskService.getAll().length).toBe(0);
  });

  it('should not update task if dueDate is invalid', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Original Title',
      description: 'Desc',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.dueDate = '20245-06-25';
    component.updateTask();

    expect(component.editingTask).not.toBeNull();
    const tasks = taskService.getAll();
    expect(tasks[0].dueDate).toBe('2026-06-25');
  });

  it('should enter edit mode when selectTaskForEdit is called', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Task to Edit',
      description: 'Description',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
    };
    component.selectTaskForEdit(task);

    expect(component.editingTask).toEqual(task);
  });

  it('should cancel edit mode when cancelEdit is called', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Task to Edit',
      description: 'Description',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
    };
    component.selectTaskForEdit(task);
    component.cancelEdit();

    expect(component.editingTask).toBeNull();
  });

  it('should trigger date error modal and not update task if badInput is true during edit', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Original Title',
      description: 'Desc',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = 'Changed Title';
    component.updateTask(true);

    expect(component.showDateErrorModal).toBe(true);
    expect(component.editingTask).not.toBeNull();
    const tasks = taskService.getAll();
    expect(tasks[0].title).toBe('Original Title');
  });

  it('should set completedAt timestamp when toggling task status to done, and clear it when toggling back', () => {
    vi.useFakeTimers();
    try {
      const task: Task = {
        id: 'task-1',
        title: 'Active Task',
        description: 'Description',
        status: 'todo',
        priorityId: 'pri-2',
        dueDate: '2026-06-25',
        categoryId: 'cat-1',
      };
      taskService.add(task);
      component.load();

      // Toggle to done (4s undo window)
      component.toggleStatus(component.tasks[0]);
      expect(component.completionService.isPending('task-1')).toBe(true);
      expect(taskService.getAll()[0].status).toBe('todo');

      // Undo before 4s
      vi.advanceTimersByTime(2000);
      component.cancelCompletion(component.tasks[0]);
      vi.advanceTimersByTime(4000);
      expect(taskService.getAll()[0].status).toBe('todo');

      // Complete and wait full 4s
      component.toggleStatus(component.tasks[0]);
      vi.advanceTimersByTime(4000);
      let tasks = taskService.getAll();
      expect(tasks[0].status).toBe('done');
      expect(tasks[0].completedAt).toBeDefined();

      // Toggle back to active (immediate)
      component.toggleStatus(tasks[0]);
      tasks = taskService.getAll();
      expect(tasks[0].status).toBe('todo');
      expect(tasks[0].completedAt).toBeUndefined();
    } finally {
      vi.useRealTimers();
    }
  });

  it('should update task in edit mode', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Original Title',
      description: 'Desc',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = 'Updated Title';
    component.updateTask();

    expect(component.editingTask).toBeNull();
    const tasks = taskService.getAll();
    expect(tasks[0].title).toBe('Updated Title');
  });

  it('should truncate title to 35 chars and description to 200 chars when updating a task', () => {
    const task: Task = {
      id: 'task-1',
      title: 'Original Title',
      description: 'Desc',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = 'a'.repeat(100);
    component.editingTask!.description = 'b'.repeat(350);
    component.updateTask();

    const tasks = taskService.getAll();
    expect(tasks[0].title.length).toBe(80);
    expect(tasks[0].title).toBe('a'.repeat(80));
    expect(tasks[0].description!.length).toBe(300);
    expect(tasks[0].description).toBe('b'.repeat(300));
  });

  it('should identify upcoming tasks correctly', () => {
    const today = toLocalDateString();
    const taskUpcoming: Task = {
      id: 'task-up',
      title: 'Upcoming Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: today,
      categoryId: 'cat-3',
    };
    const taskFar: Task = {
      id: 'task-far',
      title: 'Far Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '2026-12-31',
      categoryId: 'cat-1',
    };

    taskService.add(taskUpcoming);
    taskService.add(taskFar);
    component.load();

    expect(component.upcomingTasks.length).toBe(1);
    expect(component.upcomingTasks[0].id).toBe('task-up');
  });

  it('should filter and sort tasks correctly', () => {
    const task1: Task = {
      id: '1',
      title: 'A Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '2026-06-20',
      categoryId: 'cat-1',
    };
    const task2: Task = {
      id: '2',
      title: 'B Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-3',
      dueDate: '2026-06-18',
      categoryId: 'cat-2',
    };
    taskService.add(task1);
    taskService.add(task2);
    component.load();

    // Filter by Category
    component.filterCategory = 'cat-1';
    component.applyFilter();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].id).toBe('1');

    // Reset filter category and sort by Priority
    component.filterCategory = 'all';
    component.sortBy = 'priority';
    component.applyFilter();
    expect(component.filtered[0].id).toBe('2'); // High priority first

    // Sort by DueDate
    component.sortBy = 'dueDate';
    component.applyFilter();
    expect(component.filtered[0].id).toBe('2'); // '2026-06-18' comes before '2026-06-20'
  });

  it('should trigger deletion modal and move task to trash on confirm', () => {
    const task: Task = {
      id: 'task-del',
      title: 'Task to Delete',
      description: 'Desc',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.load();

    component.triggerDelete(task);
    expect(component.taskToDelete).toEqual(task);

    component.confirmMoveToTrash();
    expect(component.taskToDelete).toBeNull();

    expect(taskService.getAll().length).toBe(0);
    expect(taskService.getTrashedTasks().length).toBe(1);
    expect(taskService.getTrashedTasks()[0].title).toBe('Task to Delete');
  });

  it('should cancel delete modal and keep task active', () => {
    const task: Task = {
      id: 'task-del',
      title: 'Task to Delete',
      description: 'Desc',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-06-25',
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.load();

    component.triggerDelete(task);
    component.cancelMoveToTrash();

    expect(component.taskToDelete).toBeNull();
    expect(taskService.getAll().length).toBe(1);
  });

  it('should filter tasks by search term, priority, category, and date', () => {
    const task1: Task = {
      id: 't1',
      title: 'Buy milk',
      description: 'At market',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-07-01',
      categoryId: 'cat-3',
    };
    const task2: Task = {
      id: 't2',
      title: 'Work report',
      description: 'Write monthly report',
      status: 'todo',
      priorityId: 'pri-3',
      dueDate: '2026-07-02',
      categoryId: 'cat-1',
    };
    taskService.add(task1);
    taskService.add(task2);
    component.load();

    expect(component.filtered.length).toBe(2);

    // Filter by search term
    component.searchTerm = 'milk';
    component.applyFilters();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].title).toBe('Buy milk');

    // Filter by category
    component.searchTerm = '';
    component.filterCategory = 'cat-1';
    component.applyFilters();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].title).toBe('Work report');

    // Filter by date
    component.filterCategory = 'all';
    component.filterDate = '2026-07-01';
    component.applyFilters();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].title).toBe('Buy milk');
  });

  it('should normalize legacy English defaultPriority in resetNewTaskForm', () => {
    localStorage.setItem('defaultPriority', 'high');
    component.resetNewTaskForm();

    expect(component.newTask.priorityId).toBe('pri-3');
    expect(localStorage.getItem('defaultPriority')).toBe('pri-3');
  });

  it('should ignore whitespace-only titles when adding or updating a task', () => {
    component.newTask = {
      title: '   ',
      description: 'desc',
      dueDate: '',
      categoryId: 'cat-1',
      priorityId: 'pri-2',
    };
    component.addTask();
    expect(taskService.getAll().length).toBe(0);

    const task: Task = {
      id: 't-trim',
      title: 'Original',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '',
      categoryId: 'cat-1',
    };
    taskService.add(task);
    component.load();

    component.selectTaskForEdit(task);
    component.editingTask!.title = '   ';
    component.updateTask();
    expect(taskService.getAll()[0].title).toBe('Original');
  });

  it('should match Turkish characters case-insensitively when searching', () => {
    taskService.add({
      id: 't-tr-1',
      title: 'istanbul gezisi',
      description: 'Boğaz turu',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '',
      categoryId: 'cat-3',
    });
    taskService.add({
      id: 't-tr-2',
      title: 'Ankara toplantısı',
      description: 'ISPARTA raporu',
      status: 'todo',
      priorityId: 'pri-3',
      dueDate: '',
      categoryId: 'cat-1',
    });
    component.load();

    component.searchTerm = 'İSTANBUL';
    component.applyFilters();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].id).toBe('t-tr-1');

    component.searchTerm = 'ısparta';
    component.applyFilters();
    expect(component.filtered.length).toBe(1);
    expect(component.filtered[0].id).toBe('t-tr-2');
  });

  it('should reset stale category/priority filters and form selections when removed via cross-tab sync', () => {
    const categoryService = TestBed.inject(CategoryService);
    const customCat = { id: 'cat-temp', name: 'Geçici', color: '#000000' };
    categoryService.add(customCat);
    component.load();

    component.filterCategory = 'cat-temp';
    component.newTask.categoryId = 'cat-temp';

    categoryService.delete('cat-temp');
    window.dispatchEvent(new StorageEvent('storage', { key: 'categories' }));

    expect(component.filterCategory).toBe('all');
    expect(component.newTask.categoryId).toBe(component.categories[0].id);
  });
});
