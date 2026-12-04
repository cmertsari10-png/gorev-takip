import { Component, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Goal } from '../../core/models/goal.model';
import { GoalService } from '../../core/services/goal.service';
import { NotificationService } from '../../core/services/notification.service';
import { CompletionService } from '../../core/services/completion.service';
import { StorageSyncService } from '../../core/services/storage-sync.service';
import { ThemeService } from '../../core/services/theme.service';
import { PaginationService } from '../../core/services/pagination.service';
import { isOptionalDateValid, MAX_DATE_VALUE, MIN_DATE_VALUE } from '../../shared/utils/date.utils';

@Component({
  selector: 'app-goals',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [CompletionService],
  templateUrl: './goals.html',
  styleUrl: './goals.scss',
})
export class GoalsComponent implements OnInit {
  // --- Properties ---
  goals: Goal[] = [];
  newGoal: Partial<Goal> = {};
  showDateErrorModal = false;
  undoProgressMap: { [id: string]: number } = {};
  pageSize = 10;
  readonly pageSizeOptions: readonly number[];
  currentPage = 1;
  pagedGoals: Goal[] = [];
  searchTerm = '';
  filterDate = '';
  filterStatus = 'all';
  filteredGoals: Goal[] = [];
  editingGoal: Goal | null = null;
  goalToComplete: Goal | null = null;
  previousProgress = 0;
  goalToDelete: Goal | null = null;
  readonly minDate = MIN_DATE_VALUE;
  readonly maxDate = MAX_DATE_VALUE;

