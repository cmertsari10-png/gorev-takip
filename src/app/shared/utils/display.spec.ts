import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';
import {
  getCategoryColor,
  getCategoryIcon,
  getCategoryName,
  getPriorityColor,
  getPriorityIcon,
  getPriorityName,
} from './display';

describe('display utils', () => {
  const categories: Category[] = [
    { id: 'cat-1', name: 'İş', color: '#3f51b5' },
    { id: 'cat-2', name: 'Özel', color: '#009688' },
  ];

  const priorities: Priority[] = [
    { id: 'pri-1', name: 'Düşük', color: '#4caf50' },
    { id: 'pri-3', name: 'Yüksek', color: '#e53935' },
  ];

  it('should resolve category and priority display names by id', () => {
    expect(getCategoryName(categories, 'cat-1')).toBe('İş');
    expect(getCategoryName(categories, 'cat-2')).toBe('Özel');
    expect(getPriorityName(priorities, 'pri-1')).toBe('Düşük');
    expect(getPriorityName(priorities, 'pri-3')).toBe('Yüksek');
  });

  it('should return configured category color by id or default gray fallback', () => {
    expect(getCategoryColor(categories, 'cat-1')).toBe('#3f51b5');
    expect(getCategoryColor(categories, 'cat-2')).toBe('#009688');
    expect(getCategoryColor(categories, 'unknown-id')).toBe('#9e9e9e');
  });

  it('should return configured priority color by id or default gray fallback', () => {
    expect(getPriorityColor(priorities, 'pri-1')).toBe('#4caf50');
    expect(getPriorityColor(priorities, 'pri-3')).toBe('#e53935');
    expect(getPriorityColor(priorities, 'unknown-id')).toBe('#9e9e9e');
  });

  it('should return Material Symbols icon names for default and custom categories and priorities', () => {
    expect(getCategoryIcon('cat-1', categories)).toBe('work');
    expect(getCategoryIcon('cat-2', categories)).toBe('label');
    expect(getPriorityIcon('pri-1', priorities)).toBe('arrow_downward');
    expect(getPriorityIcon('pri-3', priorities)).toBe('priority_high');
    expect(getPriorityIcon('unknown', priorities)).toBe('drag_handle');
  });
});
