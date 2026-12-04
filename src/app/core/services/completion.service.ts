import { Injectable, OnDestroy } from '@angular/core';

interface PendingEntry {
  timerId: ReturnType<typeof setTimeout>;
  onCancel?: () => void;
}

@Injectable()
export class CompletionService implements OnDestroy {
  static readonly DEFAULT_DELAY_MS = 4000;

  private readonly pending = new Map<string, PendingEntry>();

  isPending(id: string): boolean {
    return this.pending.has(id);
  }

  schedule(
    id: string,
    onFinalize: () => void,
    onCancel?: () => void,
    delayMs: number = CompletionService.DEFAULT_DELAY_MS,
  ): void {
    const existing = this.pending.get(id);
    if (existing) {
      clearTimeout(existing.timerId);
    }

    const timerId = setTimeout(() => {
      this.pending.delete(id);
      onFinalize();
    }, delayMs);

    this.pending.set(id, { timerId, onCancel });
  }

  cancel(id: string): boolean {
    const entry = this.pending.get(id);
    if (!entry) return false;

    clearTimeout(entry.timerId);
    this.pending.delete(id);
    entry.onCancel?.();
    return true;
  }

  cancelAll(): void {
    for (const entry of this.pending.values()) {
      clearTimeout(entry.timerId);
    }
    this.pending.clear();
  }

  ngOnDestroy(): void {
    this.cancelAll();
  }
}
