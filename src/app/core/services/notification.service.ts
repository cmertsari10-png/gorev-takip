import { Injectable } from '@angular/core';
import { TaskService } from './task.service';
import { GoalService } from './goal.service';
import { Task } from '../models/task.model';
import { Goal } from '../models/goal.model';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  permissionState: NotificationPermission = 'default';
  private swRegistration: ServiceWorkerRegistration | null = null;

  constructor(
    private taskService: TaskService,
    private goalService: GoalService,
  ) {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      this.permissionState = Notification.permission;
      if (Notification.permission === 'granted') {
        localStorage.setItem('welcome_notif_sent', 'true');
      }
    }
    this.registerServiceWorker();
    this.startPeriodicCheck();
  }

  private registerServiceWorker(): void {
    if (
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator &&
      typeof window !== 'undefined' &&
      window.isSecureContext
    ) {
      navigator.serviceWorker
        .register('./sw.js')
        .then((reg) => {
          this.swRegistration = reg;
        })
        .catch(() => {
          this.swRegistration = null;
        });
    }
  }

  get globalDisabled(): boolean {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('globalNotificationsDisabled') === 'true';
  }

  set globalDisabled(value: boolean) {
    if (typeof window !== 'undefined') {
      localStorage.setItem('globalNotificationsDisabled', String(value));
    }
  }

  requestPermission(): Promise<NotificationPermission> {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.requestPermission().then((permission) => {
        this.permissionState = permission;
        return permission;
      });
    }
    return Promise.resolve('denied' as NotificationPermission);
  }

  async requestAndEnableNotifications(): Promise<boolean | 'denied'> {
    if (typeof window === 'undefined') return false;
    if (!window.isSecureContext) {
      alert('Bildirimler sadece güvenli bağlantılarda (HTTPS veya localhost) çalışır.');
      return false;
    }
    if (!('Notification' in window)) return false;

    if (Notification.permission === 'denied') {
      return 'denied';
    }

    try {
      let permission: NotificationPermission = Notification.permission;
      if (permission === 'default') {
        try {
          permission = await Notification.requestPermission();
        } catch (error) {
          // Safari gibi eski tarayıcılar için fallback
          permission = await new Promise<NotificationPermission>((resolve) => {
            Notification.requestPermission(resolve);
          });
        }
      }
      this.permissionState = permission;
      if (permission === 'granted') {
        const welcomeSent = localStorage.getItem('welcome_notif_sent');
        if (!welcomeSent) {
          new Notification('Akıllı Takip Asistanı', {
            body: 'Bildirimler etkinleştirildi. Artık zamanı gelen görevlerinizi kaçırmayacaksınız.',
            icon: './favicon.svg',
          });
          localStorage.setItem('welcome_notif_sent', 'true');
        }
        return true;
      }
      if (permission === 'denied') {
        return 'denied';
      }
    } catch (e) {
      console.error('İzin istenirken hata oluştu:', e);
    }
    return false;
  }

  sendNotification(title: string, body: string): void {
    if (this.globalDisabled) {
      return;
    }
    if (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      this.permissionState === 'granted'
    ) {
      try {
        if (this.swRegistration && typeof this.swRegistration.showNotification === 'function') {
          void this.swRegistration.showNotification(title, {
            body,
            icon: './favicon.svg',
          });
        } else {
          new Notification(title, {
            body,
            icon: './favicon.svg',
          });
        }
      } catch (e) {
        console.error('Bildirim gönderilemedi:', e);
      }
    }
  }

  async toggleNotification(item: any, type: 'task' | 'goal'): Promise<boolean> {
    if (typeof window === 'undefined' || !('Notification' in window)) return false;
    if (Notification.permission !== 'granted') {
      const granted = await this.requestAndEnableNotifications();
      if (granted !== true) return false;
    }

    item.notifyEnabled = !item.notifyEnabled;
    if (item.notifyEnabled) {
      item.notificationSent = false;
    }
    if (type === 'task') {
      this.taskService.update(item as Task);
    } else {
      this.goalService.update(item as Goal);
    }
    return true;
  }

  get notificationTime(): string {
    if (typeof window === 'undefined') return '09:00';
    const raw = localStorage.getItem('notificationTime');
    if (raw && /^([01]\d|2[0-3]):([0-5]\d)$/.test(raw)) {
      return raw;
    }
    return '09:00';
  }

  isNotificationTimeReached(now: Date = new Date()): boolean {
    const [targetHour, targetMinute] = this.notificationTime.split(':').map(Number);
    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const targetMinutes = targetHour * 60 + targetMinute;
    return currentMinutes >= targetMinutes;
  }

  shouldNotify(dateStr: string, now: Date = new Date()): boolean {
    if (!dateStr) return false;
    const parts = dateStr.split('-');
    if (parts.length !== 3) return false;
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);

    const targetDate = new Date(year, month, day); // local date at 00:00:00

    // Check if it is today in local time
    const isToday =
      targetDate.getFullYear() === now.getFullYear() &&
      targetDate.getMonth() === now.getMonth() &&
      targetDate.getDate() === now.getDate();

    // Check if it's within 24 hours
    const diffMs = targetDate.getTime() - now.getTime();
    const isApproaching = diffMs > 0 && diffMs <= 24 * 60 * 60 * 1000;

    return isToday || isApproaching;
  }

  private startPeriodicCheck(): void {
    if (typeof window === 'undefined') return;

    // Run immediate check, then schedule every 1 minute
    setTimeout(() => this.checkNotifications(), 1000);

    setInterval(() => {
      this.checkNotifications();
    }, 60000);
  }

  checkNotifications(now: Date = new Date()): void {
    if (this.globalDisabled) {
      return;
    }

    if (!this.isNotificationTimeReached(now)) {
      return;
    }

    // 1. Check Tasks
    const tasks = this.taskService.getAll();
    tasks.forEach((task) => {
      if (task.notifyEnabled && task.status !== 'done' && !task.notificationSent && task.dueDate) {
        if (this.shouldNotify(task.dueDate, now)) {
          this.sendNotification(
            'Görev Yaklaşıyor!',
            `"${task.title}" görevinin teslim tarihi yaklaştı.`,
          );
          task.notificationSent = true;
          this.taskService.update(task);
        }
      }
    });

    // 2. Check Goals
    const goals = this.goalService.getAll();
    goals.forEach((goal) => {
      if (goal.notifyEnabled && !goal.isCompleted && !goal.notificationSent && goal.targetDate) {
        if (this.shouldNotify(goal.targetDate, now)) {
          this.sendNotification('Hedef Yaklaşıyor!', `"${goal.title}" hedefinin tarihi yaklaştı.`);
          goal.notificationSent = true;
          this.goalService.update(goal);
        }
      }
    });
  }
}
