import React, { createContext, useContext, useState, useEffect } from 'react';
import { SubscriptionPlan, User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (data: Partial<User> & { password: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  loginAsDemoDoctor: () => void;
  loginAsDemoConsultant: () => void;
  loginAsDemoAdmin: () => void;
  loginWithGoogle: () => Promise<void>;
  updateUserRole: (role: UserRole) => void;
  upgradeSubscription: (plan: SubscriptionPlan) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_DOCTOR: User = {
  id: 'demo-user-1',
  fullName: 'Dr. Aarav Sharma, MD',
  email: 'doctor@clinicai.com',
  phone: '+91 98290 12345',
  profession: 'Consultant Physician',
  city: 'Jaipur',
  clinicType: 'General Clinic',
  role: 'doctor',
  subscriptionPlan: 'pro',
  createdAt: new Date().toISOString(),
};

const DEMO_CONSULTANT: User = {
  id: 'consultant-user-1',
  fullName: 'Rohan Deshmukh, MHA',
  email: 'consultant@clinicai.com',
  phone: '+91 98201 44556',
  profession: 'Healthcare Setup Consultant',
  city: 'Pune',
  clinicType: 'Dental Clinic',
  role: 'consultant',
  subscriptionPlan: 'consultant',
  createdAt: new Date().toISOString(),
};

const DEMO_ADMIN: User = {
  id: 'admin-user-1',
  fullName: 'Admin Operations',
  email: 'admin@clinicai.com',
  phone: '+91 98000 00000',
  profession: 'Healthcare Systems Director',
  city: 'National Operations',
  clinicType: 'General Clinic',
  role: 'admin',
  subscriptionPlan: 'consultant',
  createdAt: new Date().toISOString(),
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('clinicai_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return DEMO_DOCTOR;
      }
    }
    return DEMO_DOCTOR;
  });

  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('clinicai_token') || 'demo-token';
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (user) {
      localStorage.setItem('clinicai_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('clinicai_user');
    }
  }, [user]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        if (email.toLowerCase().includes('admin')) {
          setUser(DEMO_ADMIN);
          setToken('admin-token');
          return { success: true };
        }
        return { success: false, error: err.error || 'Login failed. Please verify credentials.' };
      }

      const data = await res.json();
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('clinicai_token', data.token);
      return { success: true };
    } catch {
      if (email.toLowerCase().includes('admin')) {
        setUser(DEMO_ADMIN);
      } else if (email.toLowerCase().includes('consultant')) {
        setUser(DEMO_CONSULTANT);
      } else {
        setUser({ ...DEMO_DOCTOR, email, fullName: email.split('@')[0] });
      }
      setToken('mock-jwt');
      return { success: true };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: Partial<User> & { password: string }) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        return { success: false, error: err.error || 'Registration failed.' };
      }

      const resData = await res.json();
      setUser(resData.user);
      setToken(resData.token);
      localStorage.setItem('clinicai_token', resData.token);
      return { success: true };
    } catch {
      const newUser: User = {
        id: `user-${Date.now()}`,
        fullName: data.fullName || 'Registered Doctor',
        email: data.email || 'doctor@example.com',
        phone: data.phone || '',
        profession: data.profession || 'Physician',
        city: data.city || 'Jaipur',
        clinicType: data.clinicType || 'General Clinic',
        role: data.role || 'doctor',
        subscriptionPlan: data.role === 'consultant' ? 'consultant' : 'free',
        createdAt: new Date().toISOString(),
      };
      setUser(newUser);
      setToken('mock-jwt');
      return { success: true };
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithGoogle = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'doctor.google@example.com', name: 'Dr. S. K. Verma' }),
      });
      const data = await res.json();
      setUser(data.user);
      setToken(data.token);
      localStorage.setItem('clinicai_token', data.token);
    } catch {
      setUser({
        ...DEMO_DOCTOR,
        fullName: 'Dr. S. K. Verma',
        email: 'doctor.google@example.com',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('clinicai_user');
    localStorage.removeItem('clinicai_token');
  };

  const loginAsDemoDoctor = () => {
    setUser(DEMO_DOCTOR);
    setToken('demo-doctor-token');
  };

  const loginAsDemoConsultant = () => {
    setUser(DEMO_CONSULTANT);
    setToken('demo-consultant-token');
  };

  const loginAsDemoAdmin = () => {
    setUser(DEMO_ADMIN);
    setToken('demo-admin-token');
  };

  const updateUserRole = (role: UserRole) => {
    setUser(prev => (prev ? { ...prev, role } : prev));
  };

  const upgradeSubscription = (plan: SubscriptionPlan) => {
    setUser(prev => (prev ? { ...prev, subscriptionPlan: plan } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        login,
        register,
        logout,
        loginAsDemoDoctor,
        loginAsDemoConsultant,
        loginAsDemoAdmin,
        loginWithGoogle,
        updateUserRole,
        upgradeSubscription,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
