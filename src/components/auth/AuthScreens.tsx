import React, { useState } from 'react';
import { 
  Briefcase, 
  ShieldCheck, 
  User, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  KeyRound, 
  CheckCircle2, 
  AlertTriangle,
  HelpCircle,
  Database
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { UserRole } from '../../types';
import { normalizePhone } from '../../lib/formatters';

interface AuthScreenProps {
  onOpenHelp: () => void;
  onOpenSupabaseConfig: () => void;
}

export const LandingRoleSelector: React.FC<AuthScreenProps> = ({
  onOpenHelp,
  onOpenSupabaseConfig,
}) => {
  const { login, signUp, bootstrapFirstAdmin, isDemoMode, teams } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);
  const [isSignUp, setIsSignUp] = useState(false);
  const [showFirstAdminSetup, setShowFirstAdminSetup] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [teamId, setTeamId] = useState(teams[0]?.id || '');
  const [setupCode, setSetupCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Status/Alerts
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotPasswordSubmitted, setForgotPasswordSubmitted] = useState(false);

  const resetForm = () => {
    setEmail('');
    setPassword('');
    setFullName('');
    setPhone('');
    setErrorMessage(null);
    setInfoMessage(null);
    setForgotPasswordSubmitted(false);
  };

  const handleOpenRole = (role: UserRole) => {
    setSelectedRole(role);
    setIsSignUp(false);
    setShowFirstAdminSetup(false);
    resetForm();

    // Default quick demo credentials
    if (role === 'salesman') {
      setEmail('usman.sales@ptcl.com.pk');
      setPassword('Salesman@2026');
    } else if (role === 'manager') {
      setEmail('farhan.manager@ptcl.com.pk');
      setPassword('Manager@2026');
    } else {
      setEmail('admin@ptcl.com.pk');
      setPassword('Admin@2026');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRole) return;

    setErrorMessage(null);
    setInfoMessage(null);
    setIsSubmitting(true);

    try {
      if (showFirstAdminSetup) {
        const res = await bootstrapFirstAdmin({
          full_name: fullName,
          phone,
          email,
          setupCode,
        });
        if (!res.success) {
          setErrorMessage(res.error || 'Failed to initialize master admin.');
        } else {
          // Success, logged in automatically
        }
        return;
      }

      if (isSignUp) {
        const res = await signUp({
          full_name: fullName,
          phone,
          email,
          role: selectedRole,
          team_id: teamId,
        });

        if (!res.success) {
          setErrorMessage(res.error || 'Sign-up failed.');
        } else {
          setInfoMessage(
            selectedRole === 'salesman'
              ? 'Registration submitted! Your account is in "Pending" status and will become active once an Area Manager or Admin approves you.'
              : 'Registration submitted! Manager/Admin accounts stay "Pending" until an existing Admin approves your credentials.'
          );
          setIsSignUp(false);
        }
      } else {
        const res = await login(email, selectedRole);
        if (!res.success) {
          setErrorMessage(res.error || 'Invalid credentials.');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] flex flex-col justify-between">
      {/* Top Brand Bar */}
      <div className="bg-white border-b border-slate-200 py-3.5 px-6">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#00843D] text-white flex items-center justify-center font-black text-sm">
              PT
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-[#17211B]">PTCL</span>{' '}
              <span className="font-bold text-base text-[#00843D]">KnockTrace</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenSupabaseConfig}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span>{isDemoMode ? 'Demo Mode' : 'Cloud Connected'}</span>
            </button>
            <button
              onClick={onOpenHelp}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
              title="System limits and specifications"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 max-w-5xl mx-auto w-full px-4 py-8 flex flex-col justify-center">
        {!selectedRole ? (
          <div className="space-y-8 animate-in fade-in duration-300">
            {/* Header copy */}
            <div className="text-center max-w-2xl mx-auto space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#00843D]">
                Field Operations Verification Suite
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Door-to-Door Sales Tracking & Verification
              </h1>
              <p className="text-sm text-slate-600">
                Tamper-resistant visit validation with camera-only dHash photo fingerprinting, live GPS breadcrumbs, and digital customer diaries.
              </p>
            </div>

            {/* Three Separate Login Role Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
              {/* Role 1: Salesman */}
              <div
                onClick={() => handleOpenRole('salesman')}
                className="bg-white rounded-2xl p-6 border-2 border-transparent hover:border-[#00843D] shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-emerald-50 text-[#00843D] flex items-center justify-center group-hover:scale-105 transition-transform">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Salesman Portal</h2>
                    <p className="text-xs text-slate-500 mt-1">Field Sales Executives & Representatives</p>
                  </div>
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                    <li className="flex items-center justify-between gap-2 p-1.5 -mx-1 bg-emerald-50/90 rounded-lg border border-emerald-200 text-emerald-950 font-medium">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-[#00843D] animate-pulse shrink-0" />
                        <span>Auto clock in/out (9:00 AM – 10:00 PM shift)</span>
                      </div>
                      <span className="px-1.5 py-0.5 text-[10px] uppercase font-bold bg-[#00843D] text-white rounded tracking-wide shrink-0">
                        9am-10pm
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00843D]" />
                      Customer search (New vs. Repeater)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00843D]" />
                      Camera-only verification & dHash
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00843D]" />
                      Digital customer diary & Excel export
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00843D]" />
                      Multi-step verification form (offline)
                    </li>
                  </ul>
                </div>
                <div className="pt-6">
                  <button className="w-full py-2.5 px-4 bg-[#00843D] text-white rounded-xl text-xs font-bold group-hover:bg-[#006B32] transition-colors flex items-center justify-center gap-2">
                    Enter Salesman Portal
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Role 2: Manager */}
              <div
                onClick={() => handleOpenRole('manager')}
                className="bg-white rounded-2xl p-6 border-2 border-transparent hover:border-[#00843D] shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Briefcase className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Area Manager Portal</h2>
                    <p className="text-xs text-slate-500 mt-1">Territory Supervisors & Team Leads</p>
                  </div>
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                      Live team Leaflet map (Active / Silent / Offline)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                      Breadcrumb route replay & gap alerts
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                      Fraud Review Queue (photo dHash & trail)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                      Approve/reject & request explanations
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                      Approve new salesmen accounts
                    </li>
                  </ul>
                </div>
                <div className="pt-6">
                  <button className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-xl text-xs font-bold group-hover:bg-slate-800 transition-colors flex items-center justify-center gap-2">
                    Enter Manager Portal
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Role 3: Admin */}
              <div
                onClick={() => handleOpenRole('admin')}
                className="bg-white rounded-2xl p-6 border-2 border-transparent hover:border-[#00843D] shadow-sm hover:shadow-xl transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-900 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Executive Admin Portal</h2>
                    <p className="text-xs text-slate-500 mt-1">HQ Operations & Enterprise Control</p>
                  </div>
                  <ul className="text-xs text-slate-600 space-y-1.5 pt-2 border-t border-slate-100">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      Enterprise dashboard & team comparison
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      User approvals, roles & team assignments
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      Geofence Zones (center + radius)
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      Fraud rule weights & Green/Amber/Red thresholds
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                      Read-only immutable audit trail
                    </li>
                  </ul>
                </div>
                <div className="pt-6">
                  <button className="w-full py-2.5 px-4 bg-slate-800 text-white rounded-xl text-xs font-bold group-hover:bg-slate-700 transition-colors flex items-center justify-center gap-2">
                    Enter Admin Portal
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Role-Specific Login & Signup Form */
          <div className="max-w-md mx-auto w-full bg-white rounded-2xl p-6 sm:p-8 shadow-xl border border-slate-200 animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-5">
              <button
                type="button"
                onClick={() => {
                  setSelectedRole(null);
                  resetForm();
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
              >
                ← Back to Roles
              </button>
              <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-[#006B32] border border-emerald-200">
                {selectedRole.toUpperCase()} PORTAL
              </span>
            </div>

            <div className="mb-5">
              <h2 className="text-xl font-bold text-slate-900">
                {showFirstAdminSetup
                  ? 'Bootstrap First Admin Account'
                  : isSignUp
                  ? `Create ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} Account`
                  : `${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} Sign In`}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {showFirstAdminSetup
                  ? 'Use the master setup code from deployment documentation to activate root admin.'
                  : isSignUp
                  ? 'Sign-up accounts require manager/admin verification prior to activation.'
                  : 'Enter your verified PTCL email and password to proceed.'}
              </p>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {infoMessage && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-[#006B32] flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{infoMessage}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {showFirstAdminSetup ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Bilal Tariq"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Phone Number (Pakistan format)
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="0300-1234567"
                      value={phone}
                      onChange={(e) => setPhone(normalizePhone(e.target.value))}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      PTCL Admin Email
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="admin@ptcl.com.pk"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Master One-Time Setup Code
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="PTCL-ADMIN-FIRST-SETUP-2026"
                      value={setupCode}
                      onChange={(e) => setSetupCode(e.target.value)}
                      className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Available in README.md: <code className="bg-slate-100 px-1 py-0.5 rounded">PTCL-ADMIN-FIRST-SETUP-2026</code>
                    </p>
                  </div>
                </>
              ) : isSignUp ? (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Usman Ali"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Mobile Number
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="03xx-xxxxxxx"
                      value={phone}
                      onChange={(e) => setPhone(normalizePhone(e.target.value))}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Assigned Field Team
                    </label>
                    <select
                      value={teamId}
                      onChange={(e) => setTeamId(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    >
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="user@ptcl.com.pk"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 pr-10 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="user@ptcl.com.pk"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-slate-700">
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => setForgotPasswordSubmitted(true)}
                        className="text-[11px] text-[#00843D] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="••••••••"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-3 py-2 pr-10 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </>
              )}

              {forgotPasswordSubmitted && (
                <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-xs text-blue-900">
                  Password reset link dispatched to <span className="font-semibold">{email || 'your email'}</span>. Follow instructions in your PTCL inbox.
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-2.5 px-4 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting
                  ? 'Verifying...'
                  : showFirstAdminSetup
                  ? 'Authorize & Create Root Admin'
                  : isSignUp
                  ? 'Submit Account Registration'
                  : `Sign In as ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}`}
              </button>
            </form>

            {/* Toggle Sign Up vs Sign In */}
            {!showFirstAdminSetup && (
              <div className="mt-4 pt-4 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setErrorMessage(null);
                    setInfoMessage(null);
                  }}
                  className="text-xs text-[#00843D] font-semibold hover:underline cursor-pointer"
                >
                  {isSignUp
                    ? 'Already have an account? Sign In here'
                    : `New to KnockTrace? Create a ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} Account`}
                </button>
              </div>
            )}

            {/* First Admin bootstrap trigger for Admin Portal */}
            {selectedRole === 'admin' && (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={() => {
                    setShowFirstAdminSetup(!showFirstAdminSetup);
                    setErrorMessage(null);
                  }}
                  className="text-[11px] text-slate-500 hover:text-slate-800 underline flex items-center justify-center gap-1 mx-auto"
                >
                  <KeyRound className="w-3 h-3" />
                  {showFirstAdminSetup ? 'Return to regular Admin login' : 'First-time setup? Use One-Time Setup Code'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-slate-200 bg-white py-4 px-6 text-center text-xs text-slate-500">
        <p>© 2026 Pakistan Telecommunication Company Limited (PTCL). All Rights Reserved.</p>
        <p className="text-[11px] text-slate-400 mt-0.5">
          Doorstep Verification · dHash Gradient Fingerprint · Geofenced Shift Auditing
        </p>
      </div>
    </div>
  );
};
