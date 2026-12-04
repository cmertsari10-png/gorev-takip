export interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'doing' | 'done';
  priorityId: string;
  dueDate: string;
  categoryId: string;
  isTrashed?: boolean;
  completedAt?: string;
  notifyEnabled?: boolean;
  notificationSent?: boolean;
}
