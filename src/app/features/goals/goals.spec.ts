import { TestBed, ComponentFixture } from '@angular/core/testing';
import { vi } from 'vitest';
import { GoalsComponent } from './goals';
import { GoalService } from '../../core/services/goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { Goal } from '../../core/models/goal.model';

describe('GoalsComponent', () => {
  let component: GoalsComponent;
  let fixture: ComponentFixture<GoalsComponent>;
  let goalService: GoalService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [GoalsComponent],
      providers: [GoalService, NotificationService],
    }).compileComponents();

    fixture = TestBed.createComponent(GoalsComponent);
    component = fixture.componentInstance;
    goalService = TestBed.inject(GoalService);
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create GoalsComponent', () => {
    expect(component).toBeTruthy();
  });

  it('should add a valid goal and reject blank title or invalid target date', () => {
    component.newGoal = { title: '   ', targetDate: '2026-12-31' };
    component.addGoal();
    expect(goalService.getAll().length).toBe(0);

    component.newGoal = { title: 'Maraton Koş', targetDate: '2026-02-31' };
    component.addGoal();
    expect(goalService.getAll().length).toBe(0);

    component.newGoal = { title: 'Bad Input Hedef', targetDate: '' };
    component.addGoal(true);
    expect(component.showDateErrorModal).toBe(true);
    expect(goalService.getAll().length).toBe(0);

    component.showDateErrorModal = false;
    component.newGoal = { title: '  Maraton Koş  ', targetDate: '2026-12-31' };
    component.addGoal();

    const goals = goalService.getAll();
    expect(goals.length).toBe(1);
    expect(goals[0].title).toBe('Maraton Koş');
    expect(goals[0].progress).toBe(0);
    expect(goals[0].isCompleted).toBe(false);
  });

  it('should save progress below 100 immediately without opening completion modal', () => {
    const goal: Goal = {
      id: 'g-progress',
      title: 'Kitap Oku',
      targetDate: '2026-12-31',
      progress: 20,
      isCompleted: false,
    };
    goalService.add(goal);
    component.ngOnInit();

    const loaded = component.goals[0];
    loaded.progress = 65;
    component.onProgressChange(loaded);

    expect(component.goalToComplete).toBeNull();
    expect(goalService.getAll()[0].progress).toBe(65);
    expect(goalService.getAll()[0].isCompleted).toBe(false);
  });

  it('should open confirmation modal at 100% slider and complete goal on confirm after 4s or revert on undo', () => {
    vi.useFakeTimers();
    try {
      const goal: Goal = {
        id: 'g-100',
        title: 'İngilizce B2',
        targetDate: '2026-12-31',
        progress: 40,
        isCompleted: false,
        statusNote: '',
      };
      goalService.add(goal);
      component.ngOnInit();

      const loaded = component.goals[0];
      loaded.progress = 100;
      component.onProgressChange(loaded);

      expect(component.goalToComplete?.id).toBe('g-100');
      expect(component.previousProgress).toBe(40);
      expect(goalService.getAll()[0].isCompleted).toBe(false);

      // Confirm then undo within 4s -> reverts slider progress to 40
      component.confirmSliderCompletion();
      expect(component.completionService.isPending('g-100')).toBe(true);
      vi.advanceTimersByTime(1500);
      component.cancelUndoCompletion(loaded);
      expect(loaded.progress).toBe(40);
      expect(goalService.getAll()[0].isCompleted).toBe(false);

      // Confirm again and let 4s elapse -> completes goal
      loaded.progress = 100;
      component.onProgressChange(loaded);
      component.confirmSliderCompletion();
      vi.advanceTimersByTime(4000);

      expect(component.goalToComplete).toBeNull();
      const updated = goalService.getAll()[0];
      expect(updated.isCompleted).toBe(true);
      expect(updated.progress).toBe(100);
      expect(updated.statusNote).toBe('Tamamlandı');
    } finally {
      vi.useRealTimers();
    }
  });

  it('should revert slider to previous progress when confirmation modal is canceled', () => {
    const goal: Goal = {
      id: 'g-cancel',
      title: 'Yüzme Öğren',
      targetDate: '2026-12-31',
      progress: 55,
      isCompleted: false,
    };
    goalService.add(goal);
    component.ngOnInit();

    const loaded = component.goals[0];
    loaded.progress = 100;
    component.onProgressChange(loaded);
    expect(component.goalToComplete).not.toBeNull();

    component.cancelSliderCompletion();

    expect(component.goalToComplete).toBeNull();
    expect(loaded.progress).toBe(55);
    expect(goalService.getAll()[0].isCompleted).toBe(false);
  });

  it('should handle edit modal validation and completion status transitions', () => {
    const goal: Goal = {
      id: 'g-edit',
      title: 'Portfolyo Hazırla',
      targetDate: '2026-11-30',
      progress: 50,
      isCompleted: false,
      statusNote: '',
    };
    goalService.add(goal);
    component.ngOnInit();

    component.openEditModal(component.goals[0]);
    component.editingGoal!.progress = 100;
    component.saveGoalEdit(true);
    expect(component.showDateErrorModal).toBe(true);
    expect(component.editingGoal).not.toBeNull();

    component.showDateErrorModal = false;
    component.saveGoalEdit();
    expect(goalService.getAll()[0].isCompleted).toBe(true);
    expect(goalService.getAll()[0].statusNote).toBe('Tamamlandı');

    component.openEditModal(component.goals[0]);
    component.editingGoal!.progress = 80;
    component.saveGoalEdit();
    expect(goalService.getAll()[0].isCompleted).toBe(false);
    expect(goalService.getAll()[0].statusNote).toBe('');
  });

  it('should delete goal only after confirmation and keep it on cancel', () => {
    const goal: Goal = {
      id: 'g-del',
      title: 'Silinecek Hedef',
      targetDate: '',
      progress: 10,
      isCompleted: false,
    };
    goalService.add(goal);
    component.ngOnInit();

    component.requestDeleteGoal(component.goals[0]);
    expect(component.goalToDelete?.id).toBe('g-del');

    component.cancelDeleteGoal();
    expect(component.goalToDelete).toBeNull();
    expect(goalService.getAll().length).toBe(1);

    component.requestDeleteGoal(component.goals[0]);
    component.confirmDeleteGoal();
    expect(component.goalToDelete).toBeNull();
    expect(goalService.getAll().length).toBe(0);
  });

  it('should filter goals by Turkish search term, status, and target date', () => {
    goalService.add({
      id: 'g1',
      title: 'istanbul maratonu',
      targetDate: '2026-11-15',
      progress: 100,
      isCompleted: true,
      statusNote: 'Tamamlandı',
    });
    goalService.add({
      id: 'g2',
      title: 'Angular Sertifikası',
      targetDate: '2026-12-20',
      progress: 30,
      isCompleted: false,
      statusNote: 'Devam ediyor',
    });
    component.ngOnInit();

    component.searchTerm = 'İSTANBUL';
    component.applyFilters();
    expect(component.filteredGoals.length).toBe(1);
    expect(component.filteredGoals[0].id).toBe('g1');

    component.searchTerm = '';
    component.filterStatus = 'active';
    component.applyFilters();
    expect(component.filteredGoals.length).toBe(1);
    expect(component.filteredGoals[0].id).toBe('g2');

    component.filterStatus = 'all';
    component.filterDate = '2026-11-15';
    component.applyFilters();
    expect(component.filteredGoals.length).toBe(1);
    expect(component.filteredGoals[0].id).toBe('g1');
  });
});
