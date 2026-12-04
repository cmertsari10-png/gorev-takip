import { Injectable, signal } from '@angular/core';
import { StorageSyncService } from './storage-sync.service';

export const PAGE_SIZE_OPTIONS = [5, 10, 20, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;
const STORAGE_KEY = 'pageSize';

@Injectable({ providedIn: 'root' })
export class PaginationService {
  readonly options = PAGE_SIZE_OPTIONS;
  readonly pageSize = signal<number>(this.readStoredPageSize());

  constructor(private storageSyncService: StorageSyncService) {
    this.storageSyncService.onKeys([STORAGE_KEY]).subscribe(() => {
      this.pageSize.set(this.readStoredPageSize());
    });
  }

  private readStoredPageSize(): number {
    if (typeof localStorage === 'undefined') {
      return DEFAULT_PAGE_SIZE;
    }
    const raw = Number(localStorage.getItem(STORAGE_KEY));
    return (PAGE_SIZE_OPTIONS as readonly number[]).includes(raw) ? raw : DEFAULT_PAGE_SIZE;
  }

  getPageSize(): number {
    return this.pageSize();
  }

  setPageSize(size: number): number {
    const num = Number(size);
    const valid = (PAGE_SIZE_OPTIONS as readonly number[]).includes(num) ? num : DEFAULT_PAGE_SIZE;
    this.pageSize.set(valid);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem(STORAGE_KEY, String(valid));
      } catch {
        // Ignore storage quota errors
      }
    }
    return valid;
  }
}
