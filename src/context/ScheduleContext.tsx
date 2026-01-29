import React, { createContext, useContext, useState, ReactNode } from 'react';
import { Teacher, Subject, Room, Section, Department, ScheduleEntry, Constraint, ViewFilter, ScheduleVersion, ScheduleChange } from '@/types';

interface ScheduleContextType {
  teachers: Teacher[];
  subjects: Subject[];
  rooms: Room[];
  sections: Section[];
  departments: Department[];
  schedule: ScheduleEntry[];
  constraints: Constraint;
  viewFilter: ViewFilter;
  scheduleVersions: ScheduleVersion[];
  currentVersionId: string | null;
  setTeachers: (teachers: Teacher[]) => void;
  setSubjects: (subjects: Subject[]) => void;
  setRooms: (rooms: Room[]) => void;
  setSections: (sections: Section[]) => void;
  setDepartments: (departments: Department[]) => void;
  setSchedule: (schedule: ScheduleEntry[]) => void;
  setConstraints: (constraints: Constraint) => void;
  setViewFilter: (filter: ViewFilter) => void;
  addTeacher: (teacher: Teacher) => void;
  addSubject: (subject: Subject) => void;
  addRoom: (room: Room) => void;
  addSection: (section: Section) => void;
  addDepartment: (department: Department) => void;
  updateTeacher: (id: string, teacher: Partial<Teacher>) => void;
  updateSubject: (id: string, subject: Partial<Subject>) => void;
  updateRoom: (id: string, room: Partial<Room>) => void;
  updateSection: (id: string, section: Partial<Section>) => void;
  updateDepartment: (id: string, department: Partial<Department>) => void;
  deleteTeacher: (id: string) => void;
  deleteSubject: (id: string) => void;
  deleteRoom: (id: string) => void;
  deleteSection: (id: string) => void;
  deleteDepartment: (id: string) => void;
  saveScheduleVersion: (name: string, description?: string, createdBy?: string) => ScheduleVersion;
  loadScheduleVersion: (versionId: string) => void;
  deleteScheduleVersion: (versionId: string) => void;
  getVersionChanges: (versionId: string) => ScheduleChange[];
  rollbackToVersion: (versionId: string) => void;
  compareVersions: (versionId1: string, versionId2: string) => { added: ScheduleEntry[]; removed: ScheduleEntry[]; modified: { old: ScheduleEntry; new: ScheduleEntry }[] };
}

const ScheduleContext = createContext<ScheduleContextType | undefined>(undefined);

export const useSchedule = () => {
  const context = useContext(ScheduleContext);
  if (!context) {
    throw new Error('useSchedule must be used within a ScheduleProvider');
  }
  return context;
};

