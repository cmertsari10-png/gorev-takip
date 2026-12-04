import { vi } from 'vitest';
import { CompletionService } from './completion.service';

describe('CompletionService', () => {
  let service: CompletionService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new CompletionService();
  });

  afterEach(() => {
    service.ngOnDestroy();
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('should finalize only after the 4-second delay elapses', () => {
    const finalize = vi.fn();
    service.schedule('item-1', finalize);

    expect(service.isPending('item-1')).toBe(true);
    vi.advanceTimersByTime(3999);
    expect(finalize).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(finalize).toHaveBeenCalledTimes(1);
    expect(service.isPending('item-1')).toBe(false);
  });

  it('should cancel pending completion and invoke onCancel without finalizing', () => {
    const finalize = vi.fn();
    const cancelCallback = vi.fn();
    service.schedule('item-2', finalize, cancelCallback);

    vi.advanceTimersByTime(2000);
    const canceled = service.cancel('item-2');

    expect(canceled).toBe(true);
    expect(service.isPending('item-2')).toBe(false);
    expect(cancelCallback).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(4000);
    expect(finalize).not.toHaveBeenCalled();
  });

  it('should clear all pending timers on ngOnDestroy without finalizing', () => {
    const finalizeA = vi.fn();
    const finalizeB = vi.fn();
    service.schedule('a', finalizeA);
    service.schedule('b', finalizeB);

    service.ngOnDestroy();
    expect(service.isPending('a')).toBe(false);
    expect(service.isPending('b')).toBe(false);

    vi.advanceTimersByTime(5000);
    expect(finalizeA).not.toHaveBeenCalled();
    expect(finalizeB).not.toHaveBeenCalled();
  });
});
