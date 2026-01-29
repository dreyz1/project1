import { useState, useMemo } from 'react';
import { useSchedule } from '@/context/ScheduleContext';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  History, 
  Save, 
  RotateCcw, 
  Trash2, 
  Eye, 
  GitCompare, 
  Plus, 
  Minus, 
  Edit,
  Clock,
  User,
  CheckCircle2,
  AlertTriangle,
  Info
} from 'lucide-react';
import { toast } from 'sonner';
import { ScheduleVersion, ScheduleChange, ScheduleEntry } from '@/types';

export default function ScheduleHistoryPage() {
  const { 
    schedule,
    scheduleVersions, 
    currentVersionId,
    teachers,
    subjects,
    rooms,
    sections,
    saveScheduleVersion,
    loadScheduleVersion,
    deleteScheduleVersion,
    getVersionChanges,
    rollbackToVersion,
    compareVersions
  } = useSchedule();
  const { user, hasPermission } = useAuth();

  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showCompareDialog, setShowCompareDialog] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [versionName, setVersionName] = useState('');
  const [versionDescription, setVersionDescription] = useState('');
  const [selectedVersion, setSelectedVersion] = useState<ScheduleVersion | null>(null);
  const [compareVersion1, setCompareVersion1] = useState<string>('');
  const [compareVersion2, setCompareVersion2] = useState<string>('');
  const [versionToDelete, setVersionToDelete] = useState<ScheduleVersion | null>(null);

  const canManageVersions = hasPermission('admin') || hasPermission('scheduler');

  const sortedVersions = useMemo(() => {
    return [...scheduleVersions].sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [scheduleVersions]);

  const handleSaveVersion = () => {
    if (!versionName.trim()) {
      toast.error('Please enter a version name');
      return;
    }
    
    saveScheduleVersion(versionName.trim(), versionDescription.trim(), user?.name || 'Admin');
    toast.success(`Version "${versionName}" saved successfully`);
    setVersionName('');
    setVersionDescription('');
    setShowSaveDialog(false);
  };

  const handleLoadVersion = (version: ScheduleVersion) => {
    loadScheduleVersion(version.id);
    toast.success(`Loaded version: ${version.name}`);
  };

  const handleRollback = (version: ScheduleVersion) => {
    rollbackToVersion(version.id);
    toast.success(`Rolled back to: ${version.name}`);
  };

  const handleDeleteVersion = () => {
    if (versionToDelete) {
      deleteScheduleVersion(versionToDelete.id);
      toast.success(`Version "${versionToDelete.name}" deleted`);
      setVersionToDelete(null);
      setShowDeleteConfirm(false);
    }
  };

  const viewVersionChanges = (version: ScheduleVersion) => {
    setSelectedVersion(version);
    setShowViewDialog(true);
  };

  const getEntryDetails = (entry: ScheduleEntry) => {
    const teacher = teachers.find(t => t.id === entry.teacherId);
    const subject = subjects.find(s => s.id === entry.subjectId);
    const room = rooms.find(r => r.id === entry.roomId);
    const section = sections.find(s => s.id === entry.sectionId);
    
    return {
      teacher: teacher?.name || 'Unknown',
      subject: subject?.name || 'Unknown',
      subjectCode: subject?.code || 'N/A',
      room: room?.name || 'Unknown',
      section: section?.name || 'Unknown',
    };
  };

  const comparisonResult = useMemo(() => {
    if (compareVersion1 && compareVersion2) {
      return compareVersions(compareVersion1, compareVersion2);
    }
    return null;
  }, [compareVersion1, compareVersion2, compareVersions]);

  const versionChanges = useMemo(() => {
    if (selectedVersion) {
      return getVersionChanges(selectedVersion.id);
    }
    return [];
  }, [selectedVersion, getVersionChanges]);

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="p-4 h-screen flex flex-col overflow-hidden">
      <div className="flex items-center justify-between flex-shrink-0 mb-4">
        <div>
          <h1 className="text-2xl font-bold font-['Space_Grotesk']">Schedule History</h1>
          <p className="text-muted-foreground text-sm">
            Track changes and manage schedule versions
          </p>
        </div>
        <div className="flex gap-2">
          {canManageVersions && (
            <>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setShowCompareDialog(true)}
                disabled={scheduleVersions.length < 2}
                className="gap-1 h-8 text-xs"
              >
                <GitCompare className="w-3 h-3" />
                Compare
              </Button>
              <Button 
                size="sm" 
                onClick={() => setShowSaveDialog(true)}
                disabled={schedule.length === 0}
                className="gap-1 h-8 text-xs"
              >
                <Save className="w-3 h-3" />
                Save Version
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-3 flex-shrink-0 mb-4">
        <Card className="border-2">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Versions</p>
                <p className="text-2xl font-bold font-['Space_Grotesk']">{scheduleVersions.length}</p>
              </div>
              <History className="w-8 h-8 text-blue-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Current Schedule</p>
                <p className="text-2xl font-bold font-['Space_Grotesk']">{schedule.length}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Latest Changes</p>
                <p className="text-2xl font-bold font-['Space_Grotesk']">
                  {sortedVersions[0]?.changesSummary 
                    ? sortedVersions[0].changesSummary.added + sortedVersions[0].changesSummary.removed + sortedVersions[0].changesSummary.modified
                    : 0}
                </p>
              </div>
              <Edit className="w-8 h-8 text-orange-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
        <Card className="border-2">
          <CardContent className="p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Active Version</p>
                <p className="text-lg font-bold font-['Space_Grotesk'] truncate max-w-[120px]">
                  {sortedVersions.find(v => v.isActive)?.name || 'None'}
                </p>
              </div>
              <Clock className="w-8 h-8 text-purple-500 opacity-50" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Version List */}
      <Card className="flex-1 min-h-0 border-2 flex flex-col overflow-hidden">
        <CardHeader className="flex-shrink-0 py-3 px-4">
          <CardTitle className="text-sm font-['Space_Grotesk']">Version History</CardTitle>
          <CardDescription className="text-xs">All saved schedule versions</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 min-h-0 p-0 overflow-auto">
          {scheduleVersions.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center p-8">
              <History className="w-12 h-12 mb-3 opacity-20" />
              <h3 className="font-semibold mb-1">No Versions Saved</h3>
              <p className="text-muted-foreground text-sm mb-4">
                Save your first schedule version to start tracking changes
              </p>
              {canManageVersions && schedule.length > 0 && (
                <Button size="sm" onClick={() => setShowSaveDialog(true)}>
                  <Save className="w-3 h-3 mr-1" />
                  Save Current Schedule
                </Button>
              )}
            </div>
          ) : (
            <div className="divide-y">
              {sortedVersions.map((version, index) => (
                <div 
                  key={version.id} 
                  className={`p-4 hover:bg-muted/50 transition-colors ${
                    version.isActive ? 'bg-green-50/50 border-l-4 border-l-green-500' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-sm truncate">{version.name}</h4>
                        {version.isActive && (
                          <Badge className="bg-green-500 text-[10px] h-4">Active</Badge>
                        )}
                        {index === 0 && (
                          <Badge variant="outline" className="text-[10px] h-4">Latest</Badge>
                        )}
                      </div>
                      {version.description && (
                        <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                          {version.description}
                        </p>
                      )}
                      <div className="flex items-center gap-4 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDate(version.createdAt)}
                        </span>
                        <span className="flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {version.createdBy}
                        </span>
                      </div>
                      {version.changesSummary && (
                        <div className="flex items-center gap-3 mt-2">
                          {version.changesSummary.added > 0 && (
                            <span className="flex items-center gap-1 text-[10px] text-green-600">
                              <Plus className="w-3 h-3" />
                              {version.changesSummary.added} added
                            </span>
                          )}
                          {version.changesSummary.removed > 0 && (
                            <span className="flex items-center gap-1 text-[10px] text-red-600">
                              <Minus className="w-3 h-3" />
                              {version.changesSummary.removed} removed
                            </span>
                          )}
                          {version.changesSummary.modified > 0 && (
                            <span className="flex items-center gap-1 text-[10px] text-orange-600">
                              <Edit className="w-3 h-3" />
                              {version.changesSummary.modified} modified
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => viewVersionChanges(version)}
                      >
                        <Eye className="w-3 h-3" />
                      </Button>
                      {canManageVersions && !version.isActive && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={() => handleLoadVersion(version)}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={() => handleRollback(version)}
                          >
                            <RotateCcw className="w-3 h-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-red-500 hover:text-red-600"
                            onClick={() => {
                              setVersionToDelete(version);
                              setShowDeleteConfirm(true);
                            }}
                          >
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save Version Dialog */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Schedule Version</DialogTitle>
            <DialogDescription>
              Create a snapshot of the current schedule for future reference
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Version Name *</label>
              <Input
                placeholder="e.g., Fall 2024 Final"
                value={versionName}
                onChange={(e) => setVersionName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description (Optional)</label>
              <Textarea
                placeholder="Describe the changes in this version..."
                value={versionDescription}
                onChange={(e) => setVersionDescription(e.target.value)}
                rows={3}
              />
            </div>
            <Alert className="border-blue-200 bg-blue-50/50">
              <Info className="w-4 h-4 text-blue-600" />
              <AlertDescription className="text-sm">
                This will save {schedule.length} schedule entries as a new version.
              </AlertDescription>
            </Alert>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveVersion}>
              <Save className="w-4 h-4 mr-2" />
              Save Version
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Changes Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Version Details: {selectedVersion?.name}</DialogTitle>
            <DialogDescription>
              {selectedVersion && formatDate(selectedVersion.createdAt)} by {selectedVersion?.createdBy}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[400px]">
            {versionChanges.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <History className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No changes recorded for this version</p>
                <p className="text-xs mt-1">This may be the first version or changes weren't tracked</p>
              </div>
            ) : (
              <div className="space-y-3">
                {versionChanges.map((change) => {
                  const details = getEntryDetails(change.entry);
                  return (
                    <div 
                      key={change.id}
                      className={`p-3 rounded-lg border ${
                        change.type === 'added' ? 'bg-green-50 border-green-200' :
                        change.type === 'removed' ? 'bg-red-50 border-red-200' :
                        'bg-orange-50 border-orange-200'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        {change.type === 'added' && <Plus className="w-4 h-4 text-green-600" />}
                        {change.type === 'removed' && <Minus className="w-4 h-4 text-red-600" />}
                        {change.type === 'modified' && <Edit className="w-4 h-4 text-orange-600" />}
                        <span className="font-medium text-sm capitalize">{change.type}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div><span className="text-muted-foreground">Subject:</span> {details.subjectCode} - {details.subject}</div>
                        <div><span className="text-muted-foreground">Teacher:</span> {details.teacher}</div>
                        <div><span className="text-muted-foreground">Room:</span> {details.room}</div>
                        <div><span className="text-muted-foreground">Section:</span> {details.section}</div>
                        <div><span className="text-muted-foreground">Day:</span> {change.entry.day}</div>
                        <div><span className="text-muted-foreground">Time:</span> {change.entry.startTime} - {change.entry.endTime}</div>
                      </div>
                      {change.type === 'modified' && change.previousEntry && (
                        <div className="mt-2 pt-2 border-t border-dashed text-xs text-muted-foreground">
                          <span className="font-medium">Previous:</span> {change.previousEntry.day} {change.previousEntry.startTime}-{change.previousEntry.endTime}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowViewDialog(false)}>
              Close
            </Button>
            {canManageVersions && selectedVersion && !selectedVersion.isActive && (
              <Button onClick={() => {
                handleRollback(selectedVersion);
                setShowViewDialog(false);
              }}>
                <RotateCcw className="w-4 h-4 mr-2" />
                Rollback to This Version
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Compare Versions Dialog */}
      <Dialog open={showCompareDialog} onOpenChange={setShowCompareDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Compare Versions</DialogTitle>
            <DialogDescription>
              Select two versions to compare their differences
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Version 1 (Older)</label>
              <Select value={compareVersion1} onValueChange={setCompareVersion1}>
                <SelectTrigger>
                  <SelectValue placeholder="Select version" />
                </SelectTrigger>
                <SelectContent>
                  {sortedVersions.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Version 2 (Newer)</label>
              <Select value={compareVersion2} onValueChange={setCompareVersion2}>
                <SelectTrigger>
                  <SelectValue placeholder="Select version" />
                </SelectTrigger>
                <SelectContent>
                  {sortedVersions.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {comparisonResult && (
            <ScrollArea className="max-h-[300px]">
              <div className="space-y-4">
                {comparisonResult.added.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-green-600 mb-2 flex items-center gap-1">
                      <Plus className="w-4 h-4" />
                      Added ({comparisonResult.added.length})
                    </h4>
                    <div className="space-y-2">
                      {comparisonResult.added.slice(0, 5).map(entry => {
                        const details = getEntryDetails(entry);
                        return (
                          <div key={entry.id} className="text-xs p-2 bg-green-50 rounded border border-green-200">
                            {details.subjectCode} - {details.subject} | {details.section} | {entry.day} {entry.startTime}
                          </div>
                        );
                      })}
                      {comparisonResult.added.length > 5 && (
                        <p className="text-xs text-muted-foreground">...and {comparisonResult.added.length - 5} more</p>
                      )}
                    </div>
                  </div>
                )}
                {comparisonResult.removed.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-red-600 mb-2 flex items-center gap-1">
                      <Minus className="w-4 h-4" />
                      Removed ({comparisonResult.removed.length})
                    </h4>
                    <div className="space-y-2">
                      {comparisonResult.removed.slice(0, 5).map(entry => {
                        const details = getEntryDetails(entry);
                        return (
                          <div key={entry.id} className="text-xs p-2 bg-red-50 rounded border border-red-200">
                            {details.subjectCode} - {details.subject} | {details.section} | {entry.day} {entry.startTime}
                          </div>
                        );
                      })}
                      {comparisonResult.removed.length > 5 && (
                        <p className="text-xs text-muted-foreground">...and {comparisonResult.removed.length - 5} more</p>
                      )}
                    </div>
                  </div>
                )}
                {comparisonResult.modified.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm text-orange-600 mb-2 flex items-center gap-1">
                      <Edit className="w-4 h-4" />
                      Modified ({comparisonResult.modified.length})
                    </h4>
                    <div className="space-y-2">
                      {comparisonResult.modified.slice(0, 5).map(({ old: oldEntry, new: newEntry }) => {
                        const newDetails = getEntryDetails(newEntry);
                        return (
                          <div key={newEntry.id} className="text-xs p-2 bg-orange-50 rounded border border-orange-200">
                            {newDetails.subjectCode} - {newDetails.subject}: {oldEntry.day} {oldEntry.startTime} → {newEntry.day} {newEntry.startTime}
                          </div>
                        );
                      })}
                      {comparisonResult.modified.length > 5 && (
                        <p className="text-xs text-muted-foreground">...and {comparisonResult.modified.length - 5} more</p>
                      )}
                    </div>
                  </div>
                )}
                {comparisonResult.added.length === 0 && comparisonResult.removed.length === 0 && comparisonResult.modified.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle2 className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <p>No differences found between these versions</p>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompareDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Version</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{versionToDelete?.name}"? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <Alert className="border-red-200 bg-red-50/50">
            <AlertTriangle className="w-4 h-4 text-red-600" />
            <AlertDescription className="text-sm">
              This will permanently delete this version and its history.
            </AlertDescription>
          </Alert>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteConfirm(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteVersion}>
              <Trash2 className="w-4 h-4 mr-2" />
              Delete Version
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
