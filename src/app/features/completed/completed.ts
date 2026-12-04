import { Component, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task } from '../../core/models/task.model';
import { Goal } from '../../core/models/goal.model';
import { Habit } from '../../core/models/habit.model';
import { TaskService } from '../../core/services/task.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { GoalService } from '../../core/services/goal.service';
import { HabitService } from '../../core/services/habit.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { StorageSyncService } from '../../core/services/storage-sync.service';
import { PaginationService } from '../../core/services/pagination.service';
import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';
import {
  formatCompletedAt,
  getCompletedAtSortValue,
  isValidDate,
  MAX_DATE_VALUE,
  MIN_DATE_VALUE,
} from '../../shared/utils/date.utils';
import {
  getCategoryColor,
  getCategoryIcon,
  getCategoryName,
  getPriorityColor,
  getPriorityIcon,
  getPriorityName,
} from '../../shared/utils/display';

@Component({
  selector: 'app-completed',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './completed.html',
  styleUrl: './completed.scss',
})
export class CompletedTasksComponent implements OnInit {
  // --- Properties ---
  completedTasks: Task[] = [];
  completedGoals: Goal[] = [];
  completedHabits: Habit[] = [];

  editingTask: Task | null = null;
  taskToDelete: Task | null = null;
  showDateErrorModal = false;

  pageSize = 10;
  readonly pageSizeOptions: readonly number[];
  tasksPage = 1;
  goalsPage = 1;
  habitsPage = 1;

  pagedCompletedTasks: Task[] = [];
  pagedCompletedGoals: Goal[] = [];
  pagedCompletedHabits: Habit[] = [];

  searchTerm = '';
  filteredCompletedTasks: Task[] = [];
  filteredCompletedGoals: Goal[] = [];
  filteredCompletedHabits: Habit[] = [];

  categories: Category[] = [];
  priorities: Priority[] = [];
  readonly minDate = MIN_DATE_VALUE;
  readonly maxDate = MAX_DATE_VALUE;

