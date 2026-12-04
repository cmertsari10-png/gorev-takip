import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { TaskService } from '../../core/services/task.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { HabitService } from '../../core/services/habit.service';
import { NotificationService } from '../../core/services/notification.service';
import { StorageSyncService } from '../../core/services/storage-sync.service';
import { BackupService } from '../../core/services/backup.service';
import { ThemeService } from '../../core/services/theme.service';
import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';
import { Frequency } from '../../core/models/frequency.model';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class SettingsComponent implements OnInit {
  // --- Properties ---
  defaultPriority = 'pri-1';
  notificationTime = '09:00';
  saved = false;
  activeTab = 'general';
  editingItem: any | null = null;
  editingType: 'category' | 'priority' | 'frequency' | null = null;
  newItemName = '';
  newItemColor = '#49a27b';
  newFrequencyInterval = 1;
  categories: Category[] = [];
  priorities: Priority[] = [];
  frequencies: Frequency[] = [];
  confirmModal: {
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null = null;
  alertModal: {
    title: string;
    message: string;
    variant?: 'error' | 'success';
  } | null = null;

  constructor(
    private categoryService: CategoryService,
    private priorityService: PriorityService,
    private taskService: TaskService,
    private frequencyService: FrequencyService,
    private habitService: HabitService,
    private notificationService: NotificationService,
    private storageSyncService: StorageSyncService,
    private backupService: BackupService,
    private themeService: ThemeService,
    private cdr: ChangeDetectorRef,
  ) {
    this.storageSyncService
      .onKeys([
        'categories',
        'priorities',
        'frequencies',
        'defaultPriority',
        'notificationTime',
        'globalNotificationsDisabled',
      ])
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.ngOnInit());
  }

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.loadLists();

    const rawDp = localStorage.getItem('defaultPriority');
    let resolvedId = this.priorities[0]?.id || 'pri-1';
    if (rawDp) {
      const legacyMap: Record<string, string> = {
        low: 'Düşük',
        medium: 'Orta',
        high: 'Yüksek',
      };
      const normalized = legacyMap[rawDp] || rawDp;
      const matched = this.priorities.find((p) => p.id === rawDp || p.name === normalized);
      if (matched) {
        resolvedId = matched.id;
      }
    }
    this.defaultPriority = resolvedId;
    if (rawDp !== resolvedId) {
      localStorage.setItem('defaultPriority', resolvedId);
    }

    this.notificationTime = localStorage.getItem('notificationTime') || '09:00';
  }

  // --- Public Methods ---
  get isDarkMode(): boolean {
    return this.themeService.isDarkMode();
  }

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }

  loadLists(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.frequencies = this.frequencyService.getAll();
  }

  save(): void {
    localStorage.setItem('defaultPriority', this.defaultPriority);
    localStorage.setItem('notificationTime', this.notificationTime);
    this.saved = true;
    setTimeout(() => (this.saved = false), 2000);
  }

  saveNotificationTime(): void {
    localStorage.setItem('notificationTime', this.notificationTime);
  }

  changeTab(tabName: string): void {
    this.activeTab = tabName;
  }

  /**
   * Adds a new item of the specified type (category, priority, or frequency).
   * Generates a unique ID and persists the item using the respective service.
   *
   * @param type The type of the list to add the item to ('categories', 'priorities', or 'frequencies')
   */
  addItem(type: 'categories' | 'priorities' | 'frequencies'): void {
    const trimmedName = this.newItemName.trim();
    if (!trimmedName) return;

    const normalizedName = trimmedName.toLocaleLowerCase('tr');

    if (type === 'categories') {
      if (this.categories.some((c) => c.name.toLocaleLowerCase('tr') === normalizedName)) {
        this.alertModal = {
          title: 'Mükerrer Kategori',
          message: `"${trimmedName}" adında bir kategori zaten mevcut.`,
        };
        return;
      }
      const cat: Category = {
        id: crypto.randomUUID(),
        name: trimmedName,
        color: this.newItemColor,
      };
      this.categoryService.add(cat);
    } else if (type === 'priorities') {
      if (this.priorities.some((p) => p.name.toLocaleLowerCase('tr') === normalizedName)) {
        this.alertModal = {
          title: 'Mükerrer Öncelik',
          message: `"${trimmedName}" adında bir öncelik zaten mevcut.`,
        };
        return;
      }
      const pri: Priority = {
        id: crypto.randomUUID(),
        name: trimmedName,
        color: this.newItemColor,
      };
      this.priorityService.add(pri);
    } else if (type === 'frequencies') {
      if (this.frequencies.some((f) => f.name.toLocaleLowerCase('tr') === normalizedName)) {
        this.alertModal = {
          title: 'Mükerrer Sıklık',
          message: `"${trimmedName}" adında bir sıklık zaten mevcut.`,
        };
        return;
      }
      const interval = Math.max(1, Math.floor(Number(this.newFrequencyInterval) || 1));
      const freq: Frequency = {
        id: crypto.randomUUID(),
        name: trimmedName,
        daysInterval: interval,
      };
      this.frequencyService.add(freq);
    }

    this.newItemName = '';
    this.newItemColor = '#49a27b';
    this.newFrequencyInterval = 1;
    this.loadLists();
  }

  /**
   * Deletes an item. If the item (category or priority) is in use, it opens a modal
   * to reassign affected tasks to a fallback item before performing the deletion.
   *
   * @param item The item to delete
   * @param type The list type ('categories', 'priorities', or 'frequencies')
   */
  deleteItem(item: any, type: 'categories' | 'priorities' | 'frequencies'): void {
    if (type === 'categories') {
      if (this.categories.length <= 1) {
        this.alertModal = {
          title: 'Son Kategori Silinemez',
          message: 'Listede her zaman en az bir kategori bulunmalıdır.',
        };
        return;
      }

      const inUse = this.taskService.isCategoryInUse(item.id);
      if (inUse) {
        this.confirmModal = {
          title: 'Kategoriyi Sil',
          message: `"${item.name}" kategorisine sahip görevler bulunmaktadır. Sildiğiniz takdirde bu görevler listede kalan ilk kategoriye aktarılacaktır. Devam etmek istiyor musunuz?`,
          confirmLabel: 'Evet, Sil ve Aktar',
          onConfirm: () => {
            const remaining = this.categories.filter((c) => c.id !== item.id);
            const fallbackId = remaining[0].id;
            this.taskService.reassignCategory(item.id, fallbackId);
            this.categoryService.delete(item.id);
            this.loadLists();
          },
        };
        return;
      }
      this.categoryService.delete(item.id);
    } else if (type === 'priorities') {
      if (this.priorities.length <= 1) {
        this.alertModal = {
          title: 'Son Öncelik Silinemez',
          message: 'Listede her zaman en az bir öncelik bulunmalıdır.',
        };
        return;
      }

      const inUse = this.taskService.isPriorityInUse(item.id);
      if (inUse) {
        this.confirmModal = {
          title: 'Önceliği Sil',
          message: `"${item.name}" önceliğine sahip görevler bulunmaktadır. Sildiğiniz takdirde bu görevler listede kalan ilk önceliğe aktarılacaktır. Devam etmek istiyor musunuz?`,
          confirmLabel: 'Evet, Sil ve Aktar',
          onConfirm: () => {
            const remaining = this.priorities.filter((p) => p.id !== item.id);
            const fallbackId = remaining[0].id;
            this.taskService.reassignPriority(item.id, fallbackId);

            if (this.defaultPriority === item.id) {
              this.defaultPriority = fallbackId;
              localStorage.setItem('defaultPriority', fallbackId);
            }
            this.priorityService.delete(item.id);
            this.loadLists();
          },
        };
        return;
      }

      const remaining = this.priorities.filter((p) => p.id !== item.id);
      if (this.defaultPriority === item.id && remaining.length > 0) {
        this.defaultPriority = remaining[0].id;
        localStorage.setItem('defaultPriority', remaining[0].id);
      }
      this.priorityService.delete(item.id);
    } else if (type === 'frequencies') {
      if (this.frequencies.length <= 1) {
        this.alertModal = {
          title: 'Son Sıklık Silinemez',
          message: 'Listede her zaman en az bir sıklık bulunmalıdır.',
        };
        return;
      }
      const inUse = this.habitService.isFrequencyInUse(item.id);
      if (inUse) {
        this.alertModal = {
          title: 'Sıklık Silinemez',
          message: 'Bu sıklık bazı alışkanlıklar tarafından kullanılıyor, önce onları değiştirin.',
        };
        return;
      }
      this.frequencyService.delete(item.id);
    }
    this.loadLists();
  }

  confirmModalAction(): void {
    if (!this.confirmModal) return;
    const action = this.confirmModal.onConfirm;
    this.confirmModal = null;
    action();
  }

  closeConfirmModal(): void {
    this.confirmModal = null;
  }

  closeAlertModal(): void {
    this.alertModal = null;
  }

  editItem(item: any, type: 'category' | 'priority' | 'frequency'): void {
    this.editingItem = { ...item };
    this.editingType = type;
  }

  /**
   * Saves updates to an edited item. Also handles syncing the renamed category
   * or priority name across all tasks that reference it.
   */
  saveEditItem(): void {
    if (!this.editingItem || !this.editingItem.name.trim()) return;

    const newName = this.editingItem.name.trim();
    const normalizedName = newName.toLocaleLowerCase('tr');

    if (this.editingType === 'category') {
      if (
        this.categories.some(
          (c) => c.id !== this.editingItem.id && c.name.toLocaleLowerCase('tr') === normalizedName,
        )
      ) {
        this.alertModal = {
          title: 'Mükerrer Kategori',
          message: `"${newName}" adında bir kategori zaten mevcut.`,
        };
        return;
      }
      this.editingItem.name = newName;
      this.categoryService.update(this.editingItem);
    } else if (this.editingType === 'priority') {
      if (
        this.priorities.some(
          (p) => p.id !== this.editingItem.id && p.name.toLocaleLowerCase('tr') === normalizedName,
        )
      ) {
        this.alertModal = {
          title: 'Mükerrer Öncelik',
          message: `"${newName}" adında bir öncelik zaten mevcut.`,
        };
        return;
      }
      this.editingItem.name = newName;
      this.priorityService.update(this.editingItem);
    } else if (this.editingType === 'frequency') {
      if (
        this.frequencies.some(
          (f) => f.id !== this.editingItem.id && f.name.toLocaleLowerCase('tr') === normalizedName,
        )
      ) {
        this.alertModal = {
          title: 'Mükerrer Sıklık',
          message: `"${newName}" adında bir sıklık zaten mevcut.`,
        };
        return;
      }
      this.editingItem.name = newName;
      this.editingItem.daysInterval = Math.max(
        1,
        Math.floor(Number(this.editingItem.daysInterval) || 1),
      );
      this.frequencyService.update(this.editingItem);
    }

    this.editingItem = null;
    this.editingType = null;
    this.loadLists();
  }

  cancelEditItem(): void {
    this.editingItem = null;
    this.editingType = null;
  }

  get permissionState(): string {
    return this.notificationService.permissionState;
  }

  getPermissionText(): string {
    switch (this.permissionState) {
      case 'granted':
        return 'Verildi';
      case 'denied':
        return 'Reddedildi';
      case 'default':
      default:
        return 'Bekleniyor';
    }
  }

  async requestPermission(): Promise<void> {
    const res = await this.notificationService.requestAndEnableNotifications();
    if (res === 'denied') {
      this.alertModal = {
        title: 'Bildirim İzni Engellendi',
        message:
          'Tarayıcınızdan bildirimleri engellediniz. Lütfen adres çubuğundaki kilit (veya ayarlar) ikonuna tıklayarak bu site için bildirimlere izin verin ve sayfayı yenileyin.',
      };
    }
  }

  get globalNotificationsDisabled(): boolean {
    return this.notificationService.globalDisabled;
  }

  toggleGlobalSilence(): void {
    this.notificationService.globalDisabled = !this.notificationService.globalDisabled;
  }

  exportBackupJson(): void {
    const content = this.backupService.serializeBackup();
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gorev-takip-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  onImportFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      this.importBackupJson(text);
      input.value = '';
      this.cdr.detectChanges();
    };
    reader.onerror = () => {
      this.alertModal = {
        title: 'İçe Aktarma Hatası',
        message: 'Seçilen dosya okunamadı.',
      };
      input.value = '';
      this.cdr.detectChanges();
    };
    reader.readAsText(file);
  }

  importBackupJson(rawJson: string): void {
    const result = this.backupService.importBackup(rawJson);
    if (!result.ok) {
      this.alertModal = {
        title: 'İçe Aktarma Hatası',
        message: result.error || 'Yedek dosyası içe aktarılamadı.',
      };
      return;
    }

    this.themeService.syncFromStorage();
    this.ngOnInit();
    this.alertModal = {
      title: 'Yedek Geri Yüklendi',
      message: 'Tüm görevler, alışkanlıklar, hedefler ve ayarlar başarıyla içe aktarıldı.',
      variant: 'success',
    };
  }
}
