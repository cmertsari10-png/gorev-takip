import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { NotificationService } from './notification.service';
import { TaskService } from './task.service';
import { GoalService } from './goal.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let taskService: TaskService;
  let goalService: GoalService;
  let sentNotifications: Array<{ title: string; body?: string }>;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sentNotifications = [];

    class MockNotification {
      static permission: NotificationPermission = 'granted';
      static requestPermission = vi.fn().mockResolvedValue('granted');
      constructor(title: string, options?: NotificationOptions) {
        sentNotifications.push({ title, body: options?.body });
      }
    }

    vi.stubGlobal('Notification', MockNotification);

    TestBed.configureTestingModule({
      providers: [NotificationService, TaskService, GoalService],
    });

    taskService = TestBed.inject(TaskService);
    goalService = TestBed.inject(GoalService);
    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.unstubAllGlobals();
    vi.useRealTimers();
    localStorage.clear();
  });

  it('should default notificationTime to 09:00 when unset or invalid', () => {
    expect(service.notificationTime).toBe('09:00');

    localStorage.setItem('notificationTime', 'invalid-time');
    expect(service.notificationTime).toBe('09:00');

    localStorage.setItem('notificationTime', '14:30');
    expect(service.notificationTime).toBe('14:30');
  });

  it('should block notifications before configured notificationTime and allow once reached', () => {
    localStorage.setItem('notificationTime', '10:30');
    taskService.add({
      id: 't1',
      title: 'Sabah Görevi',
      description: '',
      status: 'todo',
      priorityId: 'pri-2',
      dueDate: '2026-11-21',
      categoryId: 'cat-1',
      notifyEnabled: true,
      notificationSent: false,
    });

    const beforeGate = new Date(2026, 10, 21, 10, 29, 0);
    service.checkNotifications(beforeGate);
    expect(sentNotifications.length).toBe(0);
    expect(taskService.getAll()[0].notificationSent).toBe(false);

    const atGate = new Date(2026, 10, 21, 10, 30, 0);
    service.checkNotifications(atGate);
    expect(sentNotifications.length).toBe(1);
    expect(sentNotifications[0].title).toBe('Görev Yaklaşıyor!');
    expect(taskService.getAll()[0].notificationSent).toBe(true);
  });

  it('should send notification only once per task and goal', () => {
    localStorage.setItem('notificationTime', '09:00');
    taskService.add({
      id: 't-once',
      title: 'Tek Seferlik Görev',
      description: '',
      status: 'todo',
      priorityId: 'pri-3',
      dueDate: '2026-11-21',
      categoryId: 'cat-1',
      notifyEnabled: true,
    });
    goalService.add({
      id: 'g-once',
      title: 'Tek Seferlik Hedef',
      targetDate: '2026-11-21',
      isCompleted: false,
      notifyEnabled: true,
    });

    const checkTime = new Date(2026, 10, 21, 11, 0, 0);
    service.checkNotifications(checkTime);
    expect(sentNotifications.length).toBe(2);

    service.checkNotifications(checkTime);
    expect(sentNotifications.length).toBe(2);
  });

  it('should not send any notifications when globalDisabled is enabled', () => {
    localStorage.setItem('notificationTime', '09:00');
    service.globalDisabled = true;

    taskService.add({
      id: 't-muted',
      title: 'Sessiz Görev',
      description: '',
      status: 'todo',
      priorityId: 'pri-1',
      dueDate: '2026-11-21',
      categoryId: 'cat-3',
      notifyEnabled: true,
    });

    service.checkNotifications(new Date(2026, 10, 21, 12, 0, 0));
    expect(sentNotifications.length).toBe(0);
  });

  it('should return false safely from toggleNotification when Notification API is unavailable', async () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'Notification');
    delete (window as any).Notification;
    try {
      const result = await service.toggleNotification(
        {
          id: 't1',
          title: 'Test',
          description: '',
          status: 'todo',
          priorityId: 'pri-2',
          dueDate: '',
          categoryId: 'cat-1',
        },
        'task',
      );
      expect(result).toBe(false);
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(window, 'Notification', originalDescriptor);
      }
    }
  });
});
