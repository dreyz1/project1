import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

export type UserRole = 'admin' | 'scheduler' | 'teacher' | 'viewer';

export interface User {
  email: string;
  name: string;
  role: UserRole;
  department?: string;
  avatar?: string;
}

export interface MockAccount {
  email: string;
  password: string;
  user: User;
}

// Mock accounts for demonstration
export const MOCK_ACCOUNTS: MockAccount[] = [
  {
    email: 'admin@fullbright.edu',
    password: 'admin123',
    user: {
      email: 'admin@fullbright.edu',
      name: 'Dr. Maria Santos',
      role: 'admin',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80',
    },
  },
  {
    email: 'scheduler@fullbright.edu',
    password: 'schedule123',
    user: {
      email: 'scheduler@fullbright.edu',
      name: 'Prof. James Rodriguez',
      role: 'scheduler',
      department: 'Academic Affairs',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&q=80',
    },
  },
  {
    email: 'teacher@fullbright.edu',
    password: 'teach123',
    user: {
      email: 'teacher@fullbright.edu',
      name: 'Ms. Emily Chen',
      role: 'teacher',
      department: 'Science',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&q=80',
    },
  },
  {
    email: 'viewer@fullbright.edu',
    password: 'view123',
    user: {
      email: 'viewer@fullbright.edu',
      name: 'Mr. David Park',
      role: 'viewer',
      department: 'Mathematics',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
    },
  },
];

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  hasPermission: (requiredRole: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

const ROLE_HIERARCHY: Record<UserRole, number> = {
  admin: 4,
  scheduler: 3,
  teacher: 2,
  viewer: 1,
};

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    // Initialize from localStorage synchronously to avoid flash
    const token = localStorage.getItem('authToken');
    return !!token;
  });
  const [user, setUser] = useState<User | null>(() => {
    // Initialize from localStorage synchronously
    const storedUser = localStorage.getItem('authUser');
    if (storedUser) {
      try {
        return JSON.parse(storedUser);
      } catch {
        return null;
      }
    }
    return null;
  });

  const login = async (email: string, password: string): Promise<boolean> => {
    // Find matching mock account
    const account = MOCK_ACCOUNTS.find(
      (acc) => acc.email.toLowerCase() === email.toLowerCase() && acc.password === password
    );

    if (account) {
      const mockToken = 'mock-jwt-token-' + Date.now();
      
      localStorage.setItem('authToken', mockToken);
      localStorage.setItem('authUser', JSON.stringify(account.user));
      
      setIsAuthenticated(true);
      setUser(account.user);
      return true;
    }
    return false;
  };

  const logout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('authUser');
    setIsAuthenticated(false);
    setUser(null);
  };

  const hasPermission = (requiredRole: UserRole | UserRole[]): boolean => {
    if (!user) return false;
    
    const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
    const userLevel = ROLE_HIERARCHY[user.role];
    
    return roles.some((role) => userLevel >= ROLE_HIERARCHY[role]);
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
};
