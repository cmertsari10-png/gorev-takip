import { Component, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { NotificationService } from '../../core/services/notification.service';
import { CompletionService } from '../../core/services/completion.service';
import { StorageSyncService } from '../../core/services/storage-sync.service';
import { PaginationService } from '../../core/services/pagination.service';
import { MAX_DESCRIPTION_LENGTH, MAX_TITLE_LENGTH } from '../../shared/utils/text-limits';
import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';
import { isValidDate, MAX_DATE_VALUE, MIN_DATE_VALUE } from '../../shared/utils/date.utils';
import {
  getCategoryColor,
  getCategoryIcon,
  getCategoryName,
  getPriorityColor,
  getPriorityIcon,
  getPriorityName,
} from '../../shared/utils/display';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [CompletionService],
  templateUrl: './tasks.html',
  styleUrl: './tasks.scss',
})
export class TasksComponent implements OnInit {
  // --- Properties ---
  tasks: Task[] = [];
  filtered: Task[] = [];
  upcomingTasks: Task[] = [];
  newTask: Partial<Task> = {};
  searchTerm = '';
  filterStatus = 'all';
  filterPriority = 'all';
  filterCategory = 'all';
  filterDate = '';
  sortBy = 'dueDate';
  editingTask: Task | null = null;
  taskToDelete: Task | null = null;
  showDateErrorModal = false;
  pageSize = 10;
  readonly pageSizeOptions: readonly number[];
  currentPage = 1;
  pagedTasks: Task[] = [];
  upcomingCurrentPage = 1;
  pagedUpcomingTasks: Task[] = [];
  categories: Category[] = [];
  priorities: Priority[] = [];
  readonly minDate = MIN_DATE_VALUE;
  readonly maxDate = MAX_DATE_VALUE;