export const ScheduleProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [sections, setSections] = useState<Section[]>([]);
  const [departments, setDepartments] = useState<Department[]>([
    { id: '1', name: 'Science', code: 'SCI', color: 'hsl(215, 100%, 50%)' },
    { id: '2', name: 'Arts', code: 'ART', color: 'hsl(12, 88%, 65%)' },
    { id: '3', name: 'Mathematics', code: 'MATH', color: 'hsl(170, 100%, 42%)' },
  ]);
  const [schedule, setSchedule] = useState<ScheduleEntry[]>([]);
  const [constraints, setConstraints] = useState<Constraint>({
    teacherAvailability: {},
    roomCapacities: {},
    subjectHours: {},
    breakPeriods: [],
  });
  const [viewFilter, setViewFilter] = useState<ViewFilter>({
    departments: [],
    teachers: [],
    rooms: [],
    sections: [],
  });
  const [scheduleVersions, setScheduleVersions] = useState<ScheduleVersion[]>([]);
  const [currentVersionId, setCurrentVersionId] = useState<string | null>(null);

  const addTeacher = (teacher: Teacher) => setTeachers([...teachers, teacher]);
  const addSubject = (subject: Subject) => setSubjects([...subjects, subject]);
  const addRoom = (room: Room) => setRooms([...rooms, room]);
  const addSection = (section: Section) => setSections([...sections, section]);
  const addDepartment = (department: Department) => setDepartments([...departments, department]);

  const updateTeacher = (id: string, updatedTeacher: Partial<Teacher>) =>
    setTeachers(teachers.map((t) => (t.id === id ? { ...t, ...updatedTeacher } : t)));
  const updateSubject = (id: string, updatedSubject: Partial<Subject>) =>
    setSubjects(subjects.map((s) => (s.id === id ? { ...s, ...updatedSubject } : s)));
  const updateRoom = (id: string, updatedRoom: Partial<Room>) =>
    setRooms(rooms.map((r) => (r.id === id ? { ...r, ...updatedRoom } : r)));
  const updateSection = (id: string, updatedSection: Partial<Section>) =>
    setSections(sections.map((s) => (s.id === id ? { ...s, ...updatedSection } : s)));
  const updateDepartment = (id: string, updatedDepartment: Partial<Department>) =>
    setDepartments(departments.map((d) => (d.id === id ? { ...d, ...updatedDepartment } : d)));

  const deleteTeacher = (id: string) => setTeachers(teachers.filter((t) => t.id !== id));
  const deleteSubject = (id: string) => setSubjects(subjects.filter((s) => s.id !== id));
  const deleteRoom = (id: string) => setRooms(rooms.filter((r) => r.id !== id));
  const deleteSection = (id: string) => setSections(sections.filter((s) => s.id !== id));
  const deleteDepartment = (id: string) => setDepartments(departments.filter((d) => d.id !== id));

  // Version control functions
  const saveScheduleVersion = (name: string, description?: string, createdBy: string = 'Admin'): ScheduleVersion => {
    const previousVersion = scheduleVersions.find(v => v.isActive);
    const changesSummary = previousVersion 
      ? calculateChangesSummary(previousVersion.schedule, schedule)
      : { added: schedule.length, removed: 0, modified: 0 };

    const newVersion: ScheduleVersion = {
      id: crypto.randomUUID(),
      name,
      description,
      schedule: JSON.parse(JSON.stringify(schedule)), // Deep copy
      createdAt: new Date(),
      createdBy,
      isActive: true,
      changesSummary,
    };

    // Mark all other versions as inactive
    const updatedVersions = scheduleVersions.map(v => ({ ...v, isActive: false }));
    setScheduleVersions([...updatedVersions, newVersion]);
    setCurrentVersionId(newVersion.id);
    return newVersion;
  };

  const calculateChangesSummary = (oldSchedule: ScheduleEntry[], newSchedule: ScheduleEntry[]) => {
    const oldIds = new Set(oldSchedule.map(e => e.id));
    const newIds = new Set(newSchedule.map(e => e.id));
    
    const added = newSchedule.filter(e => !oldIds.has(e.id)).length;
    const removed = oldSchedule.filter(e => !newIds.has(e.id)).length;
    
    let modified = 0;
    newSchedule.forEach(newEntry => {
      if (oldIds.has(newEntry.id)) {
        const oldEntry = oldSchedule.find(e => e.id === newEntry.id);
        if (oldEntry && JSON.stringify(oldEntry) !== JSON.stringify(newEntry)) {
          modified++;
        }
      }
    });

    return { added, removed, modified };
  };

  const loadScheduleVersion = (versionId: string) => {
    const version = scheduleVersions.find(v => v.id === versionId);
    if (version) {
      setSchedule(JSON.parse(JSON.stringify(version.schedule)));
      setCurrentVersionId(versionId);
    }
  };

  const deleteScheduleVersion = (versionId: string) => {
    setScheduleVersions(scheduleVersions.filter(v => v.id !== versionId));
    if (currentVersionId === versionId) {
      setCurrentVersionId(null);
    }
  };

  const getVersionChanges = (versionId: string): ScheduleChange[] => {
    const versionIndex = scheduleVersions.findIndex(v => v.id === versionId);
    if (versionIndex <= 0) return [];
    
    const currentVersion = scheduleVersions[versionIndex];
    const previousVersion = scheduleVersions[versionIndex - 1];
    const changes: ScheduleChange[] = [];

    const oldIds = new Set(previousVersion.schedule.map(e => e.id));
    const newIds = new Set(currentVersion.schedule.map(e => e.id));

    // Added entries
    currentVersion.schedule.forEach(entry => {
      if (!oldIds.has(entry.id)) {
        changes.push({
          id: crypto.randomUUID(),
          versionId,
          type: 'added',
          entry,
          timestamp: currentVersion.createdAt,
        });
      }
    });

    // Removed entries
    previousVersion.schedule.forEach(entry => {
      if (!newIds.has(entry.id)) {
        changes.push({
          id: crypto.randomUUID(),
          versionId,
          type: 'removed',
          entry,
          timestamp: currentVersion.createdAt,
        });
      }
    });

    // Modified entries
    currentVersion.schedule.forEach(newEntry => {
      if (oldIds.has(newEntry.id)) {
        const oldEntry = previousVersion.schedule.find(e => e.id === newEntry.id);
        if (oldEntry && JSON.stringify(oldEntry) !== JSON.stringify(newEntry)) {
          changes.push({
            id: crypto.randomUUID(),
            versionId,
            type: 'modified',
            entry: newEntry,
            previousEntry: oldEntry,
            timestamp: currentVersion.createdAt,
          });
        }
      }
    });

    return changes;
  };

  const rollbackToVersion = (versionId: string) => {
    const version = scheduleVersions.find(v => v.id === versionId);
    if (version) {
      const rolledBackSchedule = JSON.parse(JSON.stringify(version.schedule));
      setSchedule(rolledBackSchedule);
      
      // Create a new version marking the rollback
      const rollbackVersion: ScheduleVersion = {
        id: crypto.randomUUID(),
        name: `Rollback to: ${version.name}`,
        description: `Rolled back from version created on ${new Date(version.createdAt).toLocaleString()}`,
        schedule: rolledBackSchedule,
        createdAt: new Date(),
        createdBy: 'System (Rollback)',
        isActive: true,
        changesSummary: calculateChangesSummary(schedule, rolledBackSchedule),
      };

      const updatedVersions = scheduleVersions.map(v => ({ ...v, isActive: false }));
      setScheduleVersions([...updatedVersions, rollbackVersion]);
      setCurrentVersionId(rollbackVersion.id);
    }
  };

  const compareVersions = (versionId1: string, versionId2: string) => {
    const version1 = scheduleVersions.find(v => v.id === versionId1);
    const version2 = scheduleVersions.find(v => v.id === versionId2);
    
    if (!version1 || !version2) {
      return { added: [], removed: [], modified: [] };
    }

    const schedule1 = version1.schedule;
    const schedule2 = version2.schedule;
    
    const ids1 = new Set(schedule1.map(e => e.id));
    const ids2 = new Set(schedule2.map(e => e.id));

    const added = schedule2.filter(e => !ids1.has(e.id));
    const removed = schedule1.filter(e => !ids2.has(e.id));
    const modified: { old: ScheduleEntry; new: ScheduleEntry }[] = [];

    schedule2.forEach(newEntry => {
      if (ids1.has(newEntry.id)) {
        const oldEntry = schedule1.find(e => e.id === newEntry.id);
        if (oldEntry && JSON.stringify(oldEntry) !== JSON.stringify(newEntry)) {
          modified.push({ old: oldEntry, new: newEntry });
        }
      }
    });

    return { added, removed, modified };
  };

  return (
    <ScheduleContext.Provider
      value={{
        teachers,
        subjects,
        rooms,
        sections,
        departments,
        schedule,
        constraints,
        viewFilter,
        setTeachers,
        setSubjects,
        setRooms,
        setSections,
        setDepartments,
        setSchedule,
        setConstraints,
        setViewFilter,
        addTeacher,
        addSubject,
        addRoom,
        addSection,
        addDepartment,
        updateTeacher,
        updateSubject,
        updateRoom,
        updateSection,
        updateDepartment,
        deleteTeacher,
        deleteSubject,
        deleteRoom,
        deleteSection,
        deleteDepartment,
        scheduleVersions,
        currentVersionId,
        saveScheduleVersion,
        loadScheduleVersion,
        deleteScheduleVersion,
        getVersionChanges,
        rollbackToVersion,
        compareVersions,
      }}
    >
      {children}
    </ScheduleContext.Provider>
  );
};
