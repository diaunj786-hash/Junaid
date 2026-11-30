import React, { useState } from 'react';
import { Database, ShieldAlert, CheckCircle2, HelpCircle, X, ExternalLink, RefreshCw } from 'lucide-react';
import { clearSupabaseCredentials, isSupabaseConfigured, saveSupabaseCredentials, SUPABASE_ANON_KEY, SUPABASE_URL } from '../../lib/supabase';

export const SupabaseConfigModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  const [url, setUrl] = useState(SUPABASE_URL || '');
  const [key, setKey] = useState(SUPABASE_ANON_KEY || '');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url || !key) {
      setStatusMessage('Please enter both Supabase Project URL and Anon Public Key.');
      return;
    }
    saveSupabaseCredentials(url, key);
  };

  const handleReset = () => {
    clearSupabaseCredentials();
    setUrl('');
    setKey('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-[#00843D]">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Supabase Cloud Connection</h3>
              <p className="text-xs text-slate-500">Connect your live PostgreSQL, Auth, and Storage</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 space-y-1">
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            Zero Fake Persistence Notice
          </p>
          <p className="text-slate-700">
            Currently running in <strong className="text-amber-800">Demo Mode</strong> with fictional Islamabad, Rawalpindi, and Lahore PTCL records. Enter your live Supabase credentials to switch to real production storage.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Supabase Project URL (VITE_SUPABASE_URL)
            </label>
            <input
              type="url"
              placeholder="https://xyzcompany.supabase.co"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Supabase Anonymous Public Key (VITE_SUPABASE_ANON_KEY)
            </label>
            <input
              type="password"
              placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6..."
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Never use or expose your service_role key in frontend applications.
            </p>
          </div>

          {statusMessage && (
            <p className="text-xs font-medium text-red-600">{statusMessage}</p>
          )}

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="flex-1 py-2.5 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors cursor-pointer"
            >
              Save Credentials & Connect
            </button>
            {isSupabaseConfigured() && (
              <button
                type="button"
                onClick={handleReset}
                className="py-2.5 px-3 border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                Reset to Demo
              </button>
            )}
          </div>
        </form>

        <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
          <p className="font-semibold text-slate-700 mb-1">Setup Instructions:</p>
          <ol className="list-decimal list-inside space-y-0.5 text-[11px]">
            <li>Open your Supabase SQL editor and execute <code className="bg-slate-100 px-1 rounded">supabase/schema.sql</code>.</li>
            <li>Create private storage buckets: <code className="bg-slate-100 px-1 rounded">visit-photos</code> and <code className="bg-slate-100 px-1 rounded">application-docs</code>.</li>
            <li>Paste your Project URL & Anon Public Key above.</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export const HelpAndLimitsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-[#00843D]">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                PTCL KnockTrace: System Architecture & Honest Limits
              </h3>
              <p className="text-xs text-slate-500">Transparent guide for Field Supervisors and Engineers</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs text-slate-700 leading-relaxed">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2">
            <h4 className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              Web Browser PWA Limitations vs. Native Android App
            </h4>
            <p>
              Under W3C web security standards, a web application running in Chrome or Safari:
            </p>
            <ul className="list-disc list-inside space-y-1 text-slate-800 pl-1">
              <li><strong>Phone Locked / Screen Off:</strong> Modern mobile operating systems (Android/iOS) throttle or suspend JavaScript threads when the phone is locked to conserve battery. Background geolocation points may be delayed until the screen is woken up.</li>
              <li><strong>Browser Closed:</strong> Web apps cannot run 24/7 background worker daemons when the browser is completely closed without native OS services.</li>
              <li><strong>Hardware GPS Toggles:</strong> Browsers cannot force-toggle the device's physical GPS switch on; it requires user operating system consent.</li>
            </ul>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1.5">
            <h4 className="font-bold text-slate-900">How KnockTrace Solves This in Practice:</h4>
            <p>
              1. <strong>Silent Worker Detection:</strong> If a clocked-in salesman’s phone locks or stops transmitting breadcrumbs for more than 5 minutes, their marker on the Manager Live Map changes to <span className="font-semibold text-amber-800 bg-amber-100 px-1 rounded">Silent</span>, alerting the area manager.
            </p>
            <p>
              2. <strong>Photo dHash Fingerprinting:</strong> When capturing a doorstep photo, an offscreen 9x8 canvas computes a 64-bit gradient hash. If the salesman recycles an earlier photo from another customer or gallery, KnockTrace flags the visit with <span className="font-semibold text-red-800 bg-red-100 px-1 rounded">Duplicate Photo (dHash match)</span>.
            </p>
            <p>
              3. <strong>Trail Proximity Check:</strong> Visits submitted farther than 350 meters from the salesman’s recent GPS trail receive trust penalty points.
            </p>
          </div>

          <div className="border-t border-slate-200 pt-3 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-[#00843D] text-white rounded-xl text-xs font-semibold hover:bg-[#006B32] transition-colors cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
