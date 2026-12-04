import { TestBed } from '@angular/core/testing';
import { StorageSyncService } from './storage-sync.service';

describe('StorageSyncService', () => {
  let service: StorageSyncService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StorageSyncService);
  });

  it('should emit matching storage keys when another tab updates localStorage', () => {
    const received: Array<string | null> = [];
    const sub = service.onKeys(['tasks', 'categories']).subscribe((key) => received.push(key));

    window.dispatchEvent(new StorageEvent('storage', { key: 'tasks', newValue: '[]' }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'habits', newValue: '[]' }));
    window.dispatchEvent(new StorageEvent('storage', { key: 'categories', newValue: '[]' }));
    window.dispatchEvent(new StorageEvent('storage', { key: null }));

    expect(received).toEqual(['tasks', 'categories', null]);
    sub.unsubscribe();
  });
});