  constructor(
    private taskService: TaskService,
    private categoryService: CategoryService,
    private priorityService: PriorityService,
    private notificationService: NotificationService,
    public completionService: CompletionService,
    private storageSyncService: StorageSyncService,
    private paginationService: PaginationService,
  ) {
    this.pageSizeOptions = this.paginationService.options;
    this.pageSize = this.paginationService.getPageSize();
    this.storageSyncService
      .onKeys(['tasks', 'categories', 'priorities', 'defaultPriority', 'pageSize'])
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.pageSize = this.paginationService.getPageSize();
        this.load();
      });
  }

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.resetNewTaskForm();
    this.load();
  }

  resetNewTaskForm(): void {
    const rawDefault = localStorage.getItem('defaultPriority');
    const legacyMap: Record<string, string> = {
      low: 'Düşük',
      medium: 'Orta',
      high: 'Yüksek',
    };
    let resolvedPriorityId = this.priorities[0]?.id || 'pri-1';
    if (rawDefault) {
      const normalized = legacyMap[rawDefault] || rawDefault;
      const matched = this.priorities.find((p) => p.id === rawDefault || p.name === normalized);
      if (matched) {
        resolvedPriorityId = matched.id;
        if (rawDefault !== matched.id) {
          localStorage.setItem('defaultPriority', matched.id);
        }
      }
    }
    this.newTask = {
      title: '',
      description: '',
      status: 'todo',
      priorityId: resolvedPriorityId,
      dueDate: '',
      categoryId: this.categories.length > 0 ? this.categories[0].id : 'cat-3',
    };
  }

  load(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();

    // Reset stale filters or form selections if a category/priority was deleted in another tab
    if (
      this.filterCategory !== 'all' &&
      !this.categories.some((c) => c.id === this.filterCategory)
    ) {
      this.filterCategory = 'all';
    }
    if (
      this.filterPriority !== 'all' &&
      !this.priorities.some((p) => p.id === this.filterPriority)
    ) {
      this.filterPriority = 'all';
    }
    if (this.newTask.categoryId && !this.categories.some((c) => c.id === this.newTask.categoryId)) {
      this.newTask.categoryId = this.categories[0]?.id || 'cat-3';
    }
    if (this.newTask.priorityId && !this.priorities.some((p) => p.id === this.newTask.priorityId)) {
      this.newTask.priorityId = this.priorities[0]?.id || 'pri-1';
    }

    this.tasks = this.taskService.getAll();
    this.applyFilter();
    this.updateUpcomingTasks();
  }

  applyFilters(): void {
    if (this.searchTerm && this.searchTerm.length > 50) {
      this.searchTerm = this.searchTerm.substring(0, 50);
    }
    this.currentPage = 1;
    this.applyFilter();
  }

  applyFilter(): void {
    let filteredList = this.tasks.filter((t) => {
      const matchesSearch =
        !this.searchTerm ||
        t.title.toLocaleLowerCase('tr').includes(this.searchTerm.toLocaleLowerCase('tr')) ||
        (t.description &&
          t.description.toLocaleLowerCase('tr').includes(this.searchTerm.toLocaleLowerCase('tr')));
      const statusOk =
        this.filterStatus === 'all' ? t.status !== 'done' : t.status === this.filterStatus;
      const priorityOk = this.filterPriority === 'all' || t.priorityId === this.filterPriority;
      const categoryOk = this.filterCategory === 'all' || t.categoryId === this.filterCategory;
      const dateOk = !this.filterDate || t.dueDate === this.filterDate;
      return matchesSearch && statusOk && priorityOk && categoryOk && dateOk;
    });

    if (this.sortBy === 'dueDate') {
      filteredList.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    } else if (this.sortBy === 'priority') {
      filteredList.sort((a, b) => {
        const weightA = this.priorities.findIndex((p) => p.id === a.priorityId);
        const weightB = this.priorities.findIndex((p) => p.id === b.priorityId);
        return weightB - weightA;
      });
    } else if (this.sortBy === 'status') {
      const statusWeight = { todo: 1, doing: 2, done: 3 };
      filteredList.sort((a, b) => statusWeight[a.status] - statusWeight[b.status]);
    }

    this.filtered = filteredList;
    this.updatePagination();
  }

  updatePagination(): void {
    const totalPages = Math.ceil(this.filtered.length / this.pageSize) || 1;
    if (this.currentPage > totalPages) {
      this.currentPage = totalPages;
    }
    this.pagedTasks = this.filtered.slice(
      (this.currentPage - 1) * this.pageSize,
      this.currentPage * this.pageSize,
    );
  }

  updateUpcomingPagination(): void {
    const totalPages = Math.ceil(this.upcomingTasks.length / this.pageSize) || 1;
    if (this.upcomingCurrentPage > totalPages) {
      this.upcomingCurrentPage = totalPages;
    }
    this.pagedUpcomingTasks = this.upcomingTasks.slice(
      (this.upcomingCurrentPage - 1) * this.pageSize,
      this.upcomingCurrentPage * this.pageSize,
    );
  }

  changePage(delta: number): void {
    this.currentPage += delta;
    this.updatePagination();
  }

  changeUpcomingPage(delta: number): void {
    this.upcomingCurrentPage += delta;
    this.updateUpcomingPagination();
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = this.paginationService.setPageSize(newSize);
    this.currentPage = 1;
    this.upcomingCurrentPage = 1;
    this.updatePagination();
    this.updateUpcomingPagination();
  }

  get totalPages(): number {
    return Math.ceil(this.filtered.length / this.pageSize) || 1;
  }

  get upcomingTotalPages(): number {
    return Math.ceil(this.upcomingTasks.length / this.pageSize) || 1;
  }

  getPriorityName(id: string): string {
    return getPriorityName(this.priorities, id);
  }

  getCategoryName(id: string): string {
    return getCategoryName(this.categories, id);
  }

  getPriorityColor(id: string): string {
    return getPriorityColor(this.priorities, id);
  }

  getCategoryColor(id: string): string {
    return getCategoryColor(this.categories, id);
  }

  getCategoryIcon(id: string): string {
    return getCategoryIcon(id, this.categories);
  }

  getPriorityIcon(id: string): string {
    return getPriorityIcon(id, this.priorities);
  }

  updateUpcomingTasks(): void {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    this.upcomingTasks = this.tasks
      .filter((t) => {
        if (t.status === 'done' || !t.dueDate) return false;
        const parts = t.dueDate.split('-');
        if (parts.length !== 3) return false;
        const due = new Date(
          parseInt(parts[0], 10),
          parseInt(parts[1], 10) - 1,
          parseInt(parts[2], 10),
        );
        const diffTime = due.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        return diffDays <= 3;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    this.updateUpcomingPagination();
  }

  isValidDate(dateString: string | undefined): boolean {
    return isValidDate(dateString);
  }

  addTask(isBadInput?: boolean): void {
    if (isBadInput) {
      this.showDateErrorModal = true;
      return;
    }
    if (!this.newTask.title || !this.newTask.title.trim()) return;
    if (this.newTask.dueDate && !this.isValidDate(this.newTask.dueDate)) {
      console.error('Geçersiz tarih girildi!');
      return;
    }

    // Force character limits for safety
    let title = this.newTask.title.trim();
    if (title.length > MAX_TITLE_LENGTH) {
      title = title.substring(0, MAX_TITLE_LENGTH);
    }
    let description = (this.newTask.description || '').trim();
    if (description.length > MAX_DESCRIPTION_LENGTH) {
      description = description.substring(0, MAX_DESCRIPTION_LENGTH);
    }

    const task: Task = {
      id: crypto.randomUUID(),
      title: title,
      description: description,
      status: 'todo',
      priorityId: this.newTask.priorityId || this.priorities[0]?.id || 'pri-1',
      dueDate: this.newTask.dueDate || '',
      categoryId: this.newTask.categoryId || this.categories[0]?.id || 'cat-3',
    };
    this.taskService.add(task);
    this.load();
    this.resetNewTaskForm();
  }

  updateTask(isBadInput?: boolean): void {
    if (isBadInput) {
      this.showDateErrorModal = true;
      return;
    }
    if (!this.editingTask || !this.editingTask.title || !this.editingTask.title.trim()) return;
    if (this.editingTask.dueDate && !this.isValidDate(this.editingTask.dueDate)) {
      console.error('Geçersiz tarih girildi!');
      return;
    }

    // Force character limits for safety
    this.editingTask.title = this.editingTask.title.trim();
    if (this.editingTask.title.length > MAX_TITLE_LENGTH) {
      this.editingTask.title = this.editingTask.title.substring(0, MAX_TITLE_LENGTH);
    }
    if (
      this.editingTask.description &&
      this.editingTask.description.length > MAX_DESCRIPTION_LENGTH
    ) {
      this.editingTask.description = this.editingTask.description.substring(
        0,
        MAX_DESCRIPTION_LENGTH,
      );
    }

    // Handle completedAt timestamp
    if (this.editingTask.status === 'done') {
      if (!this.editingTask.completedAt) {
        this.editingTask.completedAt = new Date().toISOString();
      }
    } else {
      this.editingTask.completedAt = undefined;
    }

    this.taskService.update(this.editingTask);
    this.editingTask = null;
    this.load();
  }

  selectTaskForEdit(task: Task): void {
    this.editingTask = { ...task };
  }

  cancelEdit(): void {
    this.editingTask = null;
  }

  /**
   * Toggles the completion status of a task.
   * If marking as done, starts the 4-second delayed completion window.
   * If marking as todo from done, reverts the state immediately.
   *
   * @param task The task to toggle
   */
  toggleStatus(task: Task): void {
    if (task.status === 'done') {
      this.completionService.cancel(task.id);
      task.status = 'todo';
      task.completedAt = undefined;
      this.taskService.update(task);
      this.load();
    } else {
      this.initiateCompletion(task);
    }
  }

  initiateCompletion(task: Task): void {
    this.completionService.schedule(task.id, () => this.finalizeCompletion(task));
  }

  finalizeCompletion(task: Task): void {
    task.status = 'done';
    task.completedAt = new Date().toISOString();
    this.taskService.update(task);
    this.load();
  }

  cancelCompletion(task: Task): void {
    this.completionService.cancel(task.id);
    this.load();
  }

  async toggleNotification(task: Task): Promise<void> {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission !== 'granted') {
        const granted = await this.notificationService.requestAndEnableNotifications();
        if (granted === 'denied') {
          alert(
            'Tarayıcınızdan bildirimleri engellediniz. Lütfen adres çubuğundaki kilit (veya ayarlar) ikonuna tıklayarak bu site için bildirimlere izin verin ve sayfayı yenileyin.',
          );
          return;
        }
        if (!granted) return;
      }
    }
    await this.notificationService.toggleNotification(task, 'task');
    this.load();
  }

  triggerDelete(task: Task): void {
    this.taskToDelete = task;
  }

  confirmMoveToTrash(): void {
    if (this.taskToDelete) {
      this.taskService.moveToTrash(this.taskToDelete);
      if (this.editingTask && this.editingTask.id === this.taskToDelete.id) {
        this.editingTask = null;
      }
      this.taskToDelete = null;
      this.load();
    }
  }

  cancelMoveToTrash(): void {
    this.taskToDelete = null;
  }
}
