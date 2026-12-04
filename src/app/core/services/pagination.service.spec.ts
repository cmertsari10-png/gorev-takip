import { TestBed } from '@angular/core/testing';
import { DEFAULT_PAGE_SIZE, PaginationService } from './pagination.service';
import { TasksComponent } from '../../features/tasks/tasks';
import { TaskService } from './task.service';
import { toLocalDateString } from '../../shared/utils/date.utils';

describe('PaginationService & Dynamic Page Size', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [TasksComponent],
    });
  });

  it('should default to 10 and persist valid page sizes to localStorage', () => {
    const service = TestBed.inject(PaginationService);
    expect(service.getPageSize()).toBe(DEFAULT_PAGE_SIZE);

    service.setPageSize(5);
    expect(service.getPageSize()).toBe(5);
    expect(localStorage.getItem('pageSize')).toBe('5');

    service.setPageSize(50);
    expect(service.getPageSize()).toBe(50);
    expect(localStorage.getItem('pageSize')).toBe('50');
  });

  it('should fallback to default 10 when given an invalid page size', () => {
    const service = TestBed.inject(PaginationService);
    expect(service.setPageSize(0)).toBe(DEFAULT_PAGE_SIZE);
    expect(service.setPageSize(-10)).toBe(DEFAULT_PAGE_SIZE);
    expect(service.setPageSize(999)).toBe(DEFAULT_PAGE_SIZE);
    expect(service.setPageSize(Number.NaN)).toBe(DEFAULT_PAGE_SIZE);
  });

  it('should paginate both main tasks and upcoming tasks dynamically when pageSize changes', () => {
    const taskService = TestBed.inject(TaskService);
    const today = toLocalDateString();

    for (let i = 1; i <= 12; i++) {
      taskService.add({
        id: `pg-${i}`,
        title: `Görev ${i}`,
        description: '',
        status: 'todo',
        priorityId: 'pri-1',
        categoryId: 'cat-1',
        dueDate: today,
      });
    }

    const fixture = TestBed.createComponent(TasksComponent);
    const comp = fixture.componentInstance;
    fixture.detectChanges();

    expect(comp.pageSize).toBe(10);
    expect(comp.pagedTasks.length).toBe(10);
    expect(comp.pagedUpcomingTasks.length).toBe(10);
    expect(comp.totalPages).toBe(2);
    expect(comp.upcomingTotalPages).toBe(2);

    comp.changePage(1);
    comp.changeUpcomingPage(1);
    expect(comp.currentPage).toBe(2);
    expect(comp.upcomingCurrentPage).toBe(2);

    comp.onPageSizeChange(5);
    expect(comp.pageSize).toBe(5);
    expect(comp.currentPage).toBe(1);
    expect(comp.upcomingCurrentPage).toBe(1);
    expect(comp.pagedTasks.length).toBe(5);
    expect(comp.pagedUpcomingTasks.length).toBe(5);
    expect(comp.totalPages).toBe(3);
    expect(comp.upcomingTotalPages).toBe(3);
  });
});
