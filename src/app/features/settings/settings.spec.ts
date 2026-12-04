import { TestBed, ComponentFixture } from '@angular/core/testing';
import { SettingsComponent } from './settings';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { TaskService } from '../../core/services/task.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { HabitService } from '../../core/services/habit.service';

describe('SettingsComponent', () => {
  let component: SettingsComponent;
  let fixture: ComponentFixture<SettingsComponent>;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [SettingsComponent],
      providers: [CategoryService, PriorityService, TaskService, FrequencyService, HabitService],
    }).compileComponents();

    fixture = TestBed.createComponent(SettingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create SettingsComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should load default priority and notification time on init', () => {
    localStorage.setItem('defaultPriority', 'pri-3');
    localStorage.setItem('notificationTime', '10:30');

    component.ngOnInit();

    expect(component.defaultPriority).toBe('pri-3');
    expect(component.notificationTime).toBe('10:30');
  });

  it('should save default priority and notification time to localStorage on save', () => {
    component.defaultPriority = 'pri-2';
    component.notificationTime = '18:15';

    component.save();

    expect(localStorage.getItem('defaultPriority')).toBe('pri-2');
    expect(localStorage.getItem('notificationTime')).toBe('18:15');
    expect(component.saved).toBe(true);
  });

  it('should toggle theme and stay synchronized with ThemeService and navbar', () => {
    localStorage.setItem('theme', 'light');
    component.ngOnInit();

    expect(component.isDarkMode).toBe(false);

    component.toggleTheme();
    expect(component.isDarkMode).toBe(true);
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.body.classList.contains('dark-theme')).toBe(true);

    component.toggleTheme();
    expect(component.isDarkMode).toBe(false);
    expect(localStorage.getItem('theme')).toBe('light');
    expect(document.body.classList.contains('dark-theme')).toBe(false);
  });

  it('should trim edited category name without needing to rewrite task records', () => {
    const taskService = TestBed.inject(TaskService);
    const categoryService = TestBed.inject(CategoryService);

    taskService.add({
      id: 't-sync',
      title: 'Sync Task',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '',
      categoryId: 'cat-1',
    });

    component.loadLists();
    const workCategory = component.categories.find((c) => c.id === 'cat-1')!;
    component.editItem(workCategory, 'category');
    component.editingItem.name = '  Proje  ';
    component.saveEditItem();

    const updatedCat = categoryService.getAll().find((c) => c.id === workCategory.id)!;
    expect(updatedCat.name).toBe('Proje');
    expect(taskService.getAll()[0].categoryId).toBe('cat-1');
  });

  it('should use confirmation modal when deleting an in-use category and reassign tasks by id on confirm', () => {
    const taskService = TestBed.inject(TaskService);
    const categoryService = TestBed.inject(CategoryService);

    taskService.add({
      id: 't-cat',
      title: 'İş Görevi',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '',
      categoryId: 'cat-1',
    });

    component.loadLists();
    const workCategory = component.categories.find((c) => c.id === 'cat-1')!;
    component.deleteItem(workCategory, 'categories');

    expect(component.confirmModal).not.toBeNull();
    expect(categoryService.getAll().some((c) => c.id === workCategory.id)).toBe(true);

    component.closeConfirmModal();
    expect(component.confirmModal).toBeNull();
    expect(categoryService.getAll().some((c) => c.id === workCategory.id)).toBe(true);

    component.deleteItem(workCategory, 'categories');
    component.confirmModalAction();

    expect(component.confirmModal).toBeNull();
    expect(categoryService.getAll().some((c) => c.id === workCategory.id)).toBe(false);
    expect(taskService.getAll()[0].categoryId).toBe('cat-2');
  });

  it('should show alert modal and block deletion when a frequency is in use by a habit', () => {
    const habitService = TestBed.inject(HabitService);
    const frequencyService = TestBed.inject(FrequencyService);

    habitService.add({
      id: 'h-freq',
      name: 'Günlük Okuma',
      frequency: 'daily',
      completedDates: [],
    });

    component.loadLists();
    const dailyFreq = component.frequencies.find((f) => f.id === 'daily')!;
    component.deleteItem(dailyFreq, 'frequencies');

    expect(component.alertModal).not.toBeNull();
    expect(frequencyService.getAll().some((f) => f.id === 'daily')).toBe(true);
  });

  it('should prevent duplicate category or priority names case-insensitively with an alert modal', () => {
    const categoryService = TestBed.inject(CategoryService);
    const priorityService = TestBed.inject(PriorityService);
    const initialCatCount = categoryService.getAll().length;
    const initialPriCount = priorityService.getAll().length;

    component.newItemName = '  iş  ';
    component.addItem('categories');
    expect(component.alertModal).not.toBeNull();
    expect(categoryService.getAll().length).toBe(initialCatCount);

    component.closeAlertModal();
    component.newItemName = 'YÜKSEK';
    component.addItem('priorities');
    expect(component.alertModal).not.toBeNull();
    expect(priorityService.getAll().length).toBe(initialPriCount);
  });

  it('should prevent deleting the last remaining category or priority', () => {
    const categoryService = TestBed.inject(CategoryService);
    const priorityService = TestBed.inject(PriorityService);

    component.loadLists();
    while (component.categories.length > 1) {
      component.deleteItem(component.categories[component.categories.length - 1], 'categories');
    }
    expect(component.categories.length).toBe(1);

    component.deleteItem(component.categories[0], 'categories');
    expect(component.alertModal).not.toBeNull();
    expect(categoryService.getAll().length).toBe(1);

    component.closeAlertModal();
    while (component.priorities.length > 1) {
      component.deleteItem(component.priorities[component.priorities.length - 1], 'priorities');
    }
    expect(component.priorities.length).toBe(1);

    component.deleteItem(component.priorities[0], 'priorities');
    expect(component.alertModal).not.toBeNull();
    expect(priorityService.getAll().length).toBe(1);
  });

  it('should clamp negative frequency interval to 1 and block duplicate or last frequency deletion', () => {
    const frequencyService = TestBed.inject(FrequencyService);

    component.newItemName = 'Özel Sıklık';
    component.newFrequencyInterval = -5;
    component.addItem('frequencies');

    const added = frequencyService.getAll().find((f) => f.name === 'Özel Sıklık')!;
    expect(added.daysInterval).toBe(1);

    component.newItemName = 'özel sıklık';
    component.addItem('frequencies');
    expect(component.alertModal).not.toBeNull();
    expect(frequencyService.getAll().length).toBe(3);

    component.closeAlertModal();
    while (component.frequencies.length > 1) {
      component.deleteItem(component.frequencies[component.frequencies.length - 1], 'frequencies');
    }
    component.deleteItem(component.frequencies[0], 'frequencies');
    expect(component.alertModal).not.toBeNull();
    expect(frequencyService.getAll().length).toBe(1);
  });
});
