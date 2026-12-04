import { TestBed } from '@angular/core/testing';
import { PriorityService } from './priority.service';
import { Priority } from '../models/priority.model';

describe('PriorityService', () => {
  let service: PriorityService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(PriorityService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize 3 default priorities in ascending weight order', () => {
    const priorities = service.getAll();
    expect(priorities.length).toBe(3);
    expect(priorities.map((p) => p.name)).toEqual(['Düşük', 'Orta', 'Yüksek']);
  });

  it('should add, update, and delete priorities', () => {
    const custom: Priority = { id: 'pri-custom', name: 'Acil', color: '#b71c1c' };
    service.add(custom);
    expect(service.getAll().some((p) => p.id === 'pri-custom')).toBe(true);

    service.update({ ...custom, name: 'Kritik' });
    expect(service.getAll().find((p) => p.id === 'pri-custom')?.name).toBe('Kritik');

    service.delete('pri-custom');
    expect(service.getAll().some((p) => p.id === 'pri-custom')).toBe(false);
  });

  it('should not re-seed defaults when user explicitly empties list to []', () => {
    localStorage.setItem('priorities', '[]');
    expect(service.getAll()).toEqual([]);
  });
});
