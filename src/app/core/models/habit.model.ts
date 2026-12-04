export interface Habit {
  id: string;
  name: string;
  frequency: string;
  completedDates: string[];
  targetPerPeriod?: number;
}