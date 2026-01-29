import { useState, useRef } from 'react';
import { useSchedule } from '@/context/ScheduleContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Pencil, Trash2, Upload, FileSpreadsheet, AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Room } from '@/types';

const roomTypes = ['Classroom', 'Laboratory', 'Auditorium', 'Library', 'Gymnasium'];

interface CSVPreviewRow {
  name: string;
  capacity: number;
  type: string;
  valid: boolean;
  errors: string[];
}

export default function RoomsPage() {
  const { rooms, addRoom, updateRoom, deleteRoom } = useSchedule();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCSVDialogOpen, setIsCSVDialogOpen] = useState(false);
  const [csvPreview, setCsvPreview] = useState<CSVPreviewRow[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    capacity: 30,
    type: 'Classroom',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingRoom) {
      updateRoom(editingRoom.id, formData);
      toast.success('Room updated successfully');
    } else {
      const newRoom: Room = {
        id: Date.now().toString(),
        ...formData,
      };
      addRoom(newRoom);
      toast.success('Room added successfully');
    }
    
    setIsDialogOpen(false);
    resetForm();
  };

  const handleEdit = (room: Room) => {
    setEditingRoom(room);
    setFormData({
      name: room.name,
      capacity: room.capacity,
      type: room.type,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this room?')) {
      deleteRoom(id);
      toast.success('Room deleted successfully');
    }
  };

  const resetForm = () => {
    setEditingRoom(null);
    setFormData({ name: '', capacity: 30, type: 'Classroom' });
  };

  const parseCSV = (text: string): CSVPreviewRow[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    
    const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
    const nameIndex = headers.findIndex(h => h.includes('name') || h.includes('room'));
    const capacityIndex = headers.findIndex(h => h.includes('capacity') || h.includes('size'));
    const typeIndex = headers.findIndex(h => h.includes('type'));
    
    const validTypes = roomTypes.map(t => t.toLowerCase());
    
    return lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim());
      const name = nameIndex >= 0 ? values[nameIndex] || '' : '';
      const capacityStr = capacityIndex >= 0 ? values[capacityIndex] || '30' : '30';
      const capacity = parseInt(capacityStr) || 30;
      const typeRaw = typeIndex >= 0 ? values[typeIndex] || 'Classroom' : 'Classroom';
      
      const errors: string[] = [];
      if (!name) errors.push('Name is required');
      if (capacity < 1 || capacity > 500) errors.push('Capacity must be 1-500');
      if (!validTypes.includes(typeRaw.toLowerCase())) errors.push(`Invalid type: ${typeRaw}`);
      if (rooms.some(r => r.name.toLowerCase() === name.toLowerCase())) errors.push('Room already exists');
      
      const type = roomTypes.find(t => t.toLowerCase() === typeRaw.toLowerCase()) || 'Classroom';
      
      return {
        name,
        capacity,
        type,
        valid: errors.length === 0,
        errors,
      };
    }).filter(row => row.name);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    if (!file.name.endsWith('.csv')) {
      toast.error('Please upload a CSV file');
      return;
    }
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const preview = parseCSV(text);
      setCsvPreview(preview);
      setCsvErrors([]);
      if (preview.length === 0) {
        setCsvErrors(['No valid data found in CSV. Make sure it has headers: name, capacity, type']);
      }
    };
    reader.readAsText(file);
  };

  const handleImportCSV = () => {
    const validRows = csvPreview.filter(row => row.valid);
    if (validRows.length === 0) {
      toast.error('No valid rows to import');
      return;
    }
    
    validRows.forEach(row => {
      const newRoom: Room = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: row.name,
        capacity: row.capacity,
        type: row.type,
      };
      addRoom(newRoom);
    });
    
    toast.success(`Successfully imported ${validRows.length} rooms`);
    setIsCSVDialogOpen(false);
    setCsvPreview([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const downloadTemplate = () => {
    const template = 'name,capacity,type\nRoom 101,40,Classroom\nScience Lab A,25,Laboratory\nMain Auditorium,200,Auditorium';
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rooms_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-['Space_Grotesk']">Rooms</h1>
          <p className="text-muted-foreground mt-1">Manage classroom and facility spaces</p>
        </div>
        <div className="flex gap-3">
          <Dialog open={isCSVDialogOpen} onOpenChange={setIsCSVDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Upload className="w-4 h-4" />
                Import CSV
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Import Rooms from CSV</DialogTitle>
                <DialogDescription>
                  Upload a CSV file with columns: name, capacity, type (Classroom/Laboratory/Auditorium/Library/Gymnasium)
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="flex-1"
                  />
                  <Button variant="outline" size="sm" onClick={downloadTemplate} className="gap-1">
                    <Download className="w-4 h-4" />
                    Template
                  </Button>
                </div>
                
                {csvErrors.length > 0 && (
                  <Alert className="border-red-200 bg-red-50/50">
                    <AlertTriangle className="w-4 h-4 text-red-600" />
                    <AlertDescription className="text-sm text-red-600">
                      {csvErrors.join('. ')}
                    </AlertDescription>
                  </Alert>
                )}
                
                {csvPreview.length > 0 && (
                  <>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        Preview: {csvPreview.filter(r => r.valid).length} valid, {csvPreview.filter(r => !r.valid).length} with errors
                      </span>
                    </div>
                    <ScrollArea className="h-[250px] border rounded-lg">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-8">Status</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Capacity</TableHead>
                            <TableHead>Type</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {csvPreview.map((row, idx) => (
                            <TableRow key={idx} className={row.valid ? '' : 'bg-red-50/50'}>
                              <TableCell>
                                {row.valid ? (
                                  <CheckCircle2 className="w-4 h-4 text-green-500" />
                                ) : (
                                  <AlertTriangle className="w-4 h-4 text-red-500" />
                                )}
                              </TableCell>
                              <TableCell className="font-medium">{row.name || '-'}</TableCell>
                              <TableCell>{row.capacity}</TableCell>
                              <TableCell>
                                {row.type || '-'}
                                {row.errors.length > 0 && (
                                  <p className="text-xs text-red-500 mt-1">{row.errors.join(', ')}</p>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </ScrollArea>
                  </>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => {
                  setIsCSVDialogOpen(false);
                  setCsvPreview([]);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}>
                  Cancel
                </Button>
                <Button 
                  onClick={handleImportCSV} 
                  disabled={csvPreview.filter(r => r.valid).length === 0}
                  className="gap-2"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  Import {csvPreview.filter(r => r.valid).length} Rooms
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Room
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingRoom ? 'Edit Room' : 'Add New Room'}</DialogTitle>
                <DialogDescription>Enter room details below</DialogDescription>
              </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Room Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Room 101"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="capacity">Capacity</Label>
                <Input
                  id="capacity"
                  type="number"
                  min="1"
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Room Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {roomTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  {editingRoom ? 'Update' : 'Add'} Room
                </Button>
              </div>
            </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-card rounded-lg border-2 shadow-sm">
        {rooms.length === 0 ? (
          <div className="text-center py-16">
            <h3 className="text-lg font-semibold mb-2">No rooms added yet</h3>
            <p className="text-muted-foreground mb-6">Start by adding your first room</p>
            <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Your First Room
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">Room Name</TableHead>
                <TableHead className="font-semibold">Type</TableHead>
                <TableHead className="font-semibold">Capacity</TableHead>
                <TableHead className="text-right font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rooms.map((room) => (
                <TableRow key={room.id}>
                  <TableCell className="font-medium">{room.name}</TableCell>
                  <TableCell>{room.type}</TableCell>
                  <TableCell>{room.capacity} students</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(room)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(room.id)}
                        className="text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
