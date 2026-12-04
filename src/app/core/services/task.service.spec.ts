import { TestBed } from '@angular/core/testing';
import { CURRENT_SCHEMA_VERSION, SCHEMA_VERSION_KEY, TaskService } from './task.service';
import { CategoryService } from './category.service';
import { PriorityService } from './priority.service';
import { Task } from '../models/task.model';

describe('TaskService', () => {
  let service: TaskService;
  const key = 'tasks';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(TaskService);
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

  it('should add task and save to localStorage', () => {
    const task: Task = {
      id: '1',
      title: 'Test Task',
      description: 'Test Desc',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '2026-06-18',
      categoryId: 'cat-3',
    };

    service.add(task);

    const tasks = service.getAll();
    expect(tasks.length).toBe(1);
    expect(tasks[0]).toEqual(task);

    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    expect(stored).toEqual([task]);
  });

  it('should update task in localStorage', () => {
    const task: Task = {
      id: '1',
      title: 'Test Task',
      description: 'Test Desc',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '2026-06-18',
      categoryId: 'cat-3',
    };

    service.add(task);

    const updated: Task = { ...task, title: 'Updated Task', status: 'done' };
    service.update(updated);

    const tasks = service.getAll();
    expect(tasks[0].title).toBe('Updated Task');
    expect(tasks[0].status).toBe('done');
  });

  it('should delete task from localStorage', () => {
    const task1: Task = {
      id: '1',
      title: 'Task 1',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
    };
    const task2: Task = {
      id: '2',
      title: 'Task 2',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-1',
    };

    service.add(task1);
    service.add(task2);

    service.delete('1');

    const tasks = service.getAll();
    expect(tasks.length).toBe(1);
    expect(tasks[0].id).toBe('2');
  });

  it('should migrate legacy name-based tasks, completedAt, and defaultPriority to schemaVersion 2 without losing data', () => {
    localStorage.clear();
    const legacyTasks = [
      {
        id: 'legacy-done',
        title: 'Legacy Done',
        description: '',
        status: 'done',
        priority: 'high',
        dueDate: '',
        category: 'iş',
        completedAt: '21.11.2026 10:13:00',
      },
      {
        id: 'legacy-custom',
        title: 'Custom Category Task',
        description: '',
        status: 'todo',
        priority: 'Orta',
        dueDate: '',
        category: 'Hobi',
      },
      {
        id: 'trashed-1',
        title: 'Trashed Task',
        description: '',
        status: 'todo',
        priority: 'low',
        dueDate: '',
        category: 'kişisel',
        isTrashed: true,
      },
    ];
    localStorage.setItem(key, JSON.stringify(legacyTasks));
    localStorage.setItem('defaultPriority', 'Yüksek');

    const categoryService = new CategoryService();
    const priorityService = new PriorityService();
    const freshService = new TaskService(categoryService, priorityService);

    expect(localStorage.getItem(SCHEMA_VERSION_KEY)).toBe(String(CURRENT_SCHEMA_VERSION));
    expect(localStorage.getItem('defaultPriority')).toBe('pri-3');

    const active = freshService.getAll();
    const trashed = freshService.getTrashedTasks();

    expect(active.length).toBe(2);
    expect(active[0].categoryId).toBe('cat-1');
    expect(active[0].priorityId).toBe('pri-3');
    expect(active[0].completedAt).toBe(new Date(2026, 10, 21, 10, 13, 0).toISOString());

    const customCat = categoryService.getAll().find((c) => c.name === 'Hobi');
    expect(customCat).toBeDefined();
    expect(active[1].categoryId).toBe(customCat!.id);
    expect(active[1].priorityId).toBe('pri-2');

    expect(trashed.length).toBe(1);
    expect(trashed[0].id).toBe('trashed-1');
    expect(trashed[0].categoryId).toBe('cat-3');
    expect(trashed[0].priorityId).toBe('pri-1');
  });
});
