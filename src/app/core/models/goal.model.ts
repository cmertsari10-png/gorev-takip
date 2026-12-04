export interface Goal {
  id: string;
  title: string;
  targetDate: string;
  progress?: number;
  isCompleted: boolean;
  statusNote?: string;
  notifyEnabled?: boolean;
  notificationSent?: boolean;
}