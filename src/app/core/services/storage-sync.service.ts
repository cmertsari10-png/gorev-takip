import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { Observable, Subject, filter } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class StorageSyncService implements OnDestroy {
  private readonly changes$ = new Subject<string | null>();
  private readonly listener = (event: StorageEvent): void => {
    this.ngZone.run(() => {
      this.changes$.next(event.key);
    });
  };

  constructor(private ngZone: NgZone) {
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', this.listener);
    }
  }

  onKeys(keys: string[]): Observable<string | null> {
    return this.changes$.pipe(filter((key) => key === null || keys.includes(key)));
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', this.listener);
    }
    this.changes$.complete();
  }
}