  constructor(
    private goalService: GoalService,
    private notificationService: NotificationService,
    public completionService: CompletionService,
    private storageSyncService: StorageSyncService,
    private themeService: ThemeService,
    private paginationService: PaginationService,
  ) {
    this.pageSizeOptions = this.paginationService.options;
    this.pageSize = this.paginationService.getPageSize();
    this.storageSyncService
      .onKeys(['goals', 'pageSize'])
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        this.pageSize = this.paginationService.getPageSize();
        this.goals = this.goalService.getAll();
        this.filterList();
      });
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = this.paginationService.setPageSize(newSize);
    this.currentPage = 1;
    this.filterList();
  }

  // --- Lifecycle Hooks ---
  ngOnInit(): void {
    this.goals = this.goalService.getAll();
    this.filterList();
  }

  get isDarkMode(): boolean {
    return this.themeService.isDarkMode();
  }

  async toggleNotification(goal: Goal): Promise<void> {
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
    await this.notificationService.toggleNotification(goal, 'goal');
    this.goals = this.goalService.getAll();
    this.filterList();
  }

  /**
   * Handles progress changes on the range slider.
   * If the slider is set to 100%, triggers the confirmation modal first.
   *
   * @param goal The goal whose progress changed
   */
  onProgressChange(goal: Goal): void {
    const progressVal = Number(goal.progress || 0);
    goal.progress = progressVal;

    if (progressVal === 100) {
      const oldGoal = this.goalService.getAll().find((g) => g.id === goal.id);
      this.previousProgress = oldGoal ? oldGoal.progress || 0 : 99;
      this.goalToComplete = goal;
    } else {
      this.goalService.update(goal);
    }
  }

  /**
   * Confirms the completion from the slider confirmation modal.
   * Caches previous progress and triggers delayed completion timeout.
   */
  confirmSliderCompletion(): void {
    if (this.goalToComplete) {
      this.undoProgressMap[this.goalToComplete.id] = this.previousProgress;
      this.initiateCompletion(this.goalToComplete);
      this.goalToComplete = null;
    }
  }

  /**
   * Cancels the slider completion confirmation modal, reverting slider to previous progress.
   */
  cancelSliderCompletion(): void {
    if (this.goalToComplete) {
      this.goalToComplete.progress = this.previousProgress;
      this.goalToComplete = null;
    }
  }

  isOptionalGoalDateValid(dateString: string | undefined): boolean {
    return isOptionalDateValid(dateString);
  }

  addGoal(isBadInput?: boolean): void {
    if (isBadInput) {
      this.showDateErrorModal = true;
      return;
    }
    if (!this.newGoal.title || !this.newGoal.title.trim()) return;
    if (this.newGoal.targetDate && !this.isOptionalGoalDateValid(this.newGoal.targetDate)) {
      console.error('Geçersiz hedef tarihi!');
      return;
    }
    const goal: Goal = {
      id: crypto.randomUUID(),
      title: this.newGoal.title.trim(),
      targetDate: this.newGoal.targetDate || '',
      isCompleted: false,
      progress: 0,
      statusNote: '',
    };
    this.goalService.add(goal);
    this.goals = this.goalService.getAll();
    this.newGoal = {};
    this.filterList();
  }

  applyFilters(): void {
    if (this.searchTerm && this.searchTerm.length > 50) {
      this.searchTerm = this.searchTerm.substring(0, 50);
    }
    this.currentPage = 1;
    this.filterList();
  }

  filterList(): void {
    const term = this.searchTerm.toLocaleLowerCase('tr');
    this.filteredGoals = this.goals.filter((g) => {
      const matchesSearch =
        !term ||
        g.title.toLocaleLowerCase('tr').includes(term) ||
        (g.statusNote && g.statusNote.toLocaleLowerCase('tr').includes(term));
      const matchesDate = !this.filterDate || g.targetDate === this.filterDate;
      let matchesStatus = true;
      if (this.filterStatus === 'completed') {
        matchesStatus = g.isCompleted;
      } else if (this.filterStatus === 'active') {
        matchesStatus = !g.isCompleted;
      }
      return matchesSearch && matchesDate && matchesStatus;
    });
    this.updatePagination();
  }

  updateGoal(goal: Goal): void {
    this.goalService.update(goal);
    this.filterList();
  }

  /**
   * Triggers the completion process for a goal.
   *
   * @param goal The goal to mark as completed
   */
  markGoalCompleted(goal: Goal): void {
    this.initiateCompletion(goal);
  }

  /**
   * Initiates the 4-second delay completion timeout for a goal.
   * If running under tests, it runs synchronously.
   *
   * @param goal The goal to complete
   */
  initiateCompletion(goal: Goal): void {
    this.completionService.schedule(
      goal.id,
      () => this.finalizeCompletion(goal),
      () => {
        if (this.undoProgressMap[goal.id] !== undefined) {
          goal.progress = this.undoProgressMap[goal.id];
          delete this.undoProgressMap[goal.id];
        }
      },
    );
  }

  finalizeCompletion(goal: Goal): void {
    goal.isCompleted = true;
    goal.progress = 100;
    if (!goal.statusNote) {
      goal.statusNote = 'Tamamlandı';
    }
    this.goalService.update(goal);
    if (this.undoProgressMap[goal.id] !== undefined) {
      delete this.undoProgressMap[goal.id];
    }
    this.filterList();
  }

  cancelUndoCompletion(goal: Goal): void {
    this.completionService.cancel(goal.id);
    this.filterList();
  }

  openEditModal(goal: Goal): void {
    this.editingGoal = { ...goal };
    if (this.editingGoal.progress === undefined) {
      this.editingGoal.progress = goal.isCompleted ? 100 : 0;
    }
  }

  saveGoalEdit(isBadInput?: boolean): void {
    if (isBadInput) {
      this.showDateErrorModal = true;
      return;
    }
    if (!this.editingGoal || !this.editingGoal.title || !this.editingGoal.title.trim()) return;
    if (this.editingGoal.targetDate && !this.isOptionalGoalDateValid(this.editingGoal.targetDate)) {
      console.error('Geçersiz hedef tarihi!');
      return;
    }
    this.editingGoal.title = this.editingGoal.title.trim();

    const progressVal = Number(this.editingGoal.progress || 0);
    this.editingGoal.progress = progressVal;

    if (progressVal === 100) {
      this.editingGoal.isCompleted = true;
      if (!this.editingGoal.statusNote) {
        this.editingGoal.statusNote = 'Tamamlandı';
      }
    } else {
      this.editingGoal.isCompleted = false;
      if (this.editingGoal.statusNote === 'Tamamlandı') {
        this.editingGoal.statusNote = '';
      }
    }

    this.goalService.update(this.editingGoal);
    this.goals = this.goalService.getAll();
    this.editingGoal = null;
    this.filterList();
  }

  closeModal(): void {
    this.editingGoal = null;
  }

  requestDeleteGoal(goal: Goal): void {
    this.goalToDelete = goal;
  }

  confirmDeleteGoal(): void {
    if (this.goalToDelete) {
      this.deleteGoal(this.goalToDelete.id);
      this.goalToDelete = null;
    }
  }

  cancelDeleteGoal(): void {
    this.goalToDelete = null;
  }

  deleteGoal(id: string): void {
    this.goalService.delete(id);
    this.goals = this.goalService.getAll();
    this.filterList();
  }

  updatePagination(): void {
    const totalPages = this.totalPages;
    if (this.currentPage > totalPages) {
      this.currentPage = totalPages;
    }
    this.pagedGoals = this.filteredGoals.slice(
      (this.currentPage - 1) * this.pageSize,
      this.currentPage * this.pageSize,
    );
  }

  changePage(delta: number): void {
    this.currentPage += delta;
    this.updatePagination();
  }

  get totalPages(): number {
    return Math.ceil(this.filteredGoals.length / this.pageSize) || 1;
  }
}
