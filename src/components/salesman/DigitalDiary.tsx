import React, { useRef, useState } from 'react';
import { 
  BookOpen, 
  Plus, 
  Search, 
  Download, 
  Upload, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  Trash2, 
  Edit3, 
  FileSpreadsheet,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { exportDiaryToExcel, parseDiaryFile, DiaryImportResult } from '../../lib/exportExcel';
import { formatPKR, formatPKT, normalizePhone } from '../../lib/formatters';
import { DiaryEntry } from '../../types';

export const DigitalDiary: React.FC = () => {
  const { currentUser } = useAuth();
  const { diaryEntries, addDiaryEntry, updateDiaryEntry, deleteDiaryEntry, bulkImportDiaryEntries } = useData();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'overdue'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount' | 'name'>('date');

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<DiaryEntry | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  // Import State
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importResult, setImportResult] = useState<DiaryImportResult | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Salesman sees own diary entries (or manager sees team)
  const ownEntries = diaryEntries.filter((d) => d.salesman_id === currentUser?.id);

  const todayStr = new Date().toISOString().split('T')[0];

  // Calculate Overdue & Upcoming Follow-ups
  const overdueEntries = ownEntries.filter(
    (d) => !d.is_completed && d.follow_up_date && d.follow_up_date < todayStr
  );
  const upcomingEntries = ownEntries.filter(
    (d) => !d.is_completed && d.follow_up_date && d.follow_up_date >= todayStr
  );

  // Filtered & Sorted Entries
  const filteredEntries = ownEntries.filter((d) => {
    if (monthFilter !== 'all' && d.bill_month !== monthFilter) return false;
    if (statusFilter === 'completed' && !d.is_completed) return false;
    if (statusFilter === 'pending' && d.is_completed) return false;
    if (statusFilter === 'overdue') {
      if (d.is_completed || !d.follow_up_date || d.follow_up_date >= todayStr) return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        d.customer_name.toLowerCase().includes(q) ||
        d.phone.includes(q) ||
        (d.notes && d.notes.toLowerCase().includes(q))
      );
    }
    return true;
  }).sort((a, b) => {
    if (sortBy === 'amount') return b.amount_pkr - a.amount_pkr;
    if (sortBy === 'name') return a.customer_name.localeCompare(b.customer_name);
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  // Extract distinct bill months for dropdown
  const distinctMonths = Array.from(new Set(ownEntries.map((d) => d.bill_month))).filter(Boolean);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const result = await parseDiaryFile(file, ownEntries);
      setImportResult(result);
      setIsImportModalOpen(true);
    } catch (err: any) {
      alert('Error parsing Excel/CSV file: ' + err.message);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!importResult || importResult.validEntries.length === 0) return;
    setIsImporting(true);
    try {
      await bulkImportDiaryEntries(importResult.validEntries);
      setIsImportModalOpen(false);
      setImportResult(null);
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200">
        <div>
          <h2 className="text-base font-bold text-slate-900">Digital Sales Diary</h2>
          <p className="text-xs text-slate-500">
            Bill recovery, pipeline follow-ups & customer contact ledger
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Hidden file input for Excel/CSV import */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx, .xls, .csv"
            className="hidden"
            onChange={handleFileUpload}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-blue-700" />
            Import Excel/CSV
          </button>
          <button
            onClick={() => exportDiaryToExcel(ownEntries, `PTCL_Sales_Diary_${currentUser?.full_name || 'My'}.xlsx`)}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            Export Diary
          </button>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-3.5 py-2 text-xs font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Follow-up Reminder Banner (Upcoming & Overdue) */}
      {(overdueEntries.length > 0 || upcomingEntries.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {overdueEntries.length > 0 && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl flex items-start justify-between text-xs text-red-900">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">{overdueEntries.length} Overdue Follow-ups</p>
                  <p className="text-[11px] text-red-700 mt-0.5">
                    Action required for {overdueEntries[0].customer_name} ({overdueEntries[0].phone})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setStatusFilter('overdue')}
                className="text-[11px] font-bold underline shrink-0 cursor-pointer text-red-800"
              >
                View
              </button>
            </div>
          )}

          {upcomingEntries.length > 0 && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start justify-between text-xs text-[#006B32]">
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#00843D] mt-0.5 shrink-0" />
                <div>
                  <p className="font-bold">{upcomingEntries.length} Upcoming Scheduled Calls</p>
                  <p className="text-[11px] text-emerald-800 mt-0.5">
                    Next: {upcomingEntries[0].customer_name} on {upcomingEntries[0].follow_up_date}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setStatusFilter('pending')}
                className="text-[11px] font-bold underline shrink-0 cursor-pointer text-[#006B32]"
              >
                View
              </button>
            </div>
          )}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search diary..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
          />
        </div>

        <select
          value={monthFilter}
          onChange={(e) => setMonthFilter(e.target.value)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="all">All Bill Months</option>
          {distinctMonths.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as any)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending Follow-up</option>
          <option value="overdue">Overdue Follow-up</option>
          <option value="completed">Completed</option>
        </select>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          <option value="date">Sort by Recent Logged</option>
          <option value="amount">Sort by Bill Amount (High to Low)</option>
          <option value="name">Sort by Customer Name</option>
        </select>
      </div>

      {/* Diary Entries List */}
      <div className="space-y-3">
        {filteredEntries.length === 0 ? (
          <div className="bg-white rounded-2xl p-10 text-center border border-slate-200 text-slate-400 space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">No diary entries found</p>
            <p className="text-xs">Add recovery leads or import an Excel spreadsheet to start tracking.</p>
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const isOverdue = !entry.is_completed && entry.follow_up_date && entry.follow_up_date < todayStr;
            return (
              <div
                key={entry.id}
                className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all hover:shadow-sm ${
                  isOverdue ? 'border-red-300 bg-red-50/20' : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{entry.customer_name}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs font-mono text-slate-600">{entry.phone}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                      {entry.bill_month}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-extrabold text-[#00843D]">
                      {formatPKR(entry.amount_pkr)}
                    </span>
                    <button
                      onClick={() => updateDiaryEntry(entry.id, { is_completed: !entry.is_completed })}
                      className={`text-xs px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                        entry.is_completed
                          ? 'bg-emerald-100 text-[#006B32]'
                          : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-[#006B32]'
                      }`}
                    >
                      {entry.is_completed ? '✓ Completed' : 'Mark Completed'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 text-xs">
                  <div className="space-y-1">
                    {entry.notes && (
                      <p className="text-slate-700 italic">"{entry.notes}"</p>
                    )}
                    {entry.follow_up_date && (
                      <p className={`flex items-center gap-1.5 font-medium ${isOverdue ? 'text-red-700 font-bold' : 'text-slate-500'}`}>
                        <Calendar className="w-3.5 h-3.5" />
                        Follow-up due: {entry.follow_up_date} {isOverdue && '(OVERDUE)'}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <button
                      onClick={() => setEditingEntry(entry)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      title="Edit Entry"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(entry.id)}
                      className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete Entry"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Entry Modal */}
      {(isAddModalOpen || editingEntry) && (
        <DiaryEntryModal
          isOpen={true}
          initialData={editingEntry}
          onClose={() => {
            setIsAddModalOpen(false);
            setEditingEntry(null);
          }}
          onSave={async (data) => {
            if (editingEntry) {
              await updateDiaryEntry(editingEntry.id, data);
            } else {
              await addDiaryEntry(data);
            }
            setIsAddModalOpen(false);
            setEditingEntry(null);
          }}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Confirm Deletion</h3>
            <p className="text-xs text-slate-600">
              Are you sure you want to remove this customer diary entry? This action is audited and cannot be undone.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  await deleteDiaryEntry(deleteConfirmId);
                  setDeleteConfirmId(null);
                }}
                className="flex-1 py-2 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors cursor-pointer"
              >
                Delete Entry
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Preview & Duplicate Detection Modal */}
      {isImportModalOpen && importResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-start border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Excel / CSV Diary Import Preview</h3>
                <p className="text-xs text-slate-500">Verified and parsed spreadsheet records</p>
              </div>
              <button onClick={() => setIsImportModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Import Summary Stats */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                <span className="text-xs text-[#006B32] font-semibold block">Valid Records</span>
                <span className="text-lg font-bold text-[#00843D]">{importResult.validEntries.length}</span>
              </div>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                <span className="text-xs text-amber-800 font-semibold block">Duplicates Skipped</span>
                <span className="text-lg font-bold text-amber-900">{importResult.duplicateCount}</span>
              </div>
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl">
                <span className="text-xs text-red-800 font-semibold block">Invalid Rows</span>
                <span className="text-lg font-bold text-red-900">{importResult.invalidRows.length}</span>
              </div>
            </div>

            {/* Invalid rows report if any */}
            {importResult.invalidRows.length > 0 && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs space-y-1.5">
                <p className="font-bold text-red-900">Invalid Rows Detected (Skipped from import):</p>
                <div className="max-h-24 overflow-y-auto space-y-1 pr-1">
                  {importResult.invalidRows.map((inv, idx) => (
                    <p key={idx} className="text-red-800 text-[11px]">
                      • Row {inv.rowNumber}: {inv.reason}
                    </p>
                  ))}
                </div>
              </div>
            )}

            {/* Valid entries preview table */}
            {importResult.validEntries.length > 0 && (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                    <tr>
                      <th className="p-2.5">Customer</th>
                      <th className="p-2.5">Phone</th>
                      <th className="p-2.5">Month</th>
                      <th className="p-2.5">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {importResult.validEntries.slice(0, 5).map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2.5 font-bold text-slate-900">{row.customer_name}</td>
                        <td className="p-2.5 font-mono text-slate-700">{row.phone}</td>
                        <td className="p-2.5 text-slate-600">{row.bill_month}</td>
                        <td className="p-2.5 font-semibold text-[#00843D]">{formatPKR(row.amount_pkr)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {importResult.validEntries.length > 5 && (
                  <p className="p-2 text-center text-[11px] text-slate-400 bg-slate-50 border-t border-slate-100">
                    + {importResult.validEntries.length - 5} more records will be imported
                  </p>
                )}
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsImportModalOpen(false)}
                className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={isImporting || importResult.validEntries.length === 0}
                className="flex-1 py-2.5 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isImporting ? 'Importing...' : `Confirm Import (${importResult.validEntries.length} Records)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DiaryEntryModal: React.FC<{
  isOpen: boolean;
  initialData?: DiaryEntry | null;
  onClose: () => void;
  onSave: (data: Omit<DiaryEntry, 'id' | 'salesman_id' | 'created_at'>) => Promise<void>;
}> = ({ initialData, onClose, onSave }) => {
  const [customerName, setCustomerName] = useState(initialData?.customer_name || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [billMonth, setBillMonth] = useState(initialData?.bill_month || 'October 2026');
  const [amountPkr, setAmountPkr] = useState(initialData?.amount_pkr?.toString() || '3499');
  const [notes, setNotes] = useState(initialData?.notes || '');
  const [followUpDate, setFollowUpDate] = useState(initialData?.follow_up_date || '');
  const [isCompleted, setIsCompleted] = useState(initialData?.is_completed || false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !phone.trim()) return;

    setIsSubmitting(true);
    try {
      await onSave({
        customer_name: customerName.trim(),
        phone: normalizePhone(phone),
        bill_month: billMonth.trim(),
        amount_pkr: Number(amountPkr) || 0,
        notes: notes.trim() || undefined,
        follow_up_date: followUpDate || undefined,
        is_completed: isCompleted,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex justify-between items-start border-b border-slate-100 pb-3">
          <h3 className="text-base font-bold text-slate-900">
            {initialData ? 'Edit Customer Diary Entry' : 'New Customer Diary Entry'}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Tariq Mehmood"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Mobile Number *
            </label>
            <input
              type="tel"
              required
              placeholder="03xx-xxxxxxx"
              value={phone}
              onChange={(e) => setPhone(normalizePhone(e.target.value))}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Bill Month *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. October 2026"
                value={billMonth}
                onChange={(e) => setBillMonth(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Amount (PKR) *
              </label>
              <input
                type="number"
                required
                placeholder="3499"
                value={amountPkr}
                onChange={(e) => setAmountPkr(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Follow-up Date
            </label>
            <input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Notes
            </label>
            <textarea
              rows={2}
              placeholder="Customer commitments or recovery notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="completedCheck"
              checked={isCompleted}
              onChange={(e) => setIsCompleted(e.target.checked)}
              className="rounded text-[#00843D] focus:ring-[#00843D]"
            />
            <label htmlFor="completedCheck" className="text-xs text-slate-700 font-semibold">
              Mark this recovery/pipeline entry as completed
            </label>
          </div>

          <div className="flex gap-2 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-2.5 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Saving...' : 'Save Diary Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
