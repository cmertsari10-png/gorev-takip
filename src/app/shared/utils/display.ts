import { Category } from '../../core/models/category.model';
import { Priority } from '../../core/models/priority.model';

const DEFAULT_BADGE_COLOR = '#9e9e9e';

const CATEGORY_ICON_MAP: Record<string, string> = {
  İş: 'work',
  Okul: 'school',
  Kişisel: 'person',
  Sağlık: 'favorite',
  Finans: 'payments',
};

const PRIORITY_ICON_MAP: Record<string, string> = {
  Düşük: 'arrow_downward',
  Orta: 'drag_handle',
  Yüksek: 'priority_high',
};

export function getCategoryName(categories: Category[], categoryId: string): string {
  const category = categories.find((c) => c.id === categoryId || c.name === categoryId);
  return category ? category.name : categoryId;
}

export function getPriorityName(priorities: Priority[], priorityId: string): string {
  const priority = priorities.find((p) => p.id === priorityId || p.name === priorityId);
  return priority ? priority.name : priorityId;
}

export function getCategoryColor(categories: Category[], categoryId: string): string {
  const category = categories.find((c) => c.id === categoryId || c.name === categoryId);
  return category ? category.color : DEFAULT_BADGE_COLOR;
}

export function getPriorityColor(priorities: Priority[], priorityId: string): string {
  const priority = priorities.find((p) => p.id === priorityId || p.name === priorityId);
  return priority ? priority.color : DEFAULT_BADGE_COLOR;
}

export function getCategoryIcon(categoryIdOrName: string, categories?: Category[]): string {
  const name = categories ? getCategoryName(categories, categoryIdOrName) : categoryIdOrName;
  return CATEGORY_ICON_MAP[name] || 'label';
}

export function getPriorityIcon(priorityIdOrName: string, priorities?: Priority[]): string {
  const name = priorities ? getPriorityName(priorities, priorityIdOrName) : priorityIdOrName;
  return PRIORITY_ICON_MAP[name] || 'drag_handle';
}
