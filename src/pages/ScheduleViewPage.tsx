import { useState, useMemo } from 'react';
import { useSchedule } from '@/context/ScheduleContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Calendar, Download, Filter, X, FolderOpen, ChevronRight, ChevronDown, Users, GraduationCap, Printer, Info } from 'lucide-react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import { Section } from '@/types';

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const timeSlots = [
  '08:00-09:00',
  '09:00-10:00',
  '10:00-11:00',
  '11:00-12:00',
  '13:00-14:00',
  '14:00-15:00',
  '15:00-16:00',
  '16:00-17:00',
];

type ViewMode = 'grid' | 'folder';

export default function ScheduleViewPage() {
  const { schedule, teachers, subjects, rooms, sections, departments, viewFilter, setViewFilter } = useSchedule();
  const { user, hasPermission } = useAuth();
  const [selectedEntry, setSelectedEntry] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('folder');
  const [selectedSection, setSelectedSection] = useState<Section | null>(null);
  const [expandedYears, setExpandedYears] = useState<number[]>([1, 2, 3, 4]);
  const [expandedDepartments, setExpandedDepartments] = useState<string[]>(departments.map(d => d.name));

  const isTeacher = user?.role === 'teacher';
  const isViewer = user?.role === 'viewer';
  const canExport = hasPermission('scheduler');

  // For teachers, filter schedule to their assigned classes
  const teacherSchedule = useMemo(() => {
    if (!isTeacher || !user) return schedule;
    // Find teacher by matching name or email
    const currentTeacher = teachers.find(
      t => t.name.toLowerCase() === user.name.toLowerCase() || 
           t.email?.toLowerCase() === user.email.toLowerCase()
    );
    if (!currentTeacher) return [];
    return schedule.filter(entry => entry.teacherId === currentTeacher.id);
  }, [schedule, teachers, isTeacher, user]);

  // Group sections by year level
  const sectionsByYear = useMemo(() => {
    const grouped = new Map<number, Section[]>();
    sections.forEach((section) => {
      const year = section.yearLevel || extractYearFromName(section.name) || 1;
      if (!grouped.has(year)) {
        grouped.set(year, []);
      }
      grouped.get(year)!.push(section);
    });
    return grouped;
  }, [sections]);

  // Group sections by department then year
  const sectionsByDepartment = useMemo(() => {
    const grouped = new Map<string, Map<number, Section[]>>();
    sections.forEach((section) => {
      const dept = section.department || 'Unassigned';
      const year = section.yearLevel || extractYearFromName(section.name) || 1;
      if (!grouped.has(dept)) {
        grouped.set(dept, new Map());
      }
      const deptMap = grouped.get(dept)!;
      if (!deptMap.has(year)) {
        deptMap.set(year, []);
      }
      deptMap.get(year)!.push(section);
    });
    return grouped;
  }, [sections]);

  const filteredSchedule = useMemo(() => {
    return schedule.filter((entry) => {
      const teacher = teachers.find((t) => t.id === entry.teacherId);
      const section = sections.find((s) => s.id === entry.sectionId);
      const subject = subjects.find((s) => s.id === entry.subjectId);

      if (viewFilter.teachers.length > 0 && !viewFilter.teachers.includes(entry.teacherId)) {
        return false;
      }
      if (viewFilter.sections.length > 0 && !viewFilter.sections.includes(entry.sectionId)) {
        return false;
      }
      if (viewFilter.rooms.length > 0 && !viewFilter.rooms.includes(entry.roomId)) {
        return false;
      }
      if (
        viewFilter.departments.length > 0 &&
        teacher &&
        !viewFilter.departments.includes(teacher.department)
      ) {
        return false;
      }

      return true;
    });
  }, [schedule, viewFilter, teachers, sections, subjects]);

  // Get schedule for a specific section
  const getSectionSchedule = (sectionId: string) => {
    return schedule.filter((entry) => entry.sectionId === sectionId);
  };

  // Helper to extract year from section name (e.g., "1A" -> 1, "BSCS-4B" -> 4)
  function extractYearFromName(name: string): number {
    const match = name.match(/(\d)/);
    if (match) {
      const num = parseInt(match[1]);
      if (num >= 1 && num <= 4) return num;
    }
    return 1;
  }

  const getYearLabel = (year: number) => {
    switch (year) {
      case 1: return '1st Year';
      case 2: return '2nd Year';
      case 3: return '3rd Year';
      case 4: return '4th Year';
      default: return `Year ${year}`;
    }
  };

  const toggleYear = (year: number) => {
    setExpandedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    );
  };

  const toggleDepartment = (dept: string) => {
    setExpandedDepartments((prev) =>
      prev.includes(dept) ? prev.filter((d) => d !== dept) : [...prev, dept]
    );
  };

  const getEntryForSlot = (day: string, timeSlot: string) => {
    const [startTime] = timeSlot.split('-');
    return filteredSchedule.find((entry) => entry.day === day && entry.startTime === startTime);
  };

  const getDepartmentColor = (departmentName: string) => {
    const dept = departments.find((d) => d.name === departmentName);
    return dept?.color || 'hsl(215, 100%, 50%)';
  };

  const handleCellClick = (entry: any) => {
    if (!entry) return;

    const teacher = teachers.find((t) => t.id === entry.teacherId);
    const subject = subjects.find((s) => s.id === entry.subjectId);
    const room = rooms.find((r) => r.id === entry.roomId);
    const section = sections.find((s) => s.id === entry.sectionId);

    setSelectedEntry({
      ...entry,
      teacherName: teacher?.name || 'Unknown',
      subjectName: subject?.name || 'Unknown',
      roomName: room?.name || 'Unknown',
      sectionName: section?.name || 'Unknown',
      department: teacher?.department || 'Unknown',
    });
  };

  const exportToExcel = () => {
    const exportData = schedule.map((entry) => {
      const teacher = teachers.find((t) => t.id === entry.teacherId);
      const subject = subjects.find((s) => s.id === entry.subjectId);
      const room = rooms.find((r) => r.id === entry.roomId);
      const section = sections.find((s) => s.id === entry.sectionId);

      return {
        Day: entry.day,
        Time: `${entry.startTime}-${entry.endTime}`,
        Teacher: teacher?.name || '',
        Subject: subject?.name || '',
        Room: room?.name || '',
        Section: section?.name || '',
        Department: teacher?.department || '',
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Schedule');
    XLSX.writeFile(workbook, 'fullbright-schedule.xlsx');
    toast.success('Schedule exported successfully!');
  };

  const clearFilters = () => {
    setViewFilter({
      departments: [],
      teachers: [],
      rooms: [],
      sections: [],
    });
    toast.success('Filters cleared');
  };

  const hasActiveFilters =
    viewFilter.departments.length > 0 ||
    viewFilter.teachers.length > 0 ||
    viewFilter.rooms.length > 0 ||
    viewFilter.sections.length > 0;

  const exportSectionSchedule = (section: Section) => {
    const sectionSchedule = getSectionSchedule(section.id);
    const exportData = sectionSchedule.map((entry) => {
      const teacher = teachers.find((t) => t.id === entry.teacherId);
      const subject = subjects.find((s) => s.id === entry.subjectId);
      const room = rooms.find((r) => r.id === entry.roomId);

      return {
        Day: entry.day,
        Time: `${entry.startTime}-${entry.endTime}`,
        Subject: subject?.name || '',
        'Subject Code': subject?.code || '',
        Teacher: teacher?.name || '',
        Room: room?.name || '',
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, section.name);
    XLSX.writeFile(workbook, `${section.name}-schedule.xlsx`);
    toast.success(`Schedule exported for ${section.name}!`);
  };

  const printSectionSchedule = (section: Section) => {
    const sectionSchedule = getSectionSchedule(section.id);
    const printContent = generatePrintContent(section, sectionSchedule);
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.print();
    }
  };

  const generatePrintContent = (section: Section, sectionSchedule: any[]) => {
    let tableRows = '';
    timeSlots.forEach((timeSlot) => {
      let row = `<tr><td style="border: 1px solid #ddd; padding: 8px; font-weight: bold;">${timeSlot}</td>`;
      days.forEach((day) => {
        const [startTime] = timeSlot.split('-');
        const entry = sectionSchedule.find((e) => e.day === day && e.startTime === startTime);
        if (entry) {
          const subject = subjects.find((s) => s.id === entry.subjectId);
          const teacher = teachers.find((t) => t.id === entry.teacherId);
          const room = rooms.find((r) => r.id === entry.roomId);
          row += `<td style="border: 1px solid #ddd; padding: 8px; background-color: #f0f9ff;">
            <strong>${subject?.code || 'N/A'}</strong><br/>
            <small>${teacher?.name || ''}</small><br/>
            <small>${room?.name || ''}</small>
          </td>`;
        } else {
          row += '<td style="border: 1px solid #ddd; padding: 8px;"></td>';
        }
      });
      row += '</tr>';
      tableRows += row;
    });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Schedule - ${section.name}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; }
          h1 { text-align: center; }
          h2 { text-align: center; color: #666; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { border: 1px solid #ddd; padding: 12px; background-color: #1a1d29; color: white; }
        </style>
      </head>
      <body>
        <h1>Fullbright College</h1>
        <h2>${section.name} - ${getYearLabel(section.yearLevel || 1)} | ${section.department}</h2>
        <table>
          <thead>
            <tr>
              <th>Time</th>
              ${days.map((d) => `<th>${d}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>
      </body>
      </html>
    `;
  };

  // Render section schedule grid
  const renderSectionScheduleGrid = (section: Section) => {
    const sectionSchedule = getSectionSchedule(section.id);
    
    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between flex-shrink-0 mb-2">
          <div>
            <h2 className="text-lg font-bold font-['Space_Grotesk']">{section.name}</h2>
            <p className="text-muted-foreground text-xs">
              {getYearLabel(section.yearLevel || 1)} • {section.department} • {section.studentCount} students
            </p>
          </div>
          <div className="flex gap-1">
            {canExport && (
              <>
                <Button variant="outline" size="sm" onClick={() => printSectionSchedule(section)} className="gap-1 h-7 text-xs px-2">
                  <Printer className="w-3 h-3" />
                  Print
                </Button>
                <Button variant="outline" size="sm" onClick={() => exportSectionSchedule(section)} className="gap-1 h-7 text-xs px-2">
                  <Download className="w-3 h-3" />
                  Export
                </Button>
              </>
            )}
            <Button variant="ghost" size="sm" onClick={() => setSelectedSection(null)} className="h-7 w-7 p-0">
              <X className="w-3 h-3" />
            </Button>
          </div>
        </div>

        <div className="bg-card rounded-lg border-2 shadow-sm flex-1 min-h-0 overflow-hidden">
          <div className="h-full">
            <div className="grid h-full" style={{ gridTemplateColumns: '70px repeat(5, 1fr)', gridTemplateRows: 'auto repeat(8, 1fr)' }}>
              <div className="bg-muted p-2 font-semibold border-b-2 border-r-2 text-xs">
                Time
              </div>
              {days.map((day) => (
                <div
                  key={day}
                  className="bg-muted p-2 font-semibold text-center border-b-2 font-['Space_Grotesk'] text-xs"
                >
                  {day.slice(0, 3)}
                </div>
              ))}

              {timeSlots.map((timeSlot, rowIndex) => (
                <div key={`row-${rowIndex}`} className="contents">
                  <div className="bg-card p-1 text-[10px] font-mono text-muted-foreground border-r-2 border-b flex items-center justify-center">
                    {timeSlot.split('-')[0]}
                  </div>
                  {days.map((day) => {
                    const [startTime] = timeSlot.split('-');
                    const entry = sectionSchedule.find((e) => e.day === day && e.startTime === startTime);
                    
                    if (!entry) {
                      return (
                        <div
                          key={`${day}-${rowIndex}`}
                          className="border-b border-r hover:bg-muted/30 transition-colors"
                        />
                      );
                    }

                    const teacher = teachers.find((t) => t.id === entry.teacherId);
                    const subject = subjects.find((s) => s.id === entry.subjectId);
                    const room = rooms.find((r) => r.id === entry.roomId);
                    const color = teacher ? getDepartmentColor(teacher.department) : 'hsl(215, 100%, 50%)';

                    return (
                      <div
                        key={`${day}-${rowIndex}`}
                        className="p-1 border-b border-r cursor-pointer hover:opacity-80 transition-all flex flex-col justify-center"
                        style={{
                          backgroundColor: color + '15',
                          borderLeft: `2px solid ${color}`,
                        }}
                        onClick={() => handleCellClick(entry)}
                      >
                        <div className="text-[10px] font-semibold truncate" style={{ color }}>
                          {subject?.code || 'N/A'}
                        </div>
                        <div className="text-[10px] truncate">{subject?.name || ''}</div>
                        <div className="text-[10px] text-muted-foreground truncate">{teacher?.name || ''}</div>
                        <div className="text-[10px] text-muted-foreground truncate">{room?.name || ''}</div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render folder view
  const renderFolderView = () => {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 h-full">
        {/* Folder Navigation */}
        <Card className="lg:col-span-1 border-2 flex flex-col h-full overflow-hidden">
          <CardHeader className="pb-2 pt-3 px-3 flex-shrink-0">
            <CardTitle className="text-sm font-['Space_Grotesk'] flex items-center gap-2">
              <FolderOpen className="w-4 h-4" />
              Sections
            </CardTitle>
            <CardDescription className="text-xs">Browse by year</CardDescription>
          </CardHeader>
          <CardContent className="p-0 flex-1 min-h-0 overflow-auto">
            <div className="p-2 space-y-1">
              {[1, 2, 3, 4].map((year) => {
                const yearSections = sectionsByYear.get(year) || [];
                const isExpanded = expandedYears.includes(year);
                
                return (
                  <Collapsible key={year} open={isExpanded} onOpenChange={() => toggleYear(year)}>
                    <CollapsibleTrigger className="flex items-center justify-between w-full p-2 rounded-lg hover:bg-muted transition-colors">
                      <div className="flex items-center gap-1">
                        {isExpanded ? (
                          <ChevronDown className="w-3 h-3" />
                        ) : (
                          <ChevronRight className="w-3 h-3" />
                        )}
                        <GraduationCap className="w-3 h-3 text-accent" />
                        <span className="font-medium text-xs">{getYearLabel(year)}</span>
                      </div>
                      <Badge variant="secondary" className="text-[10px] h-4 px-1">{yearSections.length}</Badge>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="pl-4 space-y-0.5 mt-0.5">
                      {yearSections.length === 0 ? (
                        <p className="text-[10px] text-muted-foreground py-1 pl-2">No sections</p>
                      ) : (
                        yearSections.map((section) => {
                          const sectionScheduleCount = getSectionSchedule(section.id).length;
                          return (
                            <button
                              key={section.id}
                              onClick={() => setSelectedSection(section)}
                              className={`flex items-center justify-between w-full p-1.5 rounded text-left transition-colors ${
                                selectedSection?.id === section.id
                                  ? 'bg-accent text-accent-foreground'
                                  : 'hover:bg-muted'
                              }`}
                            >
                              <div className="flex items-center gap-1">
                                <Users className="w-2.5 h-2.5" />
                                <span className="text-xs">{section.name}</span>
                              </div>
                              <span className="text-[10px] text-muted-foreground">
                                {sectionScheduleCount}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </CollapsibleContent>
                  </Collapsible>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Schedule Display */}
        <div className="lg:col-span-4 h-full">
          {selectedSection ? (
            renderSectionScheduleGrid(selectedSection)
          ) : (
            <Card className="border-2 h-full flex flex-col items-center justify-center">
              <FolderOpen className="w-12 h-12 mb-3 opacity-20" />
              <h3 className="font-semibold mb-1">Select a Section</h3>
              <p className="text-muted-foreground text-sm mb-3">
                Choose a section to see its schedule
              </p>
              {sections.length === 0 && (
                <Button variant="outline" size="sm" onClick={() => (window.location.href = '/dashboard/sections')}>
                  Add Sections
                </Button>
              )}
            </Card>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="p-4 h-screen flex flex-col overflow-hidden">
      <div className="flex items-center justify-between flex-shrink-0 mb-3">
        <div>
          <h1 className="text-2xl font-bold font-['Space_Grotesk']">Schedule View</h1>
          <p className="text-muted-foreground text-sm">
            {isTeacher 
              ? 'View your assigned classes and schedule'
              : 'Browse and filter timetables by section'}
          </p>
        </div>
        <div className="flex gap-2">
          {!isTeacher && (
            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as ViewMode)} className="hidden sm:block">
              <TabsList className="h-8">
                <TabsTrigger value="folder" className="gap-1 text-xs px-2 h-7">
                  <FolderOpen className="w-3 h-3" />
                  Folder
                </TabsTrigger>
                <TabsTrigger value="grid" className="gap-1 text-xs px-2 h-7">
                  <Calendar className="w-3 h-3" />
                  Grid
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          {viewMode === 'grid' && !isTeacher && (
            <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="gap-1 h-8 text-xs">
              <Filter className="w-3 h-3" />
              Filters
              {hasActiveFilters && <Badge className="ml-1 text-[10px]">Active</Badge>}
            </Button>
          )}
          {canExport && (
            <Button size="sm" onClick={exportToExcel} disabled={schedule.length === 0} className="gap-1 h-8 text-xs">
              <Download className="w-3 h-3" />
              Export
            </Button>
          )}
        </div>
      </div>

      {/* Teacher-specific info */}
      {isTeacher && (
        <Alert className="border-green-200 bg-green-50/50 flex-shrink-0 mb-3 py-2">
          <Info className="w-4 h-4 text-green-600" />
          <AlertDescription className="text-sm">
            <span className="font-medium">Your Teaching Schedule</span> - {teacherSchedule.length} classes
          </AlertDescription>
        </Alert>
      )}

      {/* Viewer info */}
      {isViewer && (
        <Alert className="border-gray-200 bg-gray-50/50 flex-shrink-0 mb-3 py-2">
          <Info className="w-4 h-4 text-gray-600" />
          <AlertDescription className="text-sm">
            <span className="font-medium">Read-Only Access</span> - You can view schedules but cannot export or modify them.
          </AlertDescription>
        </Alert>
      )}

      {viewMode === 'grid' && showFilters && (
        <Card className="p-4 border-2 flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold">Filter Schedule</h3>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="gap-2">
                <X className="w-4 h-4" />
                Clear All
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Department</label>
              <Select
                value={viewFilter.departments[0] || ''}
                onValueChange={(value) => setViewFilter({ ...viewFilter, departments: value ? [value] : [] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.name}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Teacher</label>
              <Select
                value={viewFilter.teachers[0] || ''}
                onValueChange={(value) => setViewFilter({ ...viewFilter, teachers: value ? [value] : [] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Teachers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Teachers</SelectItem>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={teacher.id}>
                      {teacher.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Room</label>
              <Select
                value={viewFilter.rooms[0] || ''}
                onValueChange={(value) => setViewFilter({ ...viewFilter, rooms: value ? [value] : [] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Rooms" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Rooms</SelectItem>
                  {rooms.map((room) => (
                    <SelectItem key={room.id} value={room.id}>
                      {room.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Section</label>
              <Select
                value={viewFilter.sections[0] || ''}
                onValueChange={(value) => setViewFilter({ ...viewFilter, sections: value ? [value] : [] })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Sections" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Sections</SelectItem>
                  {sections.map((section) => (
                    <SelectItem key={section.id} value={section.id}>
                      {section.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>
      )}

      {/* Main content area - flex-1 to fill remaining space */}
      <div className="flex-1 min-h-0">
        {/* Teacher View - Personal Schedule */}
        {isTeacher ? (
          teacherSchedule.length === 0 ? (
            <Card className="h-full flex flex-col items-center justify-center border-2">
              <Calendar className="w-12 h-12 mb-3 opacity-20" />
              <h3 className="font-semibold mb-1">No Classes Assigned</h3>
              <p className="text-muted-foreground text-sm">Contact the scheduler for your schedule.</p>
            </Card>
          ) : (
            <div className="bg-card rounded-lg border-2 shadow-sm h-full flex flex-col overflow-hidden">
              <div className="p-2 bg-muted border-b-2 flex-shrink-0">
                <h2 className="font-semibold text-sm font-['Space_Grotesk']">My Teaching Schedule</h2>
                <p className="text-xs text-muted-foreground">{user?.name} • {teacherSchedule.length} classes/week</p>
              </div>
              <div className="flex-1 min-h-0">
                <div className="h-full">
                  <div className="grid h-full" style={{ gridTemplateColumns: '70px repeat(5, 1fr)', gridTemplateRows: 'auto repeat(8, 1fr)' }}>
                    <div className="bg-muted p-2 font-semibold border-b-2 border-r-2 text-xs">
                      Time
                    </div>
                    {days.map((day) => (
                      <div
                        key={day}
                        className="bg-muted p-2 font-semibold text-center border-b-2 font-['Space_Grotesk'] text-xs"
                      >
                        {day.slice(0, 3)}
                      </div>
                    ))}

                    {timeSlots.map((timeSlot, rowIndex) => (
                      <div key={`row-${rowIndex}`} className="contents">
                        <div className="bg-card p-1 text-[10px] font-mono text-muted-foreground border-r-2 border-b flex items-center justify-center">
                          {timeSlot.split('-')[0]}
                        </div>
                        {days.map((day) => {
                          const [startTime] = timeSlot.split('-');
                          const entry = teacherSchedule.find(
                            (e) => e.day === day && e.startTime === startTime
                          );
                          if (!entry) {
                            return (
                              <div
                                key={`${day}-${rowIndex}`}
                                className="border-b border-r hover:bg-muted/30 transition-colors"
                              />
                            );
                          }

                          const subject = subjects.find((s) => s.id === entry.subjectId);
                          const room = rooms.find((r) => r.id === entry.roomId);
                          const section = sections.find((s) => s.id === entry.sectionId);
                          const color = 'hsl(150, 100%, 40%)';

                          return (
                            <div
                              key={`${day}-${rowIndex}`}
                              className="p-1 border-b border-r cursor-pointer hover:opacity-80 transition-all flex flex-col justify-center"
                              style={{
                                backgroundColor: color + '15',
                                borderLeft: `2px solid ${color}`,
                              }}
                              onClick={() => handleCellClick(entry)}
                            >
                              <div className="text-[10px] font-semibold truncate" style={{ color }}>
                                {subject?.code || 'N/A'}
                            </div>
                              <div className="text-[10px] truncate">{room?.name || ''}</div>
                              <div className="text-[10px] text-muted-foreground truncate">{section?.name || ''}</div>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )
        ) : viewMode === 'folder' ? (
          renderFolderView()
        ) : schedule.length === 0 ? (
          <Card className="h-full flex flex-col items-center justify-center border-2">
            <Calendar className="w-12 h-12 mb-3 opacity-20" />
            <h3 className="font-semibold mb-1">No Schedule Generated</h3>
            <p className="text-muted-foreground text-sm mb-4">Generate a schedule to view it here</p>
            {hasPermission('scheduler') && (
              <Button size="sm" onClick={() => (window.location.href = '/dashboard/generate')}>
                Generate Schedule
              </Button>
            )}
          </Card>
        ) : (
          <div className="bg-card rounded-lg border-2 shadow-sm h-full flex flex-col overflow-hidden">
            <div className="flex-1 min-h-0">
              <div className="h-full">
                <div className="grid h-full" style={{ gridTemplateColumns: '70px repeat(5, 1fr)', gridTemplateRows: 'auto repeat(8, 1fr)' }}>
                  {/* Header */}
                  <div className="bg-muted p-2 font-semibold border-b-2 border-r-2 text-xs">
                    Time
                  </div>
                  {days.map((day) => (
                    <div
                      key={day}
                      className="bg-muted p-2 font-semibold text-center border-b-2 font-['Space_Grotesk'] text-xs"
                    >
                      {day.slice(0, 3)}
                    </div>
                  ))}

                  {/* Time slots */}
                  {timeSlots.map((timeSlot, rowIndex) => (
                    <div key={`row-${rowIndex}`} className="contents">
                      <div className="bg-card p-1 text-[10px] font-mono text-muted-foreground border-r-2 border-b flex items-center justify-center">
                        {timeSlot.split('-')[0]}
                      </div>
                      {days.map((day) => {
                        const entry = getEntryForSlot(day, timeSlot);
                        if (!entry) {
                          return (
                            <div
                              key={`${day}-${rowIndex}`}
                              className="border-b border-r hover:bg-muted/30 transition-colors"
                            />
                          );
                        }

                        const teacher = teachers.find((t) => t.id === entry.teacherId);
                        const subject = subjects.find((s) => s.id === entry.subjectId);
                        const room = rooms.find((r) => r.id === entry.roomId);
                        const section = sections.find((s) => s.id === entry.sectionId);
                        const color = teacher ? getDepartmentColor(teacher.department) : 'hsl(215, 100%, 50%)';

                        return (
                          <div
                            key={`${day}-${rowIndex}`}
                            className="p-1 border-b border-r cursor-pointer hover:opacity-80 transition-all flex flex-col justify-center"
                            style={{
                              backgroundColor: color + '15',
                              borderLeft: `2px solid ${color}`,
                            }}
                            onClick={() => handleCellClick(entry)}
                          >
                            <div className="text-[10px] font-semibold truncate" style={{ color }}>
                              {subject?.code || 'N/A'}
                            </div>
                            <div className="text-[10px] truncate">{teacher?.name || ''}</div>
                            <div className="text-[10px] text-muted-foreground truncate">{room?.name || ''}</div>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Detail Dialog */}
      <Dialog open={!!selectedEntry} onOpenChange={() => setSelectedEntry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-['Space_Grotesk']">Class Details</DialogTitle>
          </DialogHeader>
          {selectedEntry && (
            <div className="space-y-4">
              <div
                className="p-4 rounded-lg"
                style={{
                  backgroundColor: getDepartmentColor(selectedEntry.department) + '15',
                  borderLeft: `4px solid ${getDepartmentColor(selectedEntry.department)}`,
                }}
              >
                <h3 className="font-semibold text-lg mb-2">{selectedEntry.subjectName}</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Teacher:</span>
                    <span className="font-medium">{selectedEntry.teacherName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Section:</span>
                    <span className="font-medium">{selectedEntry.sectionName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Room:</span>
                    <span className="font-medium">{selectedEntry.roomName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Department:</span>
                    <Badge>{selectedEntry.department}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Time:</span>
                    <span className="font-mono text-sm">
                      {selectedEntry.day}, {selectedEntry.startTime}-{selectedEntry.endTime}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
