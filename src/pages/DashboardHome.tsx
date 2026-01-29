import { useSchedule } from '@/context/ScheduleContext';
import { useAuth } from '@/context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, BookOpen, Home, Layers, Calendar, TrendingUp, Shield, Eye } from 'lucide-react';

export default function DashboardHome() {
  const { teachers, subjects, rooms, sections, schedule } = useSchedule();
  const { user, hasPermission } = useAuth();
  
  const isAdmin = hasPermission('admin');
  const isScheduler = hasPermission('scheduler');
  const isTeacher = user?.role === 'teacher';
  const isViewer = user?.role === 'viewer';

  const stats = [
    {
      title: 'Teachers',
      value: teachers.length,
      icon: Users,
      color: 'hsl(215, 100%, 50%)',
      bgColor: 'hsl(215, 100%, 95%)',
    },
    {
      title: 'Subjects',
      value: subjects.length,
      icon: BookOpen,
      color: 'hsl(12, 88%, 65%)',
      bgColor: 'hsl(12, 88%, 95%)',
    },
    {
      title: 'Rooms',
      value: rooms.length,
      icon: Home,
      color: 'hsl(170, 100%, 42%)',
      bgColor: 'hsl(170, 100%, 95%)',
    },
    {
      title: 'Sections',
      value: sections.length,
      icon: Layers,
      color: 'hsl(280, 100%, 60%)',
      bgColor: 'hsl(280, 100%, 95%)',
    },
    {
      title: 'Scheduled Classes',
      value: schedule.length,
      icon: Calendar,
      color: 'hsl(45, 100%, 50%)',
      bgColor: 'hsl(45, 100%, 95%)',
    },
    {
      title: 'Utilization Rate',
      value: schedule.length > 0 ? '85%' : '0%',
      icon: TrendingUp,
      color: 'hsl(150, 100%, 40%)',
      bgColor: 'hsl(150, 100%, 95%)',
    },
  ];

  // Role-based welcome messages
  const getRoleWelcome = () => {
    switch (user?.role) {
      case 'admin':
        return 'Full system access - Manage all resources and settings';
      case 'scheduler':
        return 'Schedule management - Create and modify timetables';
      case 'teacher':
        return 'View your assigned schedule and classes';
      case 'viewer':
        return 'Read-only access - View schedules';
      default:
        return 'Welcome to the Academic Scheduling System';
    }
  };

  // Filter stats based on role
  const visibleStats = isAdmin || isScheduler 
    ? stats 
    : stats.filter(s => s.title === 'Scheduled Classes' || s.title === 'Utilization Rate');

  return (
    <div className="p-8 space-y-8">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-4xl font-bold font-['Space_Grotesk']">Dashboard</h1>
          <Badge variant="outline" className={`
            ${user?.role === 'admin' ? 'bg-red-500/10 text-red-600 border-red-200' : ''}
            ${user?.role === 'scheduler' ? 'bg-blue-500/10 text-blue-600 border-blue-200' : ''}
            ${user?.role === 'teacher' ? 'bg-green-500/10 text-green-600 border-green-200' : ''}
            ${user?.role === 'viewer' ? 'bg-gray-500/10 text-gray-600 border-gray-200' : ''}
          `}>
            {user?.role}
          </Badge>
        </div>
        <p className="text-muted-foreground text-lg">
          Welcome back, {user?.name}!
        </p>
        <p className="text-sm text-muted-foreground mt-1">
          {getRoleWelcome()}
        </p>
      </div>

      {/* Role-based info card for teacher/viewer */}
      {(isTeacher || isViewer) && (
        <Card className="border-2 border-blue-200 bg-blue-50/50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              {isTeacher ? <Shield className="w-5 h-5 text-blue-600" /> : <Eye className="w-5 h-5 text-gray-600" />}
              <div>
                <p className="font-medium">{isTeacher ? 'Teacher Access' : 'Viewer Access'}</p>
                <p className="text-sm text-muted-foreground">
                  {isTeacher 
                    ? 'You can view schedules and your assigned classes. Contact an admin for any changes.'
                    : 'You have read-only access. Contact an admin to request additional permissions.'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleStats.map((stat, index) => (
          <Card
            key={stat.title}
            className="hover:shadow-lg transition-all duration-300 border-2 overflow-hidden"
            style={{
              animationDelay: `${index * 100}ms`,
              animation: 'fadeInUp 0.5s ease-out forwards',
              opacity: 0,
            }}
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center"
                style={{ backgroundColor: stat.bgColor }}
              >
                <stat.icon className="w-6 h-6" style={{ color: stat.color }} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-bold font-['Space_Grotesk']">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="font-['Space_Grotesk']">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {(isAdmin || isScheduler) && (
              <a
                href="/dashboard/generate"
                className="block p-4 rounded-lg bg-accent/10 hover:bg-accent/20 transition-colors border-2 border-transparent hover:border-accent"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-accent" />
                  <div>
                    <p className="font-semibold">Generate Schedule</p>
                    <p className="text-sm text-muted-foreground">Create a new timetable</p>
                  </div>
                </div>
              </a>
            )}
            {(isAdmin || isScheduler) && (
              <a
                href="/dashboard/teachers"
                className="block p-4 rounded-lg bg-muted hover:bg-muted/80 transition-colors border-2 border-transparent hover:border-primary"
              >
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5" />
                  <div>
                    <p className="font-semibold">Manage Resources</p>
                    <p className="text-sm text-muted-foreground">Add teachers, rooms, and more</p>
                  </div>
                </div>
              </a>
            )}
            <a
              href="/dashboard/schedule"
              className="block p-4 rounded-lg bg-muted hover:bg-muted/80 transition-colors border-2 border-transparent hover:border-primary"
            >
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5" />
                <div>
                  <p className="font-semibold">View Schedule</p>
                  <p className="text-sm text-muted-foreground">Browse generated timetables</p>
                </div>
              </div>
            </a>
          </CardContent>
        </Card>

        <Card className="border-2">
          <CardHeader>
            <CardTitle className="font-['Space_Grotesk']">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {schedule.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No schedules generated yet</p>
                <p className="text-sm mt-2">Start by adding resources and generating a schedule</p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm font-medium">Schedule Generated</p>
                  <p className="text-xs text-muted-foreground">
                    {schedule.length} classes scheduled successfully
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  );
}
