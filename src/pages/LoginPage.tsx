import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, MOCK_ACCOUNTS } from '@/context/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { User, Shield, Eye, Calendar, GraduationCap } from 'lucide-react';

const ROLE_ICONS = {
  admin: Shield,
  scheduler: Calendar,
  teacher: GraduationCap,
  viewer: Eye,
};

const ROLE_COLORS = {
  admin: 'bg-red-500/10 text-red-600 border-red-200',
  scheduler: 'bg-blue-500/10 text-blue-600 border-blue-200',
  teacher: 'bg-green-500/10 text-green-600 border-green-200',
  viewer: 'bg-gray-500/10 text-gray-600 border-gray-200',
};

const ROLE_DESCRIPTIONS = {
  admin: 'Full system access',
  scheduler: 'Can generate & manage schedules',
  teacher: 'Can view own schedule',
  viewer: 'Read-only access',
};

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const success = await login(email, password);
      if (success) {
        toast.success('Login successful');
        navigate('/dashboard');
      } else {
        toast.error('Invalid credentials. Please check email and password.');
      }
    } catch (error) {
      toast.error('An error occurred during login');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (account: typeof MOCK_ACCOUNTS[0]) => {
    setEmail(account.email);
    setPassword(account.password);
    setIsLoading(true);

    try {
      const success = await login(account.email, account.password);
      if (success) {
        toast.success(`Welcome back, ${account.user.name}!`);
        navigate('/dashboard');
      }
    } catch (error) {
      toast.error('An error occurred during login');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background dot-pattern p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-6">
        {/* Login Form */}
        <Card className="shadow-2xl border-2">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto w-16 h-16 bg-accent rounded-2xl flex items-center justify-center mb-2">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <CardTitle className="text-3xl font-bold">Fullbright College</CardTitle>
            <CardDescription className="text-base">Academic Scheduling System</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@fullbright.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-11"
                />
              </div>
              <Button type="submit" className="w-full h-11 text-base font-medium" disabled={isLoading}>
                {isLoading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Demo Accounts */}
        <Card className="shadow-2xl border-2">
          <CardHeader>
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <User className="w-5 h-5" />
              Demo Accounts
            </CardTitle>
            <CardDescription>Click any account for quick login</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {MOCK_ACCOUNTS.map((account) => {
              const RoleIcon = ROLE_ICONS[account.user.role];
              return (
                <button
                  key={account.email}
                  onClick={() => handleQuickLogin(account)}
                  disabled={isLoading}
                  className="w-full p-4 rounded-lg border-2 hover:border-accent/50 hover:bg-accent/5 transition-all text-left group disabled:opacity-50"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative">
                      <img
                        src={account.user.avatar}
                        alt={account.user.name}
                        className="w-12 h-12 rounded-full object-cover border-2 border-muted"
                      />
                      <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-background border-2 flex items-center justify-center">
                        <RoleIcon className="w-3 h-3 text-muted-foreground" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-sm truncate">{account.user.name}</span>
                        <Badge variant="outline" className={`text-xs ${ROLE_COLORS[account.user.role]}`}>
                          {account.user.role}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{account.email}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {ROLE_DESCRIPTIONS[account.user.role]}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
            
            <Separator className="my-4" />
            
            <div className="text-xs text-muted-foreground space-y-1">
              <p className="font-medium">Role Permissions:</p>
              <ul className="space-y-1 ml-2">
                <li>• <strong>Admin:</strong> Full access to all features</li>
                <li>• <strong>Scheduler:</strong> Generate & manage schedules</li>
                <li>• <strong>Teacher:</strong> View assigned schedules</li>
                <li>• <strong>Viewer:</strong> Read-only access</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
