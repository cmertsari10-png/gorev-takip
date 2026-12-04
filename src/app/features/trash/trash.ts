import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Task } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { StorageSyncService } from '../../core/services/storage-sync.service';
import { PaginationService } from '../../core/services/pagination.service';
import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';
import {
  getCategoryColor,
  getCategoryIcon,
  getCategoryName,
  getPriorityColor,
  getPriorityIcon,
  getPriorityName,
} from '../../shared/utils/display';

@Component({
  selector: 'app-trash',
  standalone: true,
  imports: [RouterModule, FormsModule],
  templateUrl: './trash.html',
  styleUrl: './trash.scss',
})
export class TrashComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly categoryService = inject(CategoryService);
  private readonly priorityService = inject(PriorityService);
  private readonly storageSyncService = inject(StorageSyncService);
  private readonly paginationService = inject(PaginationService);

  constructor() {
    this.storageSyncService
      .onKeys(['tasks', 'categories', 'priorities', 'pageSize'])
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.load());
  }

  readonly pageSizeOptions = this.paginationService.options;
  readonly pageSize = this.paginationService.pageSize;
  readonly trashedTasks = signal<Task[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly priorities = signal<Priority[]>([]);
  readonly permanentTaskToDelete = signal<Task | null>(null);
  readonly showEmptyTrashModal = signal(false);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);

  readonly filteredTrashedTasks = computed(() => {
    const term = this.searchTerm().toLocaleLowerCase('tr');
    return this.trashedTasks().filter(
      (t) =>
        !term ||
        t.title.toLocaleLowerCase('tr').includes(term) ||
        (t.description && t.description.toLocaleLowerCase('tr').includes(term)),
    );
  });

  readonly totalPages = computed(
    () => Math.ceil(this.filteredTrashedTasks().length / this.pageSize()) || 1,
  );

  readonly pagedTrashedTasks = computed(() => {
    const safePage = Math.min(this.currentPage(), this.totalPages());
    return this.filteredTrashedTasks().slice(
      (safePage - 1) * this.pageSize(),
      safePage * this.pageSize(),
    );
  });

  onPageSizeChange(newSize: number): void {
    this.paginationService.setPageSize(newSize);
    this.currentPage.set(1);
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.categories.set(this.categoryService.getAll());
    this.priorities.set(this.priorityService.getAll());
    this.trashedTasks.set(this.taskService.getTrashedTasks());
    if (this.currentPage() > this.totalPages()) {
      this.currentPage.set(this.totalPages());
    }
  }

  getPriorityName(id: string): string {
    return getPriorityName(this.priorities(), id);
  }

  getCategoryName(id: string): string {
    return getCategoryName(this.categories(), id);
  }

  getPriorityColor(id: string): string {
    return getPriorityColor(this.priorities(), id);
  }

  getCategoryColor(id: string): string {
    return getCategoryColor(this.categories(), id);
  }

  getCategoryIcon(id: string): string {
    return getCategoryIcon(id, this.categories());
  }

  getPriorityIcon(id: string): string {
    return getPriorityIcon(id, this.priorities());
  }

  restoreTask(task: Task): void {
    this.taskService.update({ ...task, isTrashed: false });
    this.load();
  }

  triggerPermanentDelete(task: Task): void {
    this.permanentTaskToDelete.set(task);
  }

  confirmPermanentDelete(): void {
    const target = this.permanentTaskToDelete();
    if (target) {
      this.taskService.hardDelete(target.id);
      this.permanentTaskToDelete.set(null);
      this.load();
    }
  }

  cancelPermanentDelete(): void {
    this.permanentTaskToDelete.set(null);
  }

  onSearchChange(value: string): void {
    const clamped = value.length > 50 ? value.substring(0, 50) : value;
    this.searchTerm.set(clamped);
    this.currentPage.set(1);
  }

  changePage(delta: number): void {
    const next = Math.max(1, Math.min(this.totalPages(), this.currentPage() + delta));
    this.currentPage.set(next);
  }

  emptyTrash(): void {
    this.taskService.emptyTrash();
    this.showEmptyTrashModal.set(false);
    this.load();
  }
}
