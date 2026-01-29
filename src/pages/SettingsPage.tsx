import { useState, useEffect } from 'react';
import { useSchedule } from '@/context/ScheduleContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { 
  Settings as SettingsIcon, 
  Bell, 
  Clock, 
  Save, 
  CalendarDays, 
  Dna, 
  Building2, 
  RotateCcw, 
  Info, 
  Plus, 
  Trash2,
  Check,
  AlertTriangle,
  Download,
  Upload
} from 'lucide-react';
import { toast } from 'sonner';
import { SystemSettings } from '@/types';

const DEFAULT_SETTINGS: SystemSettings = {
  // General Settings
  autoSave: true,
  darkMode: false,
  compactView: false,
  
  // Academic Year Settings
  academicYear: '2024-2025',
  semester: 'First',
  semesterStartDate: '2024-08-15',
  semesterEndDate: '2024-12-15',
  
  // Time Configuration
  use24HourFormat: true,
  includeWeekends: false,
  automaticBreaks: true,
  defaultClassDuration: 60,
  breakDuration: 15,
  defaultTimeSlots: [
    '08:00-09:00',
    '09:00-10:00',
    '10:00-11:00',
    '11:00-12:00',
    '13:00-14:00',
    '14:00-15:00',
    '15:00-16:00',
    '16:00-17:00',
  ],
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  
  // Scheduling Preferences
  maxClassesPerDay: 6,
  maxConsecutiveClasses: 3,
  preferredStartTime: '08:00',
  preferredEndTime: '17:00',
  lunchBreakStart: '12:00',
  lunchBreakEnd: '13:00',
  
  // Notification Settings
  conflictAlerts: true,
  generationComplete: true,
  emailReports: false,
  notificationEmail: '',
  
  // Algorithm Settings
  defaultPopulationSize: 100,
  defaultGenerations: 150,
  defaultMutationRate: 0.1,
  yearLevelPriority: true,
};

