import React, { useState } from 'react';
import { Search, UserCheck, UserPlus, Clock, MapPin, X, ArrowRight } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { formatPKT, normalizeCNIC, normalizePhone } from '../../lib/formatters';

interface CustomerCheckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCustomerForVisit: (data: { name: string; phone: string; address: string; area: string }) => void;
}

export const CustomerCheckModal: React.FC<CustomerCheckModalProps> = ({
  isOpen,
  onClose,
  onSelectCustomerForVisit,
}) => {
  const { searchCustomer } = useData();
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof searchCustomer> | null>(null);

  if (!isOpen) return null;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    const res = searchCustomer(query);
    setResult(res);
    setSearched(true);
  };

  const handleSelect = () => {
    if (result?.customer) {
      onSelectCustomerForVisit({
        name: result.customer.name,
        phone: result.customer.phone,
        address: result.customer.address,
        area: result.customer.area,
      });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#00843D] flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Doorstep Customer Verification</h3>
              <p className="text-xs text-slate-500">Search by standardized Phone, CNIC or Name</p>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="e.g. 0300-5123987 or 37405-... or Tariq"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors cursor-pointer"
          >
            Check
          </button>
        </form>

        {searched && (
          <div className="space-y-3 pt-2">
            {result?.isRepeater ? (
              <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-3 animate-in zoom-in-95">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      Repeater Customer
                    </span>
                  </div>
                  <span className="text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md">
                    Seen {result.customer?.total_visits || result.previousVisits.length} Times
                  </span>
                </div>

                <div className="text-xs text-slate-700 space-y-1 bg-white p-3 rounded-lg border border-amber-100">
                  <p className="font-bold text-slate-900">{result.customer?.name || result.previousVisits[0]?.customer_name}</p>
                  <p className="text-slate-500">Phone: {result.customer?.phone || result.previousVisits[0]?.customer_phone}</p>
                  <p className="text-slate-500">Address: {result.customer?.address || result.previousVisits[0]?.customer_address}</p>
                  <p className="text-[11px] text-amber-800 flex items-center gap-1 pt-1 border-t border-slate-100">
                    <Clock className="w-3.5 h-3.5" />
                    Last seen on {formatPKT(result.customer?.last_seen_at || result.previousVisits[0]?.created_at)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleSelect}
                  className="w-full py-2 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center justify-center gap-1.5"
                >
                  Log New Visit For This Customer
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="p-4 bg-emerald-50/80 border border-emerald-200 rounded-xl space-y-3 animate-in zoom-in-95">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#00843D]" />
                  <span className="text-xs font-bold uppercase tracking-wider text-[#006B32]">
                    New Customer (First Contact)
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  No prior visits recorded under this phone or credential. This is an authentic new acquisition lead.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCustomerForVisit({
                      name: '',
                      phone: normalizePhone(query),
                      address: '',
                      area: '',
                    });
                    onClose();
                  }}
                  className="w-full py-2 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center justify-center gap-1.5"
                >
                  Proceed to Log New Visit
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
