import { useState } from 'react';
import { useSchedule } from '@/context/ScheduleContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Department } from '@/types';

const departmentColors = [
  'hsl(215, 100%, 50%)',
  'hsl(12, 88%, 65%)',
  'hsl(170, 100%, 42%)',
  'hsl(280, 100%, 60%)',
  'hsl(45, 100%, 50%)',
  'hsl(150, 100%, 40%)',
];

export default function DepartmentsPage() {
  const { departments, addDepartment, updateDepartment, deleteDepartment } = useSchedule();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<Department | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    color: departmentColors[0],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingDepartment) {
      updateDepartment(editingDepartment.id, formData);
      toast.success('Department updated successfully');
    } else {
      const newDepartment: Department = {
        id: Date.now().toString(),
        ...formData,
      };
      addDepartment(newDepartment);
      toast.success('Department added successfully');
    }
    
    setIsDialogOpen(false);
    resetForm();
  };

  const handleEdit = (department: Department) => {
    setEditingDepartment(department);
    setFormData({
      name: department.name,
      code: department.code,
      color: department.color,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this department?')) {
      deleteDepartment(id);
      toast.success('Department deleted successfully');
    }
  };

  const resetForm = () => {
    setEditingDepartment(null);
    setFormData({ name: '', code: '', color: departmentColors[0] });
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-['Space_Grotesk']">Departments</h1>
          <p className="text-muted-foreground mt-1">Manage academic departments</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              Add Department
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingDepartment ? 'Edit Department' : 'Add New Department'}</DialogTitle>
              <DialogDescription>Enter department details below</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Department Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Science"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="code">Department Code</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="e.g., SCI"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Department Color</Label>
                <div className="flex gap-2 flex-wrap">
                  {departmentColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`w-10 h-10 rounded-lg border-2 transition-all ${
                        formData.color === color ? 'border-foreground scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: color }}
                      onClick={() => setFormData({ ...formData, color })}
                    />
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  {editingDepartment ? 'Update' : 'Add'} Department
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {departments.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-lg border-2">
          <h3 className="text-lg font-semibold mb-2">No departments added yet</h3>
          <p className="text-muted-foreground mb-6">Start by adding your first department</p>
          <Button onClick={() => setIsDialogOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" />
            Add Your First Department
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {departments.map((department) => (
            <Card
              key={department.id}
              className="border-2 hover:shadow-lg transition-all"
              style={{ borderColor: department.color + '40' }}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-white"
                      style={{ backgroundColor: department.color }}
                    >
                      {department.code}
                    </div>
                    <div>
                      <CardTitle className="font-['Space_Grotesk']">{department.name}</CardTitle>
                      <p className="text-sm text-muted-foreground font-mono">{department.code}</p>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(department)} className="flex-1">
                    <Pencil className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(department.id)}
                    className="text-destructive hover:text-destructive"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