const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function SettingsPage() {
  const { departments, teachers, subjects, rooms, sections, schedule } = useSchedule();
  
  const [settings, setSettings] = useState<SystemSettings>(() => {
    const saved = localStorage.getItem('fullbright_settings');
    return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
  });
  
  const [hasChanges, setHasChanges] = useState(false);
  const [showResetDialog, setShowResetDialog] = useState(false);
  const [newTimeSlot, setNewTimeSlot] = useState({ start: '08:00', end: '09:00' });

  useEffect(() => {
    const saved = localStorage.getItem('fullbright_settings');
    if (saved) {
      const savedSettings = JSON.parse(saved);
      if (JSON.stringify(savedSettings) !== JSON.stringify(settings)) {
        setHasChanges(true);
      } else {
        setHasChanges(false);
      }
    } else {
      setHasChanges(JSON.stringify(settings) !== JSON.stringify(DEFAULT_SETTINGS));
    }
  }, [settings]);

  const updateSetting = <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    setHasChanges(true);
  };

  const handleSave = () => {
    localStorage.setItem('fullbright_settings', JSON.stringify(settings));
    setHasChanges(false);
    toast.success('Settings saved successfully');
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem('fullbright_settings');
    setHasChanges(false);
    setShowResetDialog(false);
    toast.success('Settings reset to defaults');
  };

  const addTimeSlot = () => {
    const slot = `${newTimeSlot.start}-${newTimeSlot.end}`;
    if (settings.defaultTimeSlots.includes(slot)) {
      toast.error('Time slot already exists');
      return;
    }
    updateSetting('defaultTimeSlots', [...settings.defaultTimeSlots, slot].sort());
    toast.success('Time slot added');
  };

  const removeTimeSlot = (slot: string) => {
    updateSetting('defaultTimeSlots', settings.defaultTimeSlots.filter(s => s !== slot));
  };

  const toggleWorkingDay = (day: string) => {
    if (settings.workingDays.includes(day)) {
      updateSetting('workingDays', settings.workingDays.filter(d => d !== day));
    } else {
      updateSetting('workingDays', [...settings.workingDays, day].sort((a, b) => 
        ALL_DAYS.indexOf(a) - ALL_DAYS.indexOf(b)
      ));
    }
  };

  const exportSettings = () => {
    const dataStr = JSON.stringify(settings, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'fullbright_settings.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Settings exported');
  };

  const importSettings = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const imported = JSON.parse(event.target?.result as string);
        setSettings({ ...DEFAULT_SETTINGS, ...imported });
        setHasChanges(true);
        toast.success('Settings imported successfully');
      } catch {
        toast.error('Invalid settings file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="p-4 h-screen flex flex-col overflow-hidden">
      <div className="flex items-center justify-between flex-shrink-0 mb-4">
        <div>
          <h1 className="text-2xl font-bold font-['Space_Grotesk']">Settings</h1>
          <p className="text-muted-foreground text-sm">Configure system preferences and constraints</p>
        </div>
        <div className="flex gap-2">
          {hasChanges && (
            <Badge variant="outline" className="text-orange-600 border-orange-300 animate-pulse">
              Unsaved Changes
            </Badge>
          )}
          <Button variant="outline" size="sm" onClick={exportSettings} className="gap-1 h-8 text-xs">
            <Download className="w-3 h-3" />
            Export
          </Button>
          <div className="relative">
            <input
              type="file"
              accept=".json"
              onChange={importSettings}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <Button variant="outline" size="sm" className="gap-1 h-8 text-xs">
              <Upload className="w-3 h-3" />
              Import
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowResetDialog(true)} className="gap-1 h-8 text-xs">
            <RotateCcw className="w-3 h-3" />
            Reset
          </Button>
          <Button size="sm" onClick={handleSave} disabled={!hasChanges} className="gap-1 h-8 text-xs">
            <Save className="w-3 h-3" />
            Save
          </Button>
        </div>
      </div>

      <Tabs defaultValue="general" className="flex-1 min-h-0 flex flex-col">
        <TabsList className="flex-shrink-0 h-9">
          <TabsTrigger value="general" className="text-xs gap-1">
            <SettingsIcon className="w-3 h-3" />
            General
          </TabsTrigger>
          <TabsTrigger value="academic" className="text-xs gap-1">
            <CalendarDays className="w-3 h-3" />
            Academic
          </TabsTrigger>
          <TabsTrigger value="time" className="text-xs gap-1">
            <Clock className="w-3 h-3" />
            Time Slots
          </TabsTrigger>
          <TabsTrigger value="scheduling" className="text-xs gap-1">
            <Dna className="w-3 h-3" />
            Scheduling
          </TabsTrigger>
          <TabsTrigger value="notifications" className="text-xs gap-1">
            <Bell className="w-3 h-3" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="system" className="text-xs gap-1">
            <Building2 className="w-3 h-3" />
            System
          </TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1 mt-4">
          <TabsContent value="general" className="mt-0 space-y-4">
            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk'] flex items-center gap-2">
                  <SettingsIcon className="w-4 h-4" />
                  General Settings
                </CardTitle>
                <CardDescription className="text-xs">Configure general system behavior</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Auto-save Changes</Label>
                    <p className="text-xs text-muted-foreground">Automatically save modifications</p>
                  </div>
                  <Switch 
                    checked={settings.autoSave} 
                    onCheckedChange={(v) => updateSetting('autoSave', v)} 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Dark Mode</Label>
                    <p className="text-xs text-muted-foreground">Use dark color scheme</p>
                  </div>
                  <Switch 
                    checked={settings.darkMode} 
                    onCheckedChange={(v) => updateSetting('darkMode', v)} 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Compact View</Label>
                    <p className="text-xs text-muted-foreground">Display more information per row</p>
                  </div>
                  <Switch 
                    checked={settings.compactView} 
                    onCheckedChange={(v) => updateSetting('compactView', v)} 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">24-Hour Format</Label>
                    <p className="text-xs text-muted-foreground">Use 24-hour time display</p>
                  </div>
                  <Switch 
                    checked={settings.use24HourFormat} 
                    onCheckedChange={(v) => updateSetting('use24HourFormat', v)} 
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="academic" className="mt-0 space-y-4">
            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk'] flex items-center gap-2">
                  <CalendarDays className="w-4 h-4" />
                  Academic Year Settings
                </CardTitle>
                <CardDescription className="text-xs">Configure academic calendar</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Academic Year</Label>
                    <Select 
                      value={settings.academicYear} 
                      onValueChange={(v) => updateSetting('academicYear', v)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2023-2024">2023-2024</SelectItem>
                        <SelectItem value="2024-2025">2024-2025</SelectItem>
                        <SelectItem value="2025-2026">2025-2026</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Semester</Label>
                    <Select 
                      value={settings.semester} 
                      onValueChange={(v) => updateSetting('semester', v as 'First' | 'Second' | 'Summer')}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="First">First Semester</SelectItem>
                        <SelectItem value="Second">Second Semester</SelectItem>
                        <SelectItem value="Summer">Summer Term</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Semester Start Date</Label>
                    <Input 
                      type="date" 
                      value={settings.semesterStartDate}
                      onChange={(e) => updateSetting('semesterStartDate', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Semester End Date</Label>
                    <Input 
                      type="date" 
                      value={settings.semesterEndDate}
                      onChange={(e) => updateSetting('semesterEndDate', e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk']">Working Days</CardTitle>
                <CardDescription className="text-xs">Select which days classes can be scheduled</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="flex flex-wrap gap-2">
                  {ALL_DAYS.map((day) => (
                    <Button
                      key={day}
                      variant={settings.workingDays.includes(day) ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => toggleWorkingDay(day)}
                      className="gap-1"
                    >
                      {settings.workingDays.includes(day) && <Check className="w-3 h-3" />}
                      {day.slice(0, 3)}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  {settings.workingDays.length} days selected
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="time" className="mt-0 space-y-4">
            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk'] flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Time Slot Configuration
                </CardTitle>
                <CardDescription className="text-xs">Configure default time slots for scheduling</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Default Class Duration (minutes)</Label>
                    <Input 
                      type="number" 
                      value={settings.defaultClassDuration}
                      onChange={(e) => updateSetting('defaultClassDuration', parseInt(e.target.value) || 60)}
                      min={30}
                      max={180}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Break Duration (minutes)</Label>
                    <Input 
                      type="number" 
                      value={settings.breakDuration}
                      onChange={(e) => updateSetting('breakDuration', parseInt(e.target.value) || 15)}
                      min={5}
                      max={60}
                    />
                  </div>
                </div>
                <Separator />
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Day Start Time</Label>
                    <Input 
                      type="time" 
                      value={settings.preferredStartTime}
                      onChange={(e) => updateSetting('preferredStartTime', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Day End Time</Label>
                    <Input 
                      type="time" 
                      value={settings.preferredEndTime}
                      onChange={(e) => updateSetting('preferredEndTime', e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm">Lunch Break Start</Label>
                    <Input 
                      type="time" 
                      value={settings.lunchBreakStart}
                      onChange={(e) => updateSetting('lunchBreakStart', e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-sm">Lunch Break End</Label>
                    <Input 
                      type="time" 
                      value={settings.lunchBreakEnd}
                      onChange={(e) => updateSetting('lunchBreakEnd', e.target.value)}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk']">Default Time Slots</CardTitle>
                <CardDescription className="text-xs">
                  {settings.defaultTimeSlots.length} time slots configured
                </CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="flex gap-2 items-end">
                  <div className="space-y-1 flex-1">
                    <Label className="text-xs">Start</Label>
                    <Input 
                      type="time" 
                      value={newTimeSlot.start}
                      onChange={(e) => setNewTimeSlot(prev => ({ ...prev, start: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1 flex-1">
                    <Label className="text-xs">End</Label>
                    <Input 
                      type="time" 
                      value={newTimeSlot.end}
                      onChange={(e) => setNewTimeSlot(prev => ({ ...prev, end: e.target.value }))}
                    />
                  </div>
                  <Button onClick={addTimeSlot} size="sm" className="gap-1">
                    <Plus className="w-3 h-3" />
                    Add
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {settings.defaultTimeSlots.map((slot) => (
                    <Badge key={slot} variant="secondary" className="text-xs py-1 px-2 gap-1">
                      {slot}
                      <button 
                        onClick={() => removeTimeSlot(slot)}
                        className="ml-1 hover:text-destructive"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="scheduling" className="mt-0 space-y-4">
            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk'] flex items-center gap-2">
                  <Dna className="w-4 h-4" />
                  Scheduling Constraints
                </CardTitle>
                <CardDescription className="text-xs">Configure scheduling rules and limits</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Max Classes Per Day</Label>
                    <span className="text-sm font-mono">{settings.maxClassesPerDay}</span>
                  </div>
                  <Slider 
                    value={[settings.maxClassesPerDay]} 
                    onValueChange={([v]) => updateSetting('maxClassesPerDay', v)}
                    min={1}
                    max={10}
                    step={1}
                  />
                  <p className="text-xs text-muted-foreground">Maximum classes a teacher can have per day</p>
                </div>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Max Consecutive Classes</Label>
                    <span className="text-sm font-mono">{settings.maxConsecutiveClasses}</span>
                  </div>
                  <Slider 
                    value={[settings.maxConsecutiveClasses]} 
                    onValueChange={([v]) => updateSetting('maxConsecutiveClasses', v)}
                    min={1}
                    max={6}
                    step={1}
                  />
                  <p className="text-xs text-muted-foreground">Maximum consecutive classes before a break</p>
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Automatic Breaks</Label>
                    <p className="text-xs text-muted-foreground">Insert breaks between consecutive classes</p>
                  </div>
                  <Switch 
                    checked={settings.automaticBreaks} 
                    onCheckedChange={(v) => updateSetting('automaticBreaks', v)} 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Year Level Priority</Label>
                    <p className="text-xs text-muted-foreground">Prioritize higher year levels in scheduling</p>
                  </div>
                  <Switch 
                    checked={settings.yearLevelPriority} 
                    onCheckedChange={(v) => updateSetting('yearLevelPriority', v)} 
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk']">Genetic Algorithm Settings</CardTitle>
                <CardDescription className="text-xs">Configure AI schedule generation parameters</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Population Size</Label>
                    <span className="text-sm font-mono">{settings.defaultPopulationSize}</span>
                  </div>
                  <Slider 
                    value={[settings.defaultPopulationSize]} 
                    onValueChange={([v]) => updateSetting('defaultPopulationSize', v)}
                    min={50}
                    max={500}
                    step={25}
                  />
                  <p className="text-xs text-muted-foreground">Higher values = better quality, slower generation</p>
                </div>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Generations</Label>
                    <span className="text-sm font-mono">{settings.defaultGenerations}</span>
                  </div>
                  <Slider 
                    value={[settings.defaultGenerations]} 
                    onValueChange={([v]) => updateSetting('defaultGenerations', v)}
                    min={50}
                    max={500}
                    step={25}
                  />
                  <p className="text-xs text-muted-foreground">Number of evolution cycles</p>
                </div>
                <Separator />
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Mutation Rate</Label>
                    <span className="text-sm font-mono">{(settings.defaultMutationRate * 100).toFixed(0)}%</span>
                  </div>
                  <Slider 
                    value={[settings.defaultMutationRate * 100]} 
                    onValueChange={([v]) => updateSetting('defaultMutationRate', v / 100)}
                    min={1}
                    max={30}
                    step={1}
                  />
                  <p className="text-xs text-muted-foreground">Higher values = more exploration, potentially less stable</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="mt-0 space-y-4">
            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk'] flex items-center gap-2">
                  <Bell className="w-4 h-4" />
                  Notification Preferences
                </CardTitle>
                <CardDescription className="text-xs">Manage notification settings</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Conflict Alerts</Label>
                    <p className="text-xs text-muted-foreground">Get notified of scheduling conflicts</p>
                  </div>
                  <Switch 
                    checked={settings.conflictAlerts} 
                    onCheckedChange={(v) => updateSetting('conflictAlerts', v)} 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Generation Complete</Label>
                    <p className="text-xs text-muted-foreground">Alert when schedule is generated</p>
                  </div>
                  <Switch 
                    checked={settings.generationComplete} 
                    onCheckedChange={(v) => updateSetting('generationComplete', v)} 
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Email Reports</Label>
                    <p className="text-xs text-muted-foreground">Receive weekly schedule reports via email</p>
                  </div>
                  <Switch 
                    checked={settings.emailReports} 
                    onCheckedChange={(v) => updateSetting('emailReports', v)} 
                  />
                </div>
                {settings.emailReports && (
                  <>
                    <Separator />
                    <div className="space-y-2">
                      <Label className="text-sm">Notification Email</Label>
                      <Input 
                        type="email" 
                        placeholder="admin@fullbright.edu"
                        value={settings.notificationEmail}
                        onChange={(e) => updateSetting('notificationEmail', e.target.value)}
                      />
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="mt-0 space-y-4">
            <Card className="border-2">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-['Space_Grotesk'] flex items-center gap-2">
                  <Building2 className="w-4 h-4" />
                  System Information
                </CardTitle>
                <CardDescription className="text-xs">Current system status and statistics</CardDescription>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-3">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">Version</p>
                    <p className="font-mono text-sm font-semibold">1.0.0</p>
                  </div>
                  <div className="space-y-2 p-3 bg-muted/50 rounded-lg">
                    <p className="text-xs text-muted-foreground">Last Updated</p>
                    <p className="font-semibold text-sm">January 2025</p>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">Resource Statistics</p>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-blue-50 dark:bg-blue-950 rounded-lg text-center">
                      <p className="text-2xl font-bold text-blue-600">{teachers.length}</p>
                      <p className="text-xs text-muted-foreground">Teachers</p>
                    </div>
                    <div className="p-3 bg-green-50 dark:bg-green-950 rounded-lg text-center">
                      <p className="text-2xl font-bold text-green-600">{subjects.length}</p>
                      <p className="text-xs text-muted-foreground">Subjects</p>
                    </div>
                    <div className="p-3 bg-purple-50 dark:bg-purple-950 rounded-lg text-center">
                      <p className="text-2xl font-bold text-purple-600">{rooms.length}</p>
                      <p className="text-xs text-muted-foreground">Rooms</p>
                    </div>
                    <div className="p-3 bg-orange-50 dark:bg-orange-950 rounded-lg text-center">
                      <p className="text-2xl font-bold text-orange-600">{sections.length}</p>
                      <p className="text-xs text-muted-foreground">Sections</p>
                    </div>
                    <div className="p-3 bg-cyan-50 dark:bg-cyan-950 rounded-lg text-center">
                      <p className="text-2xl font-bold text-cyan-600">{departments.length}</p>
                      <p className="text-xs text-muted-foreground">Departments</p>
                    </div>
                    <div className="p-3 bg-rose-50 dark:bg-rose-950 rounded-lg text-center">
                      <p className="text-2xl font-bold text-rose-600">{schedule.length}</p>
                      <p className="text-xs text-muted-foreground">Scheduled</p>
                    </div>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground font-medium">Institution</p>
                  <p className="font-semibold">Fullbright College</p>
                  <p className="text-xs text-muted-foreground">
                    Academic Scheduling System for class timetable management and resource optimization.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Alert className="border-blue-200 bg-blue-50/50">
              <Info className="w-4 h-4 text-blue-600" />
              <AlertDescription className="text-sm">
                Settings are stored locally in your browser. Use the Export function to backup your settings.
              </AlertDescription>
            </Alert>
          </TabsContent>
        </ScrollArea>
      </Tabs>

      {/* Reset Confirmation Dialog */}
      <Dialog open={showResetDialog} onOpenChange={setShowResetDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset Settings</DialogTitle>
            <DialogDescription>
              Are you sure you want to reset all settings to their default values? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <Alert className="border-orange-200 bg-orange-50/50">
            <AlertTriangle className="w-4 h-4 text-orange-600" />
            <AlertDescription className="text-sm">
              All custom configurations including time slots and scheduling preferences will be reset.
            </AlertDescription>
          </Alert>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowResetDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReset}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset All Settings
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
