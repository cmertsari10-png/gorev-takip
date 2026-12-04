import { TestBed } from '@angular/core/testing';
import { FrequencyService } from './frequency.service';
import { Frequency } from '../models/frequency.model';

describe('FrequencyService', () => {
  let service: FrequencyService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    localStorage.clear();
    service = TestBed.inject(FrequencyService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize default frequencies daily and weekly', () => {
    const frequencies = service.getAll();
    expect(frequencies.length).toBe(2);
    expect(frequencies[0].id).toBe('daily');
    expect(frequencies[0].daysInterval).toBe(1);
    expect(frequencies[1].id).toBe('weekly');
    expect(frequencies[1].daysInterval).toBe(7);
  });

  it('should add frequency', () => {
    const freq: Frequency = {
      id: 'custom-freq',
      name: '2 Haftada 1',
      daysInterval: 14,
    };
    service.add(freq);
    const frequencies = service.getAll();
    expect(frequencies.length).toBe(3);
    expect(frequencies[2].id).toBe('custom-freq');
  });

  it('should update frequency', () => {
    const updated: Frequency = {
      id: 'daily',
      name: 'Günlük - Düzenlenmiş',
      daysInterval: 2,
    };
    service.update(updated);
    const frequencies = service.getAll();
    expect(frequencies[0].name).toBe('Günlük - Düzenlenmiş');
    expect(frequencies[0].daysInterval).toBe(2);
  });

  it('should delete frequency', () => {
    service.delete('daily');
    const frequencies = service.getAll();
    expect(frequencies.length).toBe(1);
    expect(frequencies[0].id).toBe('weekly');
  });

  it('should restore defaults in getAll when storage key is missing but preserve empty array', () => {
    localStorage.removeItem('frequencies');
    expect(service.getAll().length).toBe(2);

    service.delete('daily');
    service.delete('weekly');
    expect(service.getAll()).toEqual([]);
  });
});
