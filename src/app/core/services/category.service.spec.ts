import { TestBed } from '@angular/core/testing';
import { CategoryService } from './category.service';
import { Category } from '../models/category.model';

describe('CategoryService', () => {
  let service: CategoryService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(CategoryService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize 5 default categories when key is absent', () => {
    const categories = service.getAll();
    expect(categories.length).toBe(5);
    expect(categories.map((c) => c.name)).toEqual(['İş', 'Okul', 'Kişisel', 'Sağlık', 'Finans']);
  });

  it('should add, update, and delete categories', () => {
    const custom: Category = { id: 'cat-custom', name: 'Spor', color: '#009688' };
    service.add(custom);
    expect(service.getAll().some((c) => c.id === 'cat-custom')).toBe(true);

    service.update({ ...custom, name: 'Fitness' });
    expect(service.getAll().find((c) => c.id === 'cat-custom')?.name).toBe('Fitness');

    service.delete('cat-custom');
    expect(service.getAll().some((c) => c.id === 'cat-custom')).toBe(false);
  });

  it('should not re-seed defaults when user explicitly empties list to []', () => {
    localStorage.setItem('categories', '[]');
    expect(service.getAll()).toEqual([]);
  });
});