  constructor(
    private taskService: TaskService,
    private categoryService: CategoryService,
    private priorityService: PriorityService,
    private goalService: GoalService,
    private habitService: HabitService,
    private frequencyService: FrequencyService,
    private storageSyncService: StorageSyncService,
    private paginationService: PaginationService,
  ) {
    this.pageSizeOptions = this.paginationService.options;
    this.pageSize = this.paginationService.getPageSize();
    this.storageSyncService
      .onKeys(['tasks', 'habits', 'goals', 'categories', 'priorities', 'frequencies', 'pageSize'])
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.pageSize = this.paginationService.getPageSize();
        this.load();
      });
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = this.paginationService.setPageSize(newSize);
    this.tasksPage = 1;
    this.goalsPage = 1;
    this.habitsPage = 1;
    this.updatePagination();
  }

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.load();
  }

  /**
   * Loads completed tasks, goals, and habits, and applies the active search/filters.
   */
  load(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();

    this.completedTasks = this.taskService
      .getAll()
      .filter((t) => t.status === 'done')
      .sort(
        (a, b) => getCompletedAtSortValue(b.completedAt) - getCompletedAtSortValue(a.completedAt),
      );

    this.completedGoals = this.goalService.getAll().filter((g) => g.isCompleted);

    this.completedHabits = this.habitService
      .getAll()
      .filter((h) => this.habitService.isPeriodCompleted(h));

    this.filterList();
  }

  applyFilters(): void {
    if (this.searchTerm && this.searchTerm.length > 50) {
      this.searchTerm = this.searchTerm.substring(0, 50);
    }
    this.tasksPage = 1;
    this.goalsPage = 1;
    this.habitsPage = 1;
    this.filterList();
  }

  /**
   * Filters the completed tasks, goals, and habits lists based on the current search term.
   */
  filterList(): void {
    const term = this.searchTerm.toLocaleLowerCase('tr');

    // Filter Tasks
    this.filteredCompletedTasks = this.completedTasks.filter(
      (t) =>
        !term ||
        t.title.toLocaleLowerCase('tr').includes(term) ||
        (t.description && t.description.toLocaleLowerCase('tr').includes(term)),
    );

    // Filter Goals
    this.filteredCompletedGoals = this.completedGoals.filter(
      (g) =>
        !term ||
        g.title.toLocaleLowerCase('tr').includes(term) ||
        (g.statusNote && g.statusNote.toLocaleLowerCase('tr').includes(term)),
    );

    // Filter Habits
    this.filteredCompletedHabits = this.completedHabits.filter(
      (h) => !term || h.name.toLocaleLowerCase('tr').includes(term),
    );

    this.updatePagination();
  }

  /**
   * Re-evaluates current page sizes and slices the filtered lists to populate the current page's view datasets.
   */
  updatePagination(): void {
    // Tasks Pagination
    const totalTasksPages = this.getTasksTotalPages();
    if (this.tasksPage > totalTasksPages) {
      this.tasksPage = totalTasksPages;
    }
    this.pagedCompletedTasks = this.filteredCompletedTasks.slice(
      (this.tasksPage - 1) * this.pageSize,
      this.tasksPage * this.pageSize,
    );

    // Goals Pagination
    const totalGoalsPages = this.getGoalsTotalPages();
    if (this.goalsPage > totalGoalsPages) {
      this.goalsPage = totalGoalsPages;
    }
    this.pagedCompletedGoals = this.filteredCompletedGoals.slice(
      (this.goalsPage - 1) * this.pageSize,
      this.goalsPage * this.pageSize,
    );

    // Habits Pagination
    const totalHabitsPages = this.getHabitsTotalPages();
    if (this.habitsPage > totalHabitsPages) {
      this.habitsPage = totalHabitsPages;
    }
    this.pagedCompletedHabits = this.filteredCompletedHabits.slice(
      (this.habitsPage - 1) * this.pageSize,
      this.habitsPage * this.pageSize,
    );
  }

  changePage(type: 'tasks' | 'goals' | 'habits', delta: number): void {
    if (type === 'tasks') {
      this.tasksPage += delta;
    } else if (type === 'goals') {
      this.goalsPage += delta;
    } else if (type === 'habits') {
      this.habitsPage += delta;
    }
    this.updatePagination();
  }

  getTasksTotalPages(): number {
    return Math.ceil(this.filteredCompletedTasks.length / this.pageSize) || 1;
  }

  getGoalsTotalPages(): number {
    return Math.ceil(this.filteredCompletedGoals.length / this.pageSize) || 1;
  }

  getHabitsTotalPages(): number {
    return Math.ceil(this.filteredCompletedHabits.length / this.pageSize) || 1;
  }

  getHabitRate(habit: Habit): number {
    return this.habitService.getRate(habit);
  }

  getFrequencyName(frequencyId: string): string {
    const freq = this.frequencyService.getById(frequencyId);
    return freq ? freq.name : frequencyId;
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

  isValidDate(dateString: string | undefined): boolean {
    return isValidDate(dateString);
  }

  /**
   * Persists changes made in the task editing modal.
   * Validates date formats and clamps titles/descriptions within character limits.
   *
   * @param isBadInput Optional flag indicating browser reported invalid date input
   */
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

    this.editingTask.title = this.editingTask.title.trim();
    if (this.editingTask.title.length > 35) {
      this.editingTask.title = this.editingTask.title.substring(0, 35);
    }
    if (this.editingTask.description && this.editingTask.description.length > 200) {
      this.editingTask.description = this.editingTask.description.substring(0, 200);
    }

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

  formatCompletedAt(completedAt?: string): string {
    return formatCompletedAt(completedAt);
  }

  toggleStatus(task: Task): void {
    if (task.status === 'done') {
      task.status = 'todo';
      task.completedAt = undefined;
    } else {
      task.status = 'done';
      task.completedAt = new Date().toISOString();
    }
    this.taskService.update(task);
    this.load();
  }

  triggerDelete(task: Task): void {
    this.taskToDelete = task;
  }

  /**
   * Confirms moving the selected completed task to the trash archive.
   */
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
