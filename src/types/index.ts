export interface Teacher {
  id: string;
  name: string;
  email: string;
  department: string;
  availability: TimeBlock[];
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  hoursPerWeek: number;
  department: string;
}

export interface Room {
  id: string;
  name: string;
  capacity: number;
  type: string;
}

export interface Section {
  id: string;
  name: string;
  grade: string;
  yearLevel?: 1 | 2 | 3 | 4; // 1st to 4th year
  studentCount: number;
  department: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  color: string;
}

export interface TimeBlock {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday';
  startTime: string;
  endTime: string;
}

export interface ScheduleEntry {
  id: string;
  teacherId: string;
  subjectId: string;
  roomId: string;
  sectionId: string;
  day: string;
  startTime: string;
  endTime: string;
  conflicts?: string[];
}

export interface Constraint {
  teacherAvailability: Record<string, TimeBlock[]>;
  roomCapacities: Record<string, number>;
  subjectHours: Record<string, number>;
  breakPeriods: TimeBlock[];
}

export type ViewFilter = {
  departments: string[];
  teachers: string[];
  rooms: string[];
  sections: string[];
};

export interface ScheduleVersion {
  id: string;
  name: string;
  description?: string;
  schedule: ScheduleEntry[];
  createdAt: Date;
  createdBy: string;
  isActive: boolean;
  changesSummary?: {
    added: number;
    removed: number;
    modified: number;
  };
}

export interface ScheduleChange {
  id: string;
  versionId: string;
  type: 'added' | 'removed' | 'modified';
  entry: ScheduleEntry;
  previousEntry?: ScheduleEntry;
  timestamp: Date;
}

export interface SystemSettings {
  // General Settings
  autoSave: boolean;
  darkMode: boolean;
  compactView: boolean;
  
  // Academic Year Settings
  academicYear: string;
  semester: 'First' | 'Second' | 'Summer';
  semesterStartDate: string;
  semesterEndDate: string;
  
  // Time Configuration
  use24HourFormat: boolean;
  includeWeekends: boolean;
  automaticBreaks: boolean;
  defaultClassDuration: number; // in minutes
  breakDuration: number; // in minutes
  defaultTimeSlots: string[];
  workingDays: string[];
  
  // Scheduling Preferences
  maxClassesPerDay: number;
  maxConsecutiveClasses: number;
  preferredStartTime: string;
  preferredEndTime: string;
  lunchBreakStart: string;
  lunchBreakEnd: string;
  
  // Notification Settings
  conflictAlerts: boolean;
  generationComplete: boolean;
  emailReports: boolean;
  notificationEmail: string;
  
  // Algorithm Settings
  defaultPopulationSize: number;
  defaultGenerations: number;
  defaultMutationRate: number;
  yearLevelPriority: boolean;
}
