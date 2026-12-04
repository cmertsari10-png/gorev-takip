import { TestBed } from '@angular/core/testing';
import { BackupService } from './backup.service';

describe('BackupService', () => {
  let service: BackupService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(BackupService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should serialize and restore tasks, habits, goals, and settings cleanly', () => {
    localStorage.setItem(
      'tasks',
      JSON.stringify([
        {
          id: 't1',
          title: 'Yedek Görevi',
          description: '',
          status: 'todo',
          priorityId: 'pri-2',
          dueDate: '2026-12-10',
          categoryId: 'cat-1',
        },
      ]),
    );
    localStorage.setItem('theme', 'dark');
    localStorage.setItem('notificationTime', '11:15');

    const json = service.serializeBackup();
    localStorage.clear();

    const result = service.importBackup(json);
    expect(result.ok).toBe(true);
    expect(JSON.parse(localStorage.getItem('tasks') || '[]').length).toBe(1);
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(localStorage.getItem('notificationTime')).toBe('11:15');
  });

  it('should reject malformed JSON or missing required collections', () => {
    expect(service.importBackup('{broken json').ok).toBe(false);
    expect(service.importBackup(JSON.stringify({ hello: 'world' })).ok).toBe(false);
  });

  it('should automatically migrate legacy v1 backup tasks to schemaVersion 2 on import', () => {
    const legacyBackup = JSON.stringify({
      version: 1,
      schemaVersion: 1,
      exportedAt: '2026-10-01T10:00:00.000Z',
      data: {
        tasks: [
          {
            id: 'legacy-1',
            title: 'Eski Yedek Görevi',
            description: '',
            status: 'todo',
            priority: 'high',
            dueDate: '',
            category: 'iş',
          },
        ],
        habits: [],
        goals: [],
      },
    });

    const result = service.importBackup(legacyBackup);
    expect(result.ok).toBe(true);

    const migratedTasks = JSON.parse(localStorage.getItem('tasks') || '[]');
    expect(migratedTasks[0].categoryId).toBe('cat-1');
    expect(migratedTasks[0].priorityId).toBe('pri-3');
    expect(localStorage.getItem('schemaVersion')).toBe('2');
  });
});
