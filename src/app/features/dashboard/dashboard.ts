import { Component, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Task } from '../../core/models/task.model';
import { TaskService } from '../../core/services/task.service';
import { HabitService } from '../../core/services/habit.service';
import { GoalService } from '../../core/services/goal.service';
import { CategoryService } from '../../core/services/category.service';
import { PriorityService } from '../../core/services/priority.service';
import { FrequencyService } from '../../core/services/frequency.service';
import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';
import { Habit } from '../../core/models/habit.model';
import { Goal } from '../../core/models/goal.model';
import { Frequency } from '../../core/models/frequency.model';
import { NotificationService } from '../../core/services/notification.service';
import { CompletionService } from '../../core/services/completion.service';
import { StorageSyncService } from '../../core/services/storage-sync.service';
import { PaginationService } from '../../core/services/pagination.service';
import {
  formatCompletedTime,
  isCompletedToday,
  isValidDate,
  MAX_DATE_VALUE,
  MIN_DATE_VALUE,
  toLocalDateString,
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
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [CompletionService],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent implements OnInit {
  // --- Properties ---
  totalTasks = 0;
  doneTasks = 0;
  totalHabits = 0;
  completedTodayHabits = 0;
  avgGoalProgress = 0;
  todayTasks: Task[] = [];
  editingTask: Task | null = null;
  taskToDelete: Task | null = null;
  showDateErrorModal = false;
  habits: Habit[] = [];
  goals: Goal[] = [];
  todayCompletedTasks: Task[] = [];
  editingHabit: Habit | null = null;
  frequencies: Frequency[] = [];
  searchTerm = '';
  filteredTodayTasks: Task[] = [];
  filteredHabits: Habit[] = [];
  filteredGoals: Goal[] = [];
  filteredTodayCompletedTasks: Task[] = [];
  pageSize = 10;
  readonly pageSizeOptions: readonly number[];
  tasksPage = 1;
  habitsPage = 1;
  goalsPage = 1;
  completedPage = 1;
  pagedDashboardTasks: Task[] = [];
  pagedDashboardHabits: Habit[] = [];
  pagedDashboardGoals: Goal[] = [];
  pagedDashboardCompletedTasks: Task[] = [];
  categories: Category[] = [];
  priorities: Priority[] = [];
  readonly minDate = MIN_DATE_VALUE;
  readonly maxDate = MAX_DATE_VALUE;

  constructor(
    private taskService: TaskService,
    private habitService: HabitService,
    private goalService: GoalService,
    private categoryService: CategoryService,
    private priorityService: PriorityService,
    private frequencyService: FrequencyService,
    private notificationService: NotificationService,
    public completionService: CompletionService,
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
        this.loadDashboardData();
      });
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = this.paginationService.setPageSize(newSize);
    this.tasksPage = 1;
    this.habitsPage = 1;
    this.goalsPage = 1;
    this.completedPage = 1;
    this.updatePagination();
  }

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.loadDashboardData();
  }

  /**
   * Loads all statistics, tasks, habits, and goals data to populate the dashboard metrics.
   */
  loadDashboardData(): void {
    this.categories = this.categoryService.getAll();
    this.priorities = this.priorityService.getAll();
    this.frequencies = this.frequencyService.getAll();
    const tasks = this.taskService.getAll();
    this.totalTasks = tasks.length;
    this.doneTasks = tasks.filter((t) => t.status === 'done').length;

    // Filter tasks where status is not done and dueDate is today or past
    const todayStr = toLocalDateString();
    this.todayTasks = tasks
      .filter((t) => t.status !== 'done' && t.dueDate && t.dueDate <= todayStr)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    this.habits = this.habitService.getAll();
    this.totalHabits = this.habits.length;
    this.completedTodayHabits = this.habits.filter((h) =>
      this.habitService.isPeriodCompleted(h),
    ).length;

    this.goals = this.goalService.getAll();
    const totalProgress = this.goals.reduce((acc, g) => acc + (g.progress || 0), 0);
    this.avgGoalProgress = this.goals.length ? Math.round(totalProgress / this.goals.length) : 0;

    this.todayCompletedTasks = tasks.filter(
      (t) => t.status === 'done' && isCompletedToday(t.completedAt),
    );
    this.filterList();
  }

  updateGoal(goal: Goal): void {
    this.goalService.update(goal);
    this.loadDashboardData();
  }

  /**
   * Triggers the completion process for the given goal.
   */
  markGoalCompleted(goal: Goal): void {
    this.initiateGoalCompletion(goal);
  }

  /**
   * Initiates the 4-second delay completion timeout for a goal.
   * If running under tests, it runs synchronously.
   */
  initiateGoalCompletion(goal: Goal): void {
    this.completionService.schedule(goal.id, () => this.finalizeGoalCompletion(goal));
  }

  finalizeGoalCompletion(goal: Goal): void {
    goal.isCompleted = true;
    goal.progress = 100;
    if (!goal.statusNote) {
      goal.statusNote = 'Tamamlandı';
    }
    this.goalService.update(goal);
    this.loadDashboardData();
  }

  cancelGoalCompletion(goal: Goal): void {
    this.completionService.cancel(goal.id);
    this.loadDashboardData();
  }

  markHabitDone(habit: Habit): void {
    if (!this.habitService.isPeriodCompleted(habit)) {
      this.initiateHabitCompletion(habit);
    }
  }

  initiateHabitCompletion(habit: Habit): void {
    this.completionService.schedule(habit.id, () => this.finalizeHabitCompletion(habit));
  }

  finalizeHabitCompletion(habit: Habit): void {
    habit.completedDates.push(new Date().toISOString());
    this.habitService.update(habit);
    this.loadDashboardData();
  }

  cancelHabitCompletion(habit: Habit): void {
    this.completionService.cancel(habit.id);
    this.loadDashboardData();
  }

  openHabitEditModal(habit: Habit): void {
    this.editingHabit = { ...habit };
  }

  saveHabitEdit(): void {
    if (!this.editingHabit || !this.editingHabit.name || !this.editingHabit.name.trim()) return;
    this.editingHabit.name = this.editingHabit.name.trim();
    this.editingHabit.targetPerPeriod = Math.max(
      1,
      Math.floor(Number(this.editingHabit.targetPerPeriod) || 1),
    );
    this.habitService.update(this.editingHabit);
    this.editingHabit = null;
    this.loadDashboardData();
  }

  closeHabitModal(): void {
    this.editingHabit = null;
  }

  getCurrentPeriodCompletions(habit: Habit): number {
    return this.habitService.getCurrentPeriodCompletions(habit);
  }

  isPeriodCompleted(habit: Habit): boolean {
    return this.habitService.isPeriodCompleted(habit);
  }

  getPeriodPercent(habit: Habit): number {
    return this.habitService.getPeriodPercent(habit);
  }

  getHabitStreak(habit: Habit): number {
    return this.habitService.getStreak(habit);
  }

  getFrequencyName(frequencyId: string): string {
    const freq = this.frequencyService.getById(frequencyId);
    if (freq) return freq.name;
    return frequencyId === 'weekly' ? 'Haftalık' : 'Günlük';
  }

  /**
   * Toggles the status of a task between completed and todo.
   * If completing, triggers the delayed timeout workflow.
   */
  toggleTaskStatus(task: Task): void {
    if (task.status === 'done') {
      this.completionService.cancel(task.id);
      task.status = 'todo';
      task.completedAt = undefined;
      this.taskService.update(task);
      this.loadDashboardData();
    } else {
      this.initiateTaskCompletion(task);
    }
  }

  initiateTaskCompletion(task: Task): void {
    this.completionService.schedule(task.id, () => this.finalizeTaskCompletion(task));
  }

  finalizeTaskCompletion(task: Task): void {
    task.status = 'done';
    task.completedAt = new Date().toISOString();
    this.taskService.update(task);
    this.loadDashboardData();
  }

  formatCompletedTime(completedAt?: string): string {
    return formatCompletedTime(completedAt);
  }

  cancelTaskCompletion(task: Task): void {
    this.completionService.cancel(task.id);
    this.loadDashboardData();
  }

  async toggleNotification(item: Task | Goal, type: 'task' | 'goal'): Promise<void> {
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
    await this.notificationService.toggleNotification(item, type);
    this.loadDashboardData();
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
      this.loadDashboardData();
    }
  }

  cancelMoveToTrash(): void {
    this.taskToDelete = null;
  }

  editTask(task: Task): void {
    this.editingTask = { ...task };
  }

  isValidDate(dateString: string | undefined): boolean {
    return isValidDate(dateString);
  }

  saveEdit(isBadInput?: boolean): void {
    if (this.editingTask) {
      if (isBadInput) {
        this.showDateErrorModal = true;
        return;
      }
      if (!this.editingTask.title || !this.editingTask.title.trim()) {
        return;
      }
      if (this.editingTask.dueDate && !this.isValidDate(this.editingTask.dueDate)) {
        console.error('Geçersiz tarih girildi!');
        return;
      }

      // Force character limits for safety
      this.editingTask.title = this.editingTask.title.trim();
      if (this.editingTask.title.length > 35) {
        this.editingTask.title = this.editingTask.title.substring(0, 35);
      }
      if (this.editingTask.description && this.editingTask.description.length > 200) {
        this.editingTask.description = this.editingTask.description.substring(0, 200);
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
      this.loadDashboardData();
    }
  }

  cancelEdit(): void {
    this.editingTask = null;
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

  applyFilters(): void {
    if (this.searchTerm && this.searchTerm.length > 50) {
      this.searchTerm = this.searchTerm.substring(0, 50);
    }
    this.tasksPage = 1;
    this.habitsPage = 1;
    this.goalsPage = 1;
    this.completedPage = 1;
    this.filterList();
  }

  filterList(): void {
    const term = this.searchTerm.toLocaleLowerCase('tr');

    this.filteredTodayTasks = this.todayTasks.filter(
      (t) =>
        !term ||
        t.title.toLocaleLowerCase('tr').includes(term) ||
        (t.description && t.description.toLocaleLowerCase('tr').includes(term)),
    );

    this.filteredHabits = this.habits.filter(
      (h) => !term || h.name.toLocaleLowerCase('tr').includes(term),
    );

    this.filteredGoals = this.goals.filter(
      (g) =>
        !term ||
        g.title.toLocaleLowerCase('tr').includes(term) ||
        (g.statusNote && g.statusNote.toLocaleLowerCase('tr').includes(term)),
    );

    this.filteredTodayCompletedTasks = this.todayCompletedTasks.filter(
      (t) =>
        !term ||
        t.title.toLocaleLowerCase('tr').includes(term) ||
        (t.description && t.description.toLocaleLowerCase('tr').includes(term)),
    );

    this.updatePagination();
  }

  updatePagination(): void {
    // 1. Tasks
    const tasksTotalPages = this.tasksTotalPages;
    if (this.tasksPage > tasksTotalPages) this.tasksPage = tasksTotalPages;
    this.pagedDashboardTasks = this.filteredTodayTasks.slice(
      (this.tasksPage - 1) * this.pageSize,
      this.tasksPage * this.pageSize,
    );

    // 2. Habits
    const habitsTotalPages = this.habitsTotalPages;
    if (this.habitsPage > habitsTotalPages) this.habitsPage = habitsTotalPages;
    this.pagedDashboardHabits = this.filteredHabits.slice(
      (this.habitsPage - 1) * this.pageSize,
      this.habitsPage * this.pageSize,
    );

    // 3. Goals
    const goalsTotalPages = this.goalsTotalPages;
    if (this.goalsPage > goalsTotalPages) this.goalsPage = goalsTotalPages;
    this.pagedDashboardGoals = this.filteredGoals.slice(
      (this.goalsPage - 1) * this.pageSize,
      this.goalsPage * this.pageSize,
    );

    // 4. Completed
    const completedTotalPages = this.completedTotalPages;
    if (this.completedPage > completedTotalPages) this.completedPage = completedTotalPages;
    this.pagedDashboardCompletedTasks = this.filteredTodayCompletedTasks.slice(
      (this.completedPage - 1) * this.pageSize,
      this.completedPage * this.pageSize,
    );
  }

  changeTasksPage(delta: number): void {
    this.tasksPage += delta;
    this.updatePagination();
  }
  get tasksTotalPages(): number {
    return Math.ceil(this.filteredTodayTasks.length / this.pageSize) || 1;
  }

  changeHabitsPage(delta: number): void {
    this.habitsPage += delta;
    this.updatePagination();
  }
  get habitsTotalPages(): number {
    return Math.ceil(this.filteredHabits.length / this.pageSize) || 1;
  }

  changeGoalsPage(delta: number): void {
    this.goalsPage += delta;
    this.updatePagination();
  }
  get goalsTotalPages(): number {
    return Math.ceil(this.filteredGoals.length / this.pageSize) || 1;
  }

  changeCompletedPage(delta: number): void {
    this.completedPage += delta;
    this.updatePagination();
  }
  get completedTotalPages(): number {
    return Math.ceil(this.filteredTodayCompletedTasks.length / this.pageSize) || 1;
  }
}
