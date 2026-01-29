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
import { Section } from '@/types';

interface CSVPreviewRow {
  name: string;
  grade: string;
  yearLevel: 1 | 2 | 3 | 4;
  studentCount: number;
  department: string;
  valid: boolean;
  errors: string[];
}

export default function SectionsPage() {
  const { sections, departments, addSection, updateSection, deleteSection } = useSchedule();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCSVDialogOpen, setIsCSVDialogOpen] = useState(false);
  const [csvPreview, setCsvPreview] = useState<CSVPreviewRow[]>([]);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    grade: '',
    yearLevel: 1 as 1 | 2 | 3 | 4,
    studentCount: 25,
    department: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingSection) {
      updateSection(editingSection.id, formData);
      toast.success('Section updated successfully');
    } else {
      const newSection: Section = {
        id: Date.now().toString(),
        ...formData,
      };
      addSection(newSection);
      toast.success('Section added successfully');
    }
    
    setIsDialogOpen(false);
    resetForm();
  };

  const handleEdit = (section: Section) => {
    setEditingSection(section);
    setFormData({
      name: section.name,
      grade: section.grade,
      yearLevel: section.yearLevel || 1,
      studentCount: section.studentCount,
      department: section.department,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this section?')) {
      deleteSection(id);
      toast.success('Section deleted successfully');
    }
  };

  const resetForm = () => {
    setEditingSection(null);
    setFormData({ name: '', grade: '', yearLevel: 1, studentCount: 25, department: '' });
  };

  const getYearLabel = (year: number) => {
    switch (year) {
      case 1: return '1st Year';
      case 2: return '2nd Year';
      case 3: return '3rd Year';
      case 4: return '4th Year';
      default: return `${year}th Year`;
    }
  };

  const parseCSV = (text: string): CSVPreviewRow[] => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    
    const headers = lines[0].toLowerCase().split(',').map(h => h.trim());
    const nameIndex = headers.findIndex(h => h.includes('name') || h.includes('section'));
    const gradeIndex = headers.findIndex(h => h.includes('grade'));
    const yearIndex = headers.findIndex(h => h.includes('year'));
    const countIndex = headers.findIndex(h => h.includes('student') || h.includes('count'));
    const deptIndex = headers.findIndex(h => h.includes('department') || h.includes('dept'));
    
    const departmentNames = departments.map(d => d.name.toLowerCase());
    
    return lines.slice(1).map(line => {
      const values = line.split(',').map(v => v.trim());
      const name = nameIndex >= 0 ? values[nameIndex] || '' : '';
      const grade = gradeIndex >= 0 ? values[gradeIndex] || '' : '';
      const yearStr = yearIndex >= 0 ? values[yearIndex] || '1' : '1';
      const yearLevel = Math.min(4, Math.max(1, parseInt(yearStr) || 1)) as 1 | 2 | 3 | 4;
      const countStr = countIndex >= 0 ? values[countIndex] || '25' : '25';
      const studentCount = parseInt(countStr) || 25;
      const department = deptIndex >= 0 ? values[deptIndex] || '' : '';
      
      const errors: string[] = [];
      if (!name) errors.push('Name is required');
      if (studentCount < 1 || studentCount > 100) errors.push('Student count must be 1-100');
      if (!department) errors.push('Department is required');
      else if (!departmentNames.includes(department.toLowerCase())) errors.push(`Unknown department: ${department}`);
      if (sections.some(s => s.name.toLowerCase() === name.toLowerCase())) errors.push('Section already exists');
      
      return {
        name,
        grade,
        yearLevel,
        studentCount,
        department: departments.find(d => d.name.toLowerCase() === department.toLowerCase())?.name || department,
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
        setCsvErrors(['No valid data found in CSV. Make sure it has headers: name, grade, yearLevel, studentCount, department']);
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
      const newSection: Section = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: row.name,
        grade: row.grade,
        yearLevel: row.yearLevel,
        studentCount: row.studentCount,
        department: row.department,
      };
      addSection(newSection);
    });
    
    toast.success(`Successfully imported ${validRows.length} sections`);
    setIsCSVDialogOpen(false);
    setCsvPreview([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const downloadTemplate = () => {
    const template = 'name,grade,yearLevel,studentCount,department\nBSCS-1A,Freshman,1,40,Science\nBSCS-2A,Sophomore,2,35,Science\nBSED-3A,Junior,3,30,Arts';
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sections_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-['Space_Grotesk']">Sections</h1>
          <p className="text-muted-foreground mt-1">Manage student sections and classes</p>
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
                <DialogTitle>Import Sections from CSV</DialogTitle>
                <DialogDescription>
                  Upload a CSV file with columns: name, grade, yearLevel (1-4), studentCount, department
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
                            <TableHead>Year</TableHead>
                            <TableHead>Students</TableHead>
                            <TableHead>Dept</TableHead>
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
                              <TableCell>{getYearLabel(row.yearLevel)}</TableCell>
                              <TableCell>{row.studentCount}</TableCell>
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
                  Import {csvPreview.filter(r => r.valid).length} Sections
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" />
                Add Section
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingSection ? 'Edit Section' : 'Add New Section'}</DialogTitle>
                <DialogDescription>Enter section details below</DialogDescription>
              </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Section Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Section A"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="yearLevel">Year Level</Label>
                  <Select
                    value={formData.yearLevel.toString()}
                    onValueChange={(value) => setFormData({ ...formData, yearLevel: parseInt(value) as 1 | 2 | 3 | 4 })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select year" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1st Year</SelectItem>
                      <SelectItem value="2">2nd Year</SelectItem>
                      <SelectItem value="3">3rd Year</SelectItem>
                      <SelectItem value="4">4th Year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="grade">Section/Block</Label>
                  <Input
                    id="grade"
                    value={formData.grade}
                    onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                    placeholder="e.g., Block A"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="studentCount">Student Count</Label>
                <Input
                  id="studentCount"
                  type="number"
                  min="1"
                  value={formData.studentCount}
                  onChange={(e) => setFormData({ ...formData, studentCount: parseInt(e.target.value) })}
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
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  {editingSection ? 'Update' : 'Add'} Section
                </Button>
              </div>
            </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="bg-card rounded-lg border-2 shadow-sm">
        {sections.length === 0 ? (
          <div className="text-center py-16">
            <h3 className="text-lg font-semibold mb-2">No sections added yet</h3>
            <p className="text-muted-foreground mb-6">Start by adding your first section</p>
            <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Add Your First Section
            </Button>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-semibold">Section Name</TableHead>
                <TableHead className="font-semibold">Year Level</TableHead>
                <TableHead className="font-semibold">Block</TableHead>
                <TableHead className="font-semibold">Students</TableHead>
                <TableHead className="font-semibold">Department</TableHead>
                <TableHead className="text-right font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sections.map((section) => (
                <TableRow key={section.id}>
                  <TableCell className="font-medium">{section.name}</TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      section.yearLevel === 1 ? 'bg-blue-500/10 text-blue-600' :
                      section.yearLevel === 2 ? 'bg-green-500/10 text-green-600' :
                      section.yearLevel === 3 ? 'bg-orange-500/10 text-orange-600' :
                      'bg-purple-500/10 text-purple-600'
                    }`}>
                      {getYearLabel(section.yearLevel || 1)}
                    </span>
                  </TableCell>
                  <TableCell>{section.grade}</TableCell>
                  <TableCell>{section.studentCount}</TableCell>
                  <TableCell>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent/10 text-accent">
                      {section.department}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleEdit(section)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(section.id)}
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
