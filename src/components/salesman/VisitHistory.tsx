import React, { useState } from 'react';
import { 
  Search, 
  MapPin, 
  Calendar, 
  MessageSquare, 
  ShieldAlert, 
  CheckCircle2, 
  Clock, 
  Send,
  Eye,
  Filter,
  FileSpreadsheet
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { exportVisitsToExcel } from '../../lib/exportExcel';
import { formatPKT } from '../../lib/formatters';
import { TrustBadge, VisitStatusBadge } from '../common/StatusBadge';
import { Visit } from '../../types';

export const VisitHistoryList: React.FC<{ onLogNewVisit: () => void }> = ({ onLogNewVisit }) => {
  const { currentUser } = useAuth();
  const { visits, replyToVisitExplanation } = useData();

  const [searchQuery, setSearchQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedVisit, setSelectedVisit] = useState<Visit | null>(null);

  // Salesman sees ONLY own visits
  const ownVisits = visits.filter((v) => v.salesman_id === currentUser?.id);

  const filteredVisits = ownVisits.filter((v) => {
    if (outcomeFilter !== 'all' && v.outcome !== outcomeFilter) return false;
    if (statusFilter !== 'all' && v.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        v.customer_name.toLowerCase().includes(q) ||
        v.customer_phone.includes(q) ||
        v.reference_no.toLowerCase().includes(q) ||
        v.area.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* Title & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
        <div>
          <h2 className="text-base font-bold text-slate-900">My Field Visits</h2>
          <p className="text-xs text-slate-500">
            {ownVisits.length} total visits logged · Showing {filteredVisits.length}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => exportVisitsToExcel(ownVisits, `My_PTCL_Visits_${currentUser?.full_name || 'Salesman'}.xlsx`)}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            Export My Visits
          </button>
          <button
            onClick={onLogNewVisit}
            className="px-3.5 py-2 text-xs font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
          >
            + Add Visit
          </button>
        </div>
      </div>

      {/* Filters Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search customer, phone, ref..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
          />
        </div>

        <select
          value={outcomeFilter}
          onChange={(e) => setOutcomeFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="all">All Outcomes</option>
          <option value="Interested">Interested</option>
          <option value="Come back later">Come back later</option>
          <option value="Already has PTCL">Already has PTCL</option>
          <option value="Not interested">Not interested</option>
          <option value="No answer">No answer</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="all">All Review Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending Review</option>
          <option value="explanation_requested">Explanation Requested</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Visits List */}
      <div className="space-y-3">
        {filteredVisits.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-400 space-y-2">
            <MapPin className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">No visits match your filter</p>
            <p className="text-xs">Adjust your search or start recording visits on your doorstep route.</p>
          </div>
        ) : (
          filteredVisits.map((visit) => {
            const hasExplanationRequest = visit.status === 'explanation_requested' && !visit.salesman_reply;
            return (
              <div
                key={visit.id}
                onClick={() => setSelectedVisit(visit)}
                className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer hover:shadow-md ${
                  hasExplanationRequest
                    ? 'border-amber-400 bg-amber-50/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-slate-900">
                      {visit.reference_no}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs font-semibold text-slate-600">
                      {visit.service_type}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs text-slate-400">{formatPKT(visit.created_at)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <TrustBadge label={visit.trust_label} score={visit.trust_score} />
                    <VisitStatusBadge status={visit.status} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Customer</span>
                    <p className="font-bold text-slate-900">{visit.customer_name}</p>
                    <p className="text-slate-500 font-mono text-[11px]">{visit.customer_phone}</p>
                  </div>

                  <div>
                    <span className="text-slate-400 block text-[11px]">Address & Area</span>
                    <p className="text-slate-800 truncate">{visit.customer_address}</p>
                    <p className="text-slate-500 text-[11px]">{visit.area}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3">
                    <div className="sm:text-right">
                      <span className="text-slate-400 block text-[11px]">Outcome</span>
                      <span className="font-bold text-[#00843D]">{visit.outcome}</span>
                    </div>
                    {visit.photo_url && (
                      <img
                        src={visit.photo_url}
                        alt="Doorstep"
                        className="w-10 h-10 object-cover rounded-lg border border-slate-200 shrink-0"
                      />
                    )}
                  </div>
                </div>

                {hasExplanationRequest && (
                  <div className="mt-3 p-2.5 bg-amber-100 border border-amber-300 rounded-xl text-xs text-amber-900 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold">
                      <ShieldAlert className="w-4 h-4 text-amber-700" />
                      Manager requested an explanation: "{visit.manager_comment}"
                    </div>
                    <span className="text-[11px] font-bold underline text-amber-900">Reply Now →</span>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Visit Details & Explanation Reply Modal */}
      {selectedVisit && (
        <VisitDetailModal
          visit={selectedVisit}
          onClose={() => setSelectedVisit(null)}
          onReply={async (reply) => {
            await replyToVisitExplanation(selectedVisit.id, reply);
            setSelectedVisit((prev) => (prev ? { ...prev, salesman_reply: reply } : null));
          }}
        />
      )}
    </div>
  );
};

const VisitDetailModal: React.FC<{
  visit: Visit;
  onClose: () => void;
  onReply: (reply: string) => Promise<void>;
}> = ({ visit, onClose, onReply }) => {
  const [replyText, setReplyText] = useState(visit.salesman_reply || '');
  const [isSending, setIsSending] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setIsSending(true);
    try {
      await onReply(replyText);
      setSentSuccess(true);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex justify-between items-start border-b border-slate-100 pb-3">
          <div>
            <span className="text-xs font-mono font-bold text-slate-500">{visit.reference_no}</span>
            <h3 className="text-base font-bold text-slate-900">{visit.customer_name}</h3>
            <p className="text-xs text-slate-500">Recorded on {formatPKT(visit.created_at)}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>

        <div className="flex items-center gap-2">
          <TrustBadge label={visit.trust_label} score={visit.trust_score} />
          <VisitStatusBadge status={visit.status} />
        </div>

        {/* Verification Photo View */}
        {visit.photo_url && (
          <div className="rounded-xl overflow-hidden border border-slate-200 bg-black flex items-center justify-center max-h-[260px]">
            <img src={visit.photo_url} alt="Premises" className="w-full h-auto max-h-[260px] object-contain" />
          </div>
        )}

        <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-2 border border-slate-200">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-slate-400 block text-[11px]">Phone</span>
              <p className="font-mono text-slate-900">{visit.customer_phone}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Service</span>
              <p className="font-semibold text-slate-900">{visit.service_type}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Outcome</span>
              <p className="font-semibold text-[#00843D]">{visit.outcome}</p>
            </div>
            <div>
              <span className="text-slate-400 block text-[11px]">Photo dHash</span>
              <p className="font-mono text-slate-700">{visit.photo_hash}</p>
            </div>
          </div>
          <div className="pt-2 border-t border-slate-200">
            <span className="text-slate-400 block text-[11px]">Address & Area</span>
            <p className="text-slate-800">{visit.customer_address}, {visit.area}</p>
          </div>
          {visit.notes && (
            <div className="pt-2 border-t border-slate-200">
              <span className="text-slate-400 block text-[11px]">Notes</span>
              <p className="text-slate-700">{visit.notes}</p>
            </div>
          )}
        </div>

        {/* Manager Review / Comments / Explanation Request */}
        {visit.manager_comment && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2 text-xs">
            <span className="font-bold text-amber-900 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5" />
              Manager Review Notes ({visit.reviewed_by_name || 'Area Manager'})
            </span>
            <p className="text-slate-800 italic">"{visit.manager_comment}"</p>

            {/* Salesman Reply Section */}
            {visit.status === 'explanation_requested' && (
              <div className="pt-2 border-t border-amber-200">
                {visit.salesman_reply ? (
                  <div className="bg-white p-2.5 rounded-lg border border-amber-200 space-y-1">
                    <span className="text-[11px] font-bold text-[#006B32]">Your Explanation Dispatched:</span>
                    <p className="text-slate-700 text-xs">{visit.salesman_reply}</p>
                  </div>
                ) : (
                  <form onSubmit={handleSendReply} className="space-y-2">
                    <label className="block text-[11px] font-bold text-slate-800">
                      Submit Your Explanation to Manager:
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="Explain circumstances of visit or photo capture..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="w-full p-2 text-xs border border-amber-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#00843D] bg-white"
                    />
                    <button
                      type="submit"
                      disabled={isSending}
                      className="w-full py-2 bg-[#00843D] text-white rounded-lg text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      {isSending ? 'Sending...' : 'Send Explanation'}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold transition-colors"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
