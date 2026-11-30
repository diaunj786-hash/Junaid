import React from 'react';
import { TrustLevel } from '../../types';

export const TrustBadge: React.FC<{ label: TrustLevel; score: number }> = ({ label, score }) => {
  if (label === 'Green') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#006B32] bg-emerald-50 border border-emerald-200/80 rounded-md px-2.5 py-1">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
        Verified Genuine (Score {score})
      </span>
    );
  }
  if (label === 'Amber') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 rounded-md px-2.5 py-1">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" aria-hidden="true" />
        Caution Flagged (Score {score})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-800 bg-red-50 border border-red-200/80 rounded-md px-2.5 py-1">
      <span className="w-1.5 h-1.5 rounded-full bg-red-500" aria-hidden="true" />
      High Risk Fraud (Score {score})
    </span>
  );
};

export const WorkerStatusBadge: React.FC<{ status: 'Active' | 'Silent' | 'Offline'; minutes?: number }> = ({
  status,
  minutes,
}) => {
  if (status === 'Active') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500" />
        Active ({minutes != null ? `${minutes}m ago` : 'Live'})
      </span>
    );
  }
  if (status === 'Silent') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5">
        <span className="w-2 h-2 rounded-full bg-amber-500" />
        Silent ({minutes}m overdue)
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 bg-slate-100 border border-slate-200 rounded-md px-2 py-0.5">
      <span className="w-2 h-2 rounded-full bg-slate-400" />
      Offline
    </span>
  );
};

export const VisitStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  switch (status) {
    case 'approved':
      return (
        <span className="inline-flex items-center text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-2 py-0.5">
          Approved
        </span>
      );
    case 'rejected':
      return (
        <span className="inline-flex items-center text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded px-2 py-0.5">
          Rejected
        </span>
      );
    case 'explanation_requested':
      return (
        <span className="inline-flex items-center text-xs font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded px-2 py-0.5">
          Explanation Requested
        </span>
      );
    case 'false_alarm':
      return (
        <span className="inline-flex items-center text-xs font-medium text-teal-700 bg-teal-50 border border-teal-200 rounded px-2 py-0.5">
          False Alarm
        </span>
      );
    case 'confirmed_fraud':
      return (
        <span className="inline-flex items-center text-xs font-medium text-red-800 bg-red-100 border border-red-300 rounded px-2 py-0.5">
          Confirmed Fraud
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center text-xs font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded px-2 py-0.5">
          Pending Review
        </span>
      );
  }
};
