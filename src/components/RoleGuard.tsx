import { useAuth, UserRole } from '@/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { toast } from 'sonner';

interface RoleGuardProps {
  children: React.ReactNode;
  allowedRoles: UserRole[];
  redirectTo?: string;
}

export default function RoleGuard({ children, allowedRoles, redirectTo = '/dashboard' }: RoleGuardProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const hasAccess = user && allowedRoles.includes(user.role);

  useEffect(() => {
    if (user && !hasAccess) {
      toast.error(`Access denied. This page requires: ${allowedRoles.join(' or ')} role.`);
      navigate(redirectTo, { replace: true });
    }
  }, [user, hasAccess, navigate, redirectTo, allowedRoles]);

  if (!hasAccess) {
    return null;
  }

  return <>{children}</>;
}
