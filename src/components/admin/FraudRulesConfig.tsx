import React, { useState } from 'react';
import { Sliders, ShieldAlert, Check, Save } from 'lucide-react';
import { useData } from '../../context/DataContext';

export const FraudRulesConfig: React.FC = () => {
  const { fraudRules, systemSettings, updateFraudRule, updateSystemSettings } = useData();

  const [amberThreshold, setAmberThreshold] = useState(systemSettings.amber_threshold_score.toString());
  const [redThreshold, setRedThreshold] = useState(systemSettings.red_threshold_score.toString());
  const [trackingInterval, setTrackingInterval] = useState(systemSettings.tracking_interval_seconds.toString());
  const [silentWorkerMinutes, setSilentWorkerMinutes] = useState(systemSettings.silent_worker_threshold_minutes.toString());
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSystemSettings({
      amber_threshold_score: parseInt(amberThreshold, 10) || 30,
      red_threshold_score: parseInt(redThreshold, 10) || 60,
      tracking_interval_seconds: parseInt(trackingInterval, 10) || 45,
      silent_worker_threshold_minutes: parseInt(silentWorkerMinutes, 10) || 5,
    });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200">
        <h2 className="text-base font-bold text-slate-900">Fraud Engine Rules & Risk Scoring Thresholds</h2>
        <p className="text-xs text-slate-500">
          Configure rule weights (capped at 100), automated triggers, and Green / Amber / Red thresholds
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Rules Table (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Evaluation Rules ({fraudRules.length})
            </h3>
            <span className="text-xs text-slate-400">Points applied cumulatively</span>
          </div>

          <div className="divide-y divide-slate-100">
            {fraudRules.map((rule) => (
              <div key={rule.id} className="p-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{rule.name}</span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${rule.is_enabled ? 'bg-emerald-100 text-[#006B32]' : 'bg-slate-100 text-slate-400'}`}>
                      {rule.is_enabled ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">{rule.description}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <label className="text-[10px] font-bold text-slate-400 uppercase block">Weight</label>
                    <input
                      type="number"
                      value={rule.weight_points}
                      onChange={(e) =>
                        updateFraudRule(rule.id, { weight_points: parseInt(e.target.value, 10) || 0 })
                      }
                      className="w-16 px-2 py-1 text-xs text-center border border-slate-300 rounded-lg font-bold"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => updateFraudRule(rule.id, { is_enabled: !rule.is_enabled })}
                    className={`text-xs px-2.5 py-1 rounded-lg font-semibold transition-colors ${
                      rule.is_enabled ? 'bg-red-50 text-red-700 hover:bg-red-100' : 'bg-emerald-50 text-[#006B32] hover:bg-emerald-100'
                    }`}
                  >
                    {rule.is_enabled ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Global Thresholds & System Settings (1 Col) */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Thresholds & Intervals
          </h3>

          <form onSubmit={handleSaveSettings} className="space-y-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Amber Threshold Score (Caution Flag)
              </label>
              <input
                type="number"
                value={amberThreshold}
                onChange={(e) => setAmberThreshold(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
              <p className="text-[11px] text-slate-400 mt-1">Default 30. Visits &ge; 30 are flagged Amber.</p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Red Threshold Score (High Risk Fraud)
              </label>
              <input
                type="number"
                value={redThreshold}
                onChange={(e) => setRedThreshold(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
              <p className="text-[11px] text-slate-400 mt-1">Default 60. Visits &ge; 60 are flagged Red.</p>
            </div>

            <div className="pt-2 border-t border-slate-100">
              <label className="block font-bold text-slate-700 mb-1">
                Salesman GPS Ping Interval (Seconds)
              </label>
              <input
                type="number"
                value={trackingInterval}
                onChange={(e) => setTrackingInterval(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
              <p className="text-[11px] text-slate-400 mt-1">Recommended: 30 to 60 seconds.</p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Silent Worker Alert (Minutes)
              </label>
              <input
                type="number"
                value={silentWorkerMinutes}
                onChange={(e) => setSilentWorkerMinutes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
              <p className="text-[11px] text-slate-400 mt-1">Workers with no pings after this are marked Silent.</p>
            </div>

            {savedSuccess && (
              <div className="p-2 bg-emerald-50 border border-emerald-200 text-[#006B32] rounded-lg text-xs font-semibold flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                Settings saved successfully!
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-[#00843D] text-white rounded-xl font-bold hover:bg-[#006B32] transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Save className="w-4 h-4" />
              Save System Thresholds
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
