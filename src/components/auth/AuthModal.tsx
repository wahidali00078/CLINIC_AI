import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useClinic } from '../../context/ClinicContext';
import { UserRole } from '../../types';
import { X, Stethoscope, ShieldCheck, Mail, Lock, User, Briefcase } from 'lucide-react';
import { CLINIC_TYPES } from '../../utils/clinicDefaults';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register' | 'forgot';
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, initialMode = 'login' }) => {
  const { login, register, loginAsDemoDoctor, loginAsDemoConsultant, loginAsDemoAdmin, loginWithGoogle, isLoading } = useAuth();
  const { addToast, setActiveView } = useClinic();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [error, setError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('doctor');
  const [city, setCity] = useState('Jaipur');
  const [clinicType, setClinicType] = useState('General Clinic');

  if (!isOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = await login(email, password);
    if (result.success) {
      addToast('Welcome back! Logged in successfully.', 'success');
      onClose();
      setActiveView('dashboard');
    } else {
      setError(result.error || 'Invalid credentials. Try the 1-click Demo buttons below.');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const result = await register({
      fullName,
      email,
      password,
      phone,
      profession: role === 'consultant' ? 'Healthcare Consultant' : role === 'student' ? 'Medical Student / Resident' : 'Physician / Doctor',
      role,
      city,
      clinicType,
    });
    if (result.success) {
      addToast('Account created! Launching your clinic setup workspace.', 'success');
      onClose();
      setActiveView('onboarding');
    } else {
      setError(result.error || 'Failed to register.');
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
    } catch {}
    addToast(`If an account exists for ${email}, a reset link has been sent.`, 'info');
    setMode('login');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col">
        <div className="p-5 bg-gradient-to-r from-slate-900 to-teal-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-700 flex items-center justify-center text-white">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">ClinicAI Platform</h3>
              <p className="text-xs text-teal-200">Doctor, Consultant & Student Workspaces</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex border-b border-slate-200 bg-slate-50 px-5 pt-3">
          <button
            onClick={() => { setMode('login'); setError(null); }}
            className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 ${
              mode === 'login' ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setMode('register'); setError(null); }}
            className={`pb-3 px-4 text-xs font-bold uppercase tracking-wider border-b-2 ${
              mode === 'register' ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500'
            }`}
          >
            Create Account
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">{error}</div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="doctor@example.com" className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600" />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">Password</label>
                  <button type="button" onClick={() => setMode('forgot')} className="text-xs text-teal-700 hover:underline font-medium">Forgot Password?</button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input type="password" required value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="w-full pl-9 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600" />
                </div>
              </div>
              <button type="submit" disabled={isLoading} className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl text-sm disabled:opacity-50">
                {isLoading ? 'Signing in...' : 'Sign In to ClinicAI'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input type="text" required value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Dr. S. K. Verma, MD" className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="name@clinic.com" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Account Role</label>
                  <select value={role} onChange={e => setRole(e.target.value as UserRole)} className="w-full px-2.5 py-2 text-xs font-bold border border-slate-300 rounded-xl bg-white">
                    <option value="doctor">Doctor (Clinic Owner)</option>
                    <option value="consultant">Consultant (Multi-Client)</option>
                    <option value="student">Medical Student / Resident</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                  <input type="password" required minLength={6} value={password} onChange={e => setPassword(e.target.value)} placeholder="Min 6 chars" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input type="text" value={city} onChange={e => setCity(e.target.value)} placeholder="Jaipur" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Default Speciality Template</label>
                <select value={clinicType} onChange={e => setClinicType(e.target.value)} className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white">
                  {CLINIC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <button type="submit" disabled={isLoading} className="w-full py-2.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-xl text-sm disabled:opacity-50">
                {isLoading ? 'Creating Account...' : 'Create Account'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleForgot} className="space-y-4">
              <p className="text-xs text-slate-600">Enter your email address to receive password reset instructions.</p>
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="doctor@example.com" className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl" />
              <div className="flex gap-2">
                <button type="button" onClick={() => setMode('login')} className="flex-1 py-2 text-xs text-slate-600 border border-slate-300 rounded-xl">Back</button>
                <button type="submit" className="flex-1 py-2 text-xs font-semibold bg-teal-700 text-white rounded-xl">Send Reset Link</button>
              </div>
            </form>
          )}

          {/* 1-Click Role Demos + Google */}
          <div className="pt-3 border-t border-slate-200">
            <div className="text-[10px] font-bold text-center text-slate-400 uppercase tracking-wider mb-2">
              1-Click Role Demo Access
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => { loginAsDemoDoctor(); addToast('Logged in as Demo Doctor', 'success'); onClose(); setActiveView('dashboard'); }}
                className="p-2 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-teal-50 rounded-xl flex items-center justify-center gap-1 border border-slate-200"
              >
                <Stethoscope className="w-3.5 h-3.5 text-teal-700" />
                <span>Doctor</span>
              </button>
              <button
                type="button"
                onClick={() => { loginAsDemoConsultant(); addToast('Logged in as Healthcare Consultant (Multi-Client)', 'success'); onClose(); setActiveView('dashboard'); }}
                className="p-2 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-teal-50 rounded-xl flex items-center justify-center gap-1 border border-slate-200"
              >
                <Briefcase className="w-3.5 h-3.5 text-teal-700" />
                <span>Consultant</span>
              </button>
              <button
                type="button"
                onClick={() => { loginAsDemoAdmin(); addToast('Logged in as Platform Admin', 'info'); onClose(); setActiveView('admin'); }}
                className="p-2 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-teal-50 rounded-xl flex items-center justify-center gap-1 border border-slate-200"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                <span>Admin</span>
              </button>
            </div>

            <button
              type="button"
              onClick={async () => {
                await loginWithGoogle();
                addToast('Signed in with Google', 'success');
                onClose();
                setActiveView('dashboard');
              }}
              className="w-full mt-2 py-2 text-xs font-semibold text-slate-700 hover:text-slate-900 border border-slate-200 rounded-xl flex items-center justify-center gap-2 hover:bg-slate-50"
            >
              <span>Continue with Google</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
