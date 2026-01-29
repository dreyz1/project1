import { useState, useRef } from 'react';
import { useSchedule } from '@/context/ScheduleContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Pencil, Trash2, Upload, FileSpreadsheet, AlertTriangle, CheckCircle2, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Teacher } from '@/types';

interface CSVPreviewRow {
  name: string;
  email: string;
  department: string;
  valid: boolean;
  errors: string[];
}

export default function TeachersPage() {
  const { teachers, departments, addTeacher, updateTeacher, deleteTeacher } = useSchedule();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCSVDialogOpen, setIsCSVDialogOpen] = useState(false);
  const [csvPreview, setCsvPreview] = useState<CSVPreviewRow[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    department: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingTeacher) {
      updateTeacher(editingTeacher.id, {
        ...formData,
        availability: editingTeacher.availability,
      });
      toast.success('Teacher updated successfully');
    } else {
      const newTeacher: Teacher = {
        id: Date.now().toString(),
        ...formData,
        availability: [],
      };
      addTeacher(newTeacher);
      toast.success('Teacher added successfully');
    }
    
    setIsDialogOpen(false);
    resetForm();
  };

  const handleEdit = (teacher: Teacher) => {
    setEditingTeacher(teacher);
    setFormData({
      name: teacher.name,
      email: teacher.email,
      department: teacher.department,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this teacher?')) {
      deleteTeacher(id);
      toast.success('Teacher deleted successfully');
    }
  };

  const resetForm = () => {
    setEditingTeacher(null);
    setFormData({ name: '', email: '', department: '' });
  };

  const handleDialogClose = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      resetForm();
    }
  };

  const parseCSV = (text: string): CSVPreviewRow[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    
    const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
    const nameIndex = headers.findIndex(h => h.includes('name'));
    const emailIndex = headers.findIndex(h => h.includes('email'));
    const deptIndex = headers.findIndex(h => h.includes('department') || h.includes('dept'));
    
    const departmentNames = departments.map(d => d.name.toLowerCase());
    
    return lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim());
      const name = nameIndex >= 0 ? values[nameIndex] || '' : '';
      const email = emailIndex >= 0 ? values[emailIndex] || '' : '';
      const department = deptIndex >= 0 ? values[deptIndex] || '' : '';
      
      const errors: string[] = [];
      if (!name) errors.push('Name is required');
      if (!email) errors.push('Email is required');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Invalid email format');
      if (!department) errors.push('Department is required');
      else if (!departmentNames.includes(department.toLowerCase())) errors.push(`Unknown department: ${department}`);
      if (teachers.some(t => t.email.toLowerCase() === email.toLowerCase())) errors.push('Email already exists');
      
      return {
        name,
        email,
        department: departments.find(d => d.name.toLowerCase() === department.toLowerCase())?.name || department,
        valid: errors.length === 0,
        errors,
      };
    }).filter(row => row.name || row.email || row.department);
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
        setCsvErrors(['No valid data found in CSV. Make sure it has headers: name, email, department']);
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
      const newTeacher: Teacher = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: row.name,
        email: row.email,
        department: row.department,
        availability: [],
      };
      addTeacher(newTeacher);
    });
    
    toast.success(`Successfully imported ${validRows.length} teachers`);
    setIsCSVDialogOpen(false);
    setCsvPreview([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const downloadTemplate = () => {
    const template = 'name,email,department\nJohn Smith,john.smith@fullbright.edu,Science\nJane Doe,jane.doe@fullbright.edu,Mathematics';
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'teachers_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-['Space_Grotesk']">Teachers</h1>
          <p className="text-muted-foreground mt-1">Manage teaching staff and their details</p>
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
                <DialogTitle>Import Teachers from CSV</DialogTitle>
                <DialogDescription>
                  Upload a CSV file with columns: name, email, department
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
                            <TableHead>Email</TableHead>
                            <TableHead>Department</TableHead>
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
                              <TableCell>{row.email || '-'}</TableCell>
                              <TableCell>
                                {row.department || '-'}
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
                  Import {csvPreview.filter(r => r.valid).length} Teachers
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Teacher
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingTeacher ? 'Edit Teacher' : 'Add New Teacher'}</DialogTitle>
                <DialogDescription>
                  {editingTeacher ? 'Update teacher information' : 'Enter teacher details below'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Dr. John Smith"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="john.smith@fullbright.edu"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Select
                    value={formData.department}
                    onValueChange={(value) => setFormData({ ...formData, department: value })}
                    required
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      {departments.map((dept) => (
                        <SelectItem key={dept.id} value={dept.name}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => handleDialogClose(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button type="submit" className="flex-1">
                    {editingTeacher ? 'Update' : 'Add'} Teacher
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-card rounded-lg border-2 shadow-sm">
        {teachers.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-16 h-16 bg-muted rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Plus className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold mb-2">No teachers added yet</h3>
            <p className="text-muted-foreground mb-6">Start by adding your first teacher</p>
            <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Your First Teacher
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">Name</TableHead>
                <TableHead className="font-semibold">Email</TableHead>
                <TableHead className="font-semibold">Department</TableHead>
                <TableHead className="font-semibold">Availability</TableHead>
                <TableHead className="text-right font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teachers.map((teacher) => (
                <TableRow key={teacher.id} className="hover:bg-muted/50">
                  <TableCell className="font-medium">{teacher.name}</TableCell>
                  <TableCell className="text-muted-foreground">{teacher.email}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent/10 text-accent">
                      {teacher.department}
                    </span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {teacher.availability.length > 0
                      ? `${teacher.availability.length} blocks`
                      : 'Not set'}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEdit(teacher)}
                        className="gap-1"
                      >
                        <Pencil className="w-4 h-4" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(teacher.id)}
                        className="gap-1 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete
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
