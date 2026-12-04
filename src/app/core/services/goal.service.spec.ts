import { TestBed } from '@angular/core/testing';
import { GoalService } from './goal.service';
import { Goal } from '../models/goal.model';

describe('GoalService', () => {
  let service: GoalService;
  const key = 'goals';

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GoalService);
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

  it('should add goal and save to localStorage', () => {
    const goal: Goal = {
      id: '1',
      title: 'Learn Angular',
      targetDate: '2026-12-31',
      isCompleted: false,
      statusNote: ''
    };

    service.add(goal);

    const goals = service.getAll();
    expect(goals.length).toBe(1);
    expect(goals[0]).toEqual(goal);

    const stored = JSON.parse(localStorage.getItem(key) || '[]');
    expect(stored).toEqual([goal]);
  });

  it('should update goal in localStorage', () => {
    const goal: Goal = {
      id: '1',
      title: 'Learn Angular',
      targetDate: '2026-12-31',
      isCompleted: false,
      statusNote: ''
    };

    service.add(goal);

    const updated: Goal = { ...goal, statusNote: 'Yapılıyor' };
    service.update(updated);

    const goals = service.getAll();
    expect(goals[0].statusNote).toBe('Yapılıyor');
  });

  it('should delete goal from localStorage', () => {
    const goal1: Goal = {
      id: '1',
      title: 'Learn Angular',
      targetDate: '2026-12-31',
      isCompleted: false,
      statusNote: ''
    };
    const goal2: Goal = {
      id: '2',
      title: 'Lose Weight',
      targetDate: '2026-12-31',
      isCompleted: false,
      statusNote: ''
    };

    service.add(goal1);
    service.add(goal2);

    service.delete('1');

    const goals = service.getAll();
    expect(goals.length).toBe(1);
    expect(goals[0].id).toBe('2');
  });

  it('should migrate legacy goals with progress on getAll', () => {
    const legacyGoals = [
      { id: '1', title: 'Legacy 1', targetDate: '2026-12-31', progress: 100 },
      { id: '2', title: 'Legacy 2', targetDate: '2026-12-31', progress: 50 }
    ];
    localStorage.setItem(key, JSON.stringify(legacyGoals));

    const migrated = service.getAll();
    expect(migrated[0].isCompleted).toBe(true);
    expect(migrated[0].statusNote).toBe('Tamamlandı');
    expect(migrated[1].isCompleted).toBe(false);
    expect(migrated[1].statusNote).toBe('');
  });
});
