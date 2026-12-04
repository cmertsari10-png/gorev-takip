import { TestBed, ComponentFixture } from '@angular/core/testing';
import { TrashComponent } from './trash';
import { TaskService } from '../../core/services/task.service';
import { Task } from '../../core/models/task.model';
import { provideRouter } from '@angular/router';

describe('TrashComponent', () => {
  let component: TrashComponent;
  let fixture: ComponentFixture<TrashComponent>;
  let taskService: TaskService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [TrashComponent],
      providers: [TaskService, provideRouter([])],
    }).compileComponents();

    fixture = TestBed.createComponent(TrashComponent);
    component = fixture.componentInstance;
    taskService = TestBed.inject(TaskService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create TrashComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should list trashed tasks and filter out active tasks', () => {
    const activeTask: Task = {
      id: 'active',
      title: 'Active Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
    };
    const trashedTask: Task = {
      id: 'trashed',
      title: 'Trashed Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-1',
      isTrashed: true,
    };

    taskService.add(activeTask);
    taskService.add(trashedTask);
    component.load();

    expect(component.trashedTasks().length).toBe(1);
    expect(component.trashedTasks()[0].id).toBe('trashed');
  });

  it('should restore a task from trash', () => {
    const trashedTask: Task = {
      id: 'trashed',
      title: 'Trashed Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-1',
      isTrashed: true,
    };

    taskService.add(trashedTask);
    component.load();
    expect(component.trashedTasks().length).toBe(1);

    component.restoreTask(component.trashedTasks()[0]);

    expect(component.trashedTasks().length).toBe(0);
    expect(taskService.getAll().length).toBe(1);
    expect(taskService.getAll()[0].isTrashed).toBeFalsy();
  });

  it('should permanently delete a task using confirmPermanentDelete', () => {
    const trashedTask: Task = {
      id: 'trashed',
      title: 'Trashed Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-1',
      isTrashed: true,
    };

    taskService.add(trashedTask);
    component.load();
    expect(component.trashedTasks().length).toBe(1);

    component.triggerPermanentDelete(component.trashedTasks()[0]);
    expect(component.permanentTaskToDelete()).toEqual(trashedTask);

    component.confirmPermanentDelete();

    expect(component.permanentTaskToDelete()).toBeNull();
    expect(component.trashedTasks().length).toBe(0);
    expect(taskService.getTrashedTasks().length).toBe(0);
    expect(taskService.getAll().length).toBe(0);
  });

  it('should empty the trash entirely', () => {
    const task1: Task = {
      id: 't1',
      title: 'T1',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '',
      categoryId: 'cat-1',
      isTrashed: true,
    };
    const task2: Task = {
      id: 't2',
      title: 'T2',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-2',
      isTrashed: true,
    };
    taskService.add(task1);
    taskService.add(task2);
    component.load();

    expect(component.trashedTasks().length).toBe(2);

    component.emptyTrash();
    expect(component.trashedTasks().length).toBe(0);
    expect(taskService.getTrashedTasks().length).toBe(0);
  });

  it('should paginate trashed tasks correctly', () => {
    for (let i = 1; i <= 12; i++) {
      const t: Task = {
        id: `t${i}`,
        title: `Task ${i}`,
        description: '',
        status: 'todo',
        priorityId: 'pri-1',
        dueDate: '',
        categoryId: 'cat-1',
        isTrashed: true,
      };
      taskService.add(t);
    }
    component.load();

    expect(component.trashedTasks().length).toBe(12);
    expect(component.totalPages()).toBe(2);
    expect(component.pagedTrashedTasks().length).toBe(10);

    component.changePage(1);
    expect(component.currentPage()).toBe(2);
    expect(component.pagedTrashedTasks().length).toBe(2);
  });

  it('should filter trashed tasks with Turkish case-insensitive search', () => {
    taskService.add({
      id: 't-tr-trash',
      title: 'istanbul bileti',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '',
      categoryId: 'cat-3',
      isTrashed: true,
    });
    component.load();

    component.onSearchChange('İSTANBUL');

    expect(component.filteredTrashedTasks().length).toBe(1);
    expect(component.filteredTrashedTasks()[0].id).toBe('t-tr-trash');
  });
});
