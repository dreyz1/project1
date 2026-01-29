import { useState, createContext, useContext } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth, UserRole } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Users, 
  BookOpen, 
  Home as HomeIcon, 
  Layers, 
  Calendar, 
  CalendarDays, 
  Settings, 
  LogOut,
  DoorOpen,
  Building2,
  Eye,
  PanelLeftClose,
  PanelLeft,
  History
} from 'lucide-react';
import { cn } from '@/lib/utils';

// Create context for sidebar state
interface SidebarContextType {
  isCollapsed: boolean;
  setIsCollapsed: (value: boolean) => void;
}

const SidebarContext = createContext<SidebarContextType>({
  isCollapsed: false,
  setIsCollapsed: () => {},
});

export const useSidebar = () => useContext(SidebarContext);

interface NavItem {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  path: string;
  allowedRoles: UserRole[];
}

const navItems: NavItem[] = [
  { icon: HomeIcon, label: 'Dashboard', path: '/dashboard', allowedRoles: ['admin', 'scheduler', 'teacher', 'viewer'] },
  { icon: Users, label: 'Teachers', path: '/dashboard/teachers', allowedRoles: ['admin', 'scheduler'] },
  { icon: BookOpen, label: 'Subjects', path: '/dashboard/subjects', allowedRoles: ['admin', 'scheduler'] },
  { icon: DoorOpen, label: 'Rooms', path: '/dashboard/rooms', allowedRoles: ['admin', 'scheduler'] },
  { icon: Layers, label: 'Sections', path: '/dashboard/sections', allowedRoles: ['admin', 'scheduler'] },
  { icon: Building2, label: 'Departments', path: '/dashboard/departments', allowedRoles: ['admin'] },
  { icon: CalendarDays, label: 'Generate Schedule', path: '/dashboard/generate', allowedRoles: ['admin', 'scheduler'] },
  { icon: Eye, label: 'View Schedule', path: '/dashboard/schedule', allowedRoles: ['admin', 'scheduler', 'teacher', 'viewer'] },
  { icon: History, label: 'Schedule History', path: '/dashboard/history', allowedRoles: ['admin', 'scheduler'] },
  { icon: Settings, label: 'Settings', path: '/dashboard/settings', allowedRoles: ['admin'] },
];

const ROLE_BADGE_COLORS: Record<UserRole, string> = {
  admin: 'bg-red-500/10 text-red-600 border-red-200',
  scheduler: 'bg-blue-500/10 text-blue-600 border-blue-200',
  teacher: 'bg-green-500/10 text-green-600 border-green-200',
  viewer: 'bg-gray-500/10 text-gray-600 border-gray-200',
};

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <SidebarContext.Provider value={{ isCollapsed, setIsCollapsed }}>
      <TooltipProvider>
        <div className="flex h-screen bg-background">
          {/* Sidebar */}
          <aside 
            className={cn(
              "bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border transition-all duration-300",
              isCollapsed ? "w-16" : "w-60"
            )}
          >
            <div className={cn("border-b border-sidebar-border", isCollapsed ? "p-3" : "p-6")}>
              <div className="flex items-center gap-3">
                <div className={cn(
                  "bg-sidebar-primary rounded-xl flex items-center justify-center flex-shrink-0",
                  isCollapsed ? "w-10 h-10" : "w-10 h-10"
                )}>
                  <Calendar className="w-6 h-6 text-white" />
                </div>
                {!isCollapsed && (
                  <div>
                    <h1 className="font-bold text-lg font-['Space_Grotesk']">Fullbright</h1>
                    <p className="text-xs text-sidebar-foreground/60">Scheduling</p>
                  </div>
                )}
              </div>
            </div>

            <nav className={cn("flex-1 space-y-1 overflow-y-auto", isCollapsed ? "p-2" : "p-4")}>
              {navItems
                .filter((item) => user && item.allowedRoles.includes(user.role))
                .map((item, index) => (
                  isCollapsed ? (
                    <Tooltip key={item.path} delayDuration={0}>
                      <TooltipTrigger asChild>
                        <NavLink
                          to={item.path}
                          end={item.path === '/dashboard'}
                          className={({ isActive }) =>
                            cn(
                              'flex items-center justify-center p-3 rounded-lg transition-all duration-200',
                              'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                              isActive
                                ? 'bg-sidebar-primary text-white shadow-lg'
                                : 'text-sidebar-foreground'
                            )
                          }
                        >
                          <item.icon className="w-5 h-5" />
                        </NavLink>
                      </TooltipTrigger>
                      <TooltipContent side="right" className="ml-2">
                        {item.label}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/dashboard'}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
                          'hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                          isActive
                            ? 'bg-sidebar-primary text-white shadow-lg'
                            : 'text-sidebar-foreground'
                        )
                      }
                      style={{
                        animationDelay: `${index * 50}ms`,
                        animation: 'slideIn 0.3s ease-out forwards',
                      }}
                    >
                      <item.icon className="w-5 h-5" />
                      <span className="font-medium text-sm">{item.label}</span>
                    </NavLink>
                  )
              ))}
            </nav>

            {/* Collapse Toggle Button */}
            <div className={cn("border-t border-sidebar-border", isCollapsed ? "p-2" : "p-4")}>
              {isCollapsed ? (
                <Tooltip delayDuration={0}>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-center text-sidebar-foreground hover:bg-sidebar-accent p-3"
                      onClick={() => setIsCollapsed(false)}
                    >
                      <PanelLeft className="w-5 h-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent side="right" className="ml-2">
                    Expand sidebar
                  </TooltipContent>
                </Tooltip>
              ) : (
                <>
                  <div className="bg-sidebar-accent rounded-lg p-4 mb-3">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-xs font-medium text-sidebar-foreground">Signed in as</p>
                      {user && (
                        <Badge variant="outline" className={`text-[10px] ${ROLE_BADGE_COLORS[user.role]}`}>
                          {user.role}
                        </Badge>
                      )}
                    </div>
                    <p className="text-sm font-semibold truncate">{user?.name}</p>
                    <p className="text-xs text-sidebar-foreground/60 truncate">{user?.email}</p>
                    {user?.department && (
                      <p className="text-xs text-sidebar-foreground/60 truncate mt-1">{user.department}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      className="flex-1 justify-start text-sidebar-foreground hover:bg-sidebar-accent"
                      onClick={handleLogout}
                    >
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </Button>
                    <Tooltip delayDuration={0}>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-sidebar-foreground hover:bg-sidebar-accent"
                          onClick={() => setIsCollapsed(true)}
                        >
                          <PanelLeftClose className="w-4 h-4" />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent side="right">
                        Collapse sidebar
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </>
              )}
            </div>
          </aside>

          {/* Main Content */}
          <main className="flex-1 overflow-auto">
            <div className="h-full">
              <Outlet />
            </div>
          </main>

          <style>{`
            @keyframes slideIn {
              from {
                opacity: 0;
                transform: translateX(-10px);
              }
              to {
                opacity: 1;
                transform: translateX(0);
              }
            }
          `}</style>
        </div>
      </TooltipProvider>
    </SidebarContext.Provider>
  );
}
