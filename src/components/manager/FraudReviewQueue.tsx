import React, { useState } from 'react';
import { 
  ShieldAlert, 
  Check, 
  X, 
  HelpCircle, 
  AlertTriangle, 
  MessageSquare, 
  MapPin, 
  Clock, 
  Camera, 
  Send,
  Eye,
  Sliders
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useTracking } from '../../context/TrackingContext';
import { formatPKT, formatPKTTimeOnly } from '../../lib/formatters';
import { TrustBadge, VisitStatusBadge } from '../common/StatusBadge';
import { Visit } from '../../types';

export const FraudReviewQueue: React.FC = () => {
  const { currentUser, allProfiles } = useAuth();
  const { visits, reviewVisit } = useData();
  const { breadcrumbs } = useTracking();

  // Manager views visits from own team
  const teamMembers = allProfiles.filter(
    (p) => p.role === 'salesman' && p.team_id === currentUser?.team_id
  );
  const teamMemberIds = new Set(teamMembers.map((m) => m.id));

  const teamVisits = visits.filter((v) => teamMemberIds.has(v.salesman_id));

  // Sort queue with highest risk (trust_score descending) first!
  const sortedQueue = [...teamVisits].sort((a, b) => b.trust_score - a.trust_score);

  // Review Dialog State
  const [activeReviewVisit, setActiveReviewVisit] = useState<Visit | null>(null);
  const [reviewAction, setReviewAction] = useState<
    'approved' | 'rejected' | 'explanation_requested' | 'false_alarm' | 'confirmed_fraud' | null
  >(null);
  const [managerComment, setManagerComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenAction = (
    visit: Visit,
    action: 'approved' | 'rejected' | 'explanation_requested' | 'false_alarm' | 'confirmed_fraud'
  ) => {
    setActiveReviewVisit(visit);
    setReviewAction(action);
    setManagerComment('');
  };

  const handleConfirmReview = async () => {
    if (!activeReviewVisit || !reviewAction) return;
    if (reviewAction === 'rejected' && !managerComment.trim()) {
      alert('A reason is mandatory when rejecting a visit.');
      return;
    }

    setIsSubmitting(true);
    try {
      await reviewVisit(activeReviewVisit.id, reviewAction, managerComment.trim() || undefined);
      setActiveReviewVisit(null);
      setReviewAction(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* Queue Header Card */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Fraud & Anomaly Review Queue</h2>
            <p className="text-xs text-slate-500">
              Sorted by highest risk score first · {sortedQueue.length} team visits analyzed
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-50 text-amber-900 border border-amber-200 self-start sm:self-center">
            {sortedQueue.filter((v) => v.trust_score >= 30 && v.status === 'pending').length} Action Items
          </span>
        </div>

        {/* Mandatory Transparency Note */}
        <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-start gap-2">
          <HelpCircle className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <p>
            <strong>Supervisor Notice:</strong> An automated fraud flag (Amber or Red) is an intelligent prompt for managerial review, not definitive proof of misconduct. Always evaluate the doorstep photo, GPS coordinates, and salesman explanation prior to taking disciplinary action.
          </p>
        </div>
      </div>

      {/* Queue Cards */}
      <div className="space-y-3">
        {sortedQueue.map((visit) => {
          // Find breadcrumbs for this salesman
          const userCrumbs = breadcrumbs.filter((b) => b.user_id === visit.salesman_id);
          const hasFlags = visit.fraud_reasons.length > 0;

          return (
            <div
              key={visit.id}
              className={`bg-white rounded-2xl p-5 border shadow-xs transition-all ${
                visit.trust_label === 'Red'
                  ? 'border-red-300 bg-red-50/10'
                  : visit.trust_label === 'Amber'
                  ? 'border-amber-300 bg-amber-50/10'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-xs text-slate-900">
                    {visit.reference_no}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="font-semibold text-xs text-slate-800">
                    {visit.salesman_name}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-xs text-slate-500">{formatPKT(visit.created_at)}</span>
                </div>

                <div className="flex items-center gap-2">
                  <TrustBadge label={visit.trust_label} score={visit.trust_score} />
                  <VisitStatusBadge status={visit.status} />
                </div>
              </div>

              {/* Main Content Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3">
                {/* Photo & dHash */}
                <div className="space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Premises Photo Verification
                  </span>
                  {visit.photo_url ? (
                    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-black max-h-40 flex items-center justify-center">
                      <img
                        src={visit.photo_url}
                        alt="Doorstep"
                        className="max-h-40 w-full object-contain"
                      />
                      <div className="absolute bottom-1 right-1 bg-black/80 px-1.5 py-0.5 rounded text-[10px] font-mono text-amber-300">
                        {visit.photo_hash.slice(0, 8)}...
                      </div>
                    </div>
                  ) : (
                    <div className="h-28 rounded-xl border-2 border-dashed border-red-300 bg-red-50 flex items-center justify-center text-xs text-red-600 font-semibold">
                      Missing Photo
                    </div>
                  )}
                  <p className="font-mono text-[11px] text-slate-500 truncate">
                    dHash: {visit.photo_hash}
                  </p>
                </div>

                {/* Details & Trail Comparison */}
                <div className="space-y-2 text-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Customer & Geotag
                  </span>
                  <div>
                    <strong className="text-slate-900 block">{visit.customer_name}</strong>
                    <span className="text-slate-500 font-mono text-[11px]">{visit.customer_phone}</span>
                  </div>
                  <p className="text-slate-700">{visit.customer_address}, {visit.area}</p>
                  <div className="pt-1 border-t border-slate-100 flex items-center gap-1.5 text-slate-500 text-[11px]">
                    <MapPin className="w-3.5 h-3.5 text-[#00843D]" />
                    Fix: {visit.lat.toFixed(5)}, {visit.lng.toFixed(5)} (±{Math.round(visit.accuracy)}m)
                  </div>
                  {visit.notes && (
                    <p className="text-slate-600 italic bg-slate-50 p-2 rounded-lg">"{visit.notes}"</p>
                  )}
                </div>

                {/* Flagged Reasons */}
                <div className="space-y-2 text-xs">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Fraud Evaluation Reasons ({visit.fraud_reasons.length})
                  </span>
                  {hasFlags ? (
                    <div className="space-y-1.5">
                      {visit.fraud_reasons.map((r, idx) => (
                        <div
                          key={idx}
                          className="p-2 rounded-lg bg-red-50 border border-red-200 text-red-900 text-[11px]"
                        >
                          <div className="font-bold flex items-center justify-between">
                            <span>{r.title}</span>
                            <span className="text-red-700">+{r.points} pts</span>
                          </div>
                          <p className="text-red-800 text-[10px] mt-0.5">{r.description}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[#006B32] text-xs font-semibold flex items-center gap-1.5">
                      <Check className="w-4 h-4" />
                      Zero anomaly flags. Authentic doorstep visit.
                    </div>
                  )}

                  {/* Salesman Explanation if present */}
                  {visit.salesman_reply && (
                    <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-blue-900 space-y-0.5">
                      <span className="font-bold">Salesman Explanation:</span>
                      <p className="italic">"{visit.salesman_reply}"</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-end gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleOpenAction(visit, 'approved')}
                  className="px-3 py-1.5 bg-[#00843D] text-white rounded-lg text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Approve Visit
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenAction(visit, 'explanation_requested')}
                  className="px-3 py-1.5 bg-amber-500 text-white rounded-lg text-xs font-bold hover:bg-amber-600 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Request Explanation
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenAction(visit, 'false_alarm')}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded-lg text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Mark False Alarm
                </button>

                <button
                  type="button"
                  onClick={() => handleOpenAction(visit, 'rejected')}
                  className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Reject (Reason Req)
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Review Confirmation Modal */}
      {activeReviewVisit && reviewAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-start">
              <h3 className="text-base font-bold text-slate-900">
                Confirm Review Action:{' '}
                <span className="uppercase text-[#00843D]">{reviewAction.replace('_', ' ')}</span>
              </h3>
              <button
                onClick={() => {
                  setActiveReviewVisit(null);
                  setReviewAction(null);
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Applying review decision to visit <strong className="font-mono">{activeReviewVisit.reference_no}</strong> by {activeReviewVisit.salesman_name}.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {reviewAction === 'rejected' ? 'Rejection Reason (Mandatory) *' : 'Manager Notes / Instructions'}
              </label>
              <textarea
                rows={3}
                required={reviewAction === 'rejected'}
                placeholder={
                  reviewAction === 'rejected'
                    ? 'State reasons why this doorstep visit is invalid...'
                    : 'Add guidance for salesman...'
                }
                value={managerComment}
                onChange={(e) => setManagerComment(e.target.value)}
                className="w-full p-2.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveReviewVisit(null);
                  setReviewAction(null);
                }}
                className="flex-1 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReview}
                disabled={isSubmitting || (reviewAction === 'rejected' && !managerComment.trim())}
                className="flex-1 py-2 text-xs font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? 'Recording...' : 'Submit Review Decision'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
