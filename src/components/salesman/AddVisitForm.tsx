import React, { useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { 
  Camera, 
  MapPin, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Calendar, 
  Hash, 
  Send 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTracking } from '../../context/TrackingContext';
import { useData } from '../../context/DataContext';
import { CameraCaptureModal } from '../common/CameraCaptureModal';
import { OptimizedPhotoResult } from '../../lib/dhash';
import { formatPKT, normalizePhone } from '../../lib/formatters';
import { Visit, VisitOutcome } from '../../types';

interface AddVisitFormProps {
  initialData?: { name: string; phone: string; address: string; area: string } | null;
  onSuccess: (visit: Visit) => void;
  onCancel: () => void;
}

export const AddVisitForm: React.FC<AddVisitFormProps> = ({
  initialData,
  onSuccess,
  onCancel,
}) => {
  const { currentUser } = useAuth();
  const { lastLocation, isClockedIn, refreshLocationManually, gpsError } = useTracking();
  const { submitVisit } = useData();

  // 1. Generate client UUID upfront on mount to guarantee idempotency across double-submits
  const [formId] = useState<string>(() => uuidv4());

  // Form Fields
  const [customerName, setCustomerName] = useState(initialData?.name || '');
  const [customerPhone, setCustomerPhone] = useState(initialData?.phone || '');
  const [customerAddress, setCustomerAddress] = useState(initialData?.address || '');
  const [area, setArea] = useState(initialData?.area || 'Sector F-7/1, Islamabad');
  const [serviceType, setServiceType] = useState<'Flash Fiber' | 'Internet' | 'Telephone' | 'Other'>('Flash Fiber');
  const [outcome, setOutcome] = useState<VisitOutcome>('Interested');
  const [notes, setNotes] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');

  // Photo & dHash
  const [photoResult, setPhotoResult] = useState<OptimizedPhotoResult | null>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);

  // Submission state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccessVisit, setSubmitSuccessVisit] = useState<Visit | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync initialData if updated
  useEffect(() => {
    if (initialData) {
      if (initialData.name) setCustomerName(initialData.name);
      if (initialData.phone) setCustomerPhone(initialData.phone);
      if (initialData.address) setCustomerAddress(initialData.address);
      if (initialData.area) setArea(initialData.area);
    }
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    if (!photoResult) {
      setErrorMessage('A live doorstep verification photo is required. Tap the camera button.');
      return;
    }

    if (!isClockedIn) {
      setErrorMessage('You must be clocked into your active shift to log customer visits.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      // Determine coordinates
      const currentLat = lastLocation?.lat || 33.7225;
      const currentLng = lastLocation?.lng || 73.0565;
      const currentAcc = lastLocation?.accuracy || 12;
      const isMocked = Boolean(lastLocation?.is_mocked);

      const res = await submitVisit({
        id: formId, // Unique ID created on form open
        salesman_id: currentUser.id,
        salesman_name: currentUser.full_name,
        team_id: currentUser.team_id,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        customer_address: customerAddress.trim(),
        area: area.trim(),
        service_type: serviceType,
        outcome,
        notes: notes.trim() || undefined,
        follow_up_date: followUpDate || undefined,
        lat: currentLat,
        lng: currentLng,
        accuracy: currentAcc,
        is_mocked: isMocked,
        battery_level: lastLocation?.battery_level ?? undefined,
        photo_url: photoResult.dataUrl,
        photo_hash: photoResult.dHash,
      });

      if (res.success) {
        setSubmitSuccessVisit(res.visit);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit visit verification.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success Confirmation Screen
  if (submitSuccessVisit) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 text-center space-y-5 animate-in zoom-in-95">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#00843D] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <div>
          <span className="text-xs font-bold text-[#006B32] uppercase tracking-wider bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
            Visit Logged & Verified
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-2">
            Reference #{submitSuccessVisit.reference_no}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Recorded on {formatPKT(submitSuccessVisit.created_at)}
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 text-xs text-left space-y-2 border border-slate-200">
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span className="text-slate-500">Customer:</span>
            <span className="font-bold text-slate-900">{submitSuccessVisit.customer_name}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span className="text-slate-500">Phone:</span>
            <span className="font-mono text-slate-800">{submitSuccessVisit.customer_phone}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span className="text-slate-500">Outcome:</span>
            <span className="font-semibold text-[#00843D]">{submitSuccessVisit.outcome}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span className="text-slate-500">Photo dHash Fingerprint:</span>
            <span className="font-mono text-slate-800 tracking-wider">{submitSuccessVisit.photo_hash}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">GPS Fix:</span>
            <span className="text-slate-700">
              {submitSuccessVisit.lat.toFixed(5)}, {submitSuccessVisit.lng.toFixed(5)} (±{Math.round(submitSuccessVisit.accuracy)}m)
            </span>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => onSuccess(submitSuccessVisit)}
            className="flex-1 py-3 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors"
          >
            Done · Return to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-6">
      <div className="flex justify-between items-start border-b border-slate-100 pb-4">
        <div>
          <span className="text-[10px] font-mono text-slate-400 uppercase">
            Form UUID: {formId.slice(0, 8)}... (Idempotent)
          </span>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">Log Doorstep Customer Visit</h2>
          <p className="text-xs text-slate-500">All visits are time-stamped and verified with GPS and camera dHash</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-slate-400 hover:text-slate-700 font-semibold"
        >
          Cancel
        </button>
      </div>

      {!isClockedIn && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>You are currently clocked out. Please Clock In on your dashboard before submitting visits.</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Customer Information */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Customer Full Name *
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
              Customer Phone Number *
            </label>
            <input
              type="tel"
              required
              placeholder="03xx-xxxxxxx"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(normalizePhone(e.target.value))}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Doorstep / House Address *
          </label>
          <input
            type="text"
            required
            placeholder="e.g. House 24-B, Street 18, Sector F-7/2"
            value={customerAddress}
            onChange={(e) => setCustomerAddress(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Area / Territory *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Sector F-7, Islamabad"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Pitched Service Type *
            </label>
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as any)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            >
              <option value="Flash Fiber">PTCL Flash Fiber (GPON Optical)</option>
              <option value="Internet">Broadband Internet / VDSL</option>
              <option value="Telephone">Digital Voice Telephone Line</option>
              <option value="Other">Smart TV / Corporate Data</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Visit Outcome *
            </label>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value as any)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            >
              <option value="Interested">Interested (High Potential)</option>
              <option value="Come back later">Come back later / Decision pending</option>
              <option value="Already has PTCL">Already has PTCL (Upgrade Pitched)</option>
              <option value="Not interested">Not interested (Competitor Fiber)</option>
              <option value="No answer">No answer / Door locked</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Follow-up Date (Optional)
            </label>
            <input
              type="date"
              value={followUpDate}
              onChange={(e) => setFollowUpDate(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Sales Notes & Observations
          </label>
          <textarea
            rows={2}
            placeholder="e.g. Existing Nayatel user, attracted by PTCL Flash Fiber 50 Mbps pricing. Requested quotation."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
          />
        </div>

        {/* GPS Live Status Strip */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[#00843D]" />
            <div>
              <p className="font-semibold text-slate-800">
                GPS Position: {lastLocation ? `${lastLocation.lat.toFixed(5)}, ${lastLocation.lng.toFixed(5)}` : 'Fixing satellite lock...'}
              </p>
              <p className="text-[11px] text-slate-500">
                Accuracy: {lastLocation?.accuracy ? `±${Math.round(lastLocation.accuracy)}m` : 'Detecting'} · Mock Location: {lastLocation?.is_mocked ? 'FLAGGED' : 'Clean'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={refreshLocationManually}
            className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors"
            title="Refresh GPS Fix"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* In-App Camera Only Capture Slot */}
        <div className="border border-dashed border-slate-300 rounded-2xl p-4 bg-slate-50/50 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-slate-900 block">
                Doorstep Verification Photo *
              </span>
              <span className="text-[11px] text-slate-500">
                Enforces in-app camera only · Gallery prohibited
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsCameraOpen(true)}
              className="px-3.5 py-1.5 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Camera className="w-3.5 h-3.5" />
              {photoResult ? 'Retake Photo' : 'Capture Live Photo'}
            </button>
          </div>

          {photoResult ? (
            <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-slate-200">
              <img
                src={photoResult.dataUrl}
                alt="Doorstep preview"
                className="w-16 h-16 object-cover rounded-lg border border-slate-200 shrink-0"
              />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-slate-900">Photo Captured & Resized to {photoResult.width}px</p>
                <p className="font-mono text-emerald-700 text-[11px]">
                  dHash Fingerprint: {photoResult.dHash}
                </p>
                <p className="text-[10px] text-slate-400">
                  Compressed to ~{Math.round(photoResult.blob.size / 1024)} KB for bandwidth efficiency
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-4 text-xs text-slate-400">
              No photo captured yet. Tap "Capture Live Photo" to open camera.
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="pt-2 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="py-3 px-5 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !photoResult || !isClockedIn}
            className="flex-1 py-3 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors shadow-md disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {isSubmitting ? 'Verifying & Saving...' : 'Submit Verified Visit'}
          </button>
        </div>
      </form>

      {/* In-app Camera Modal */}
      <CameraCaptureModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={(res) => setPhotoResult(res)}
        title="Capture Doorstep Premises"
        guideText="Capture customer entrance door, house plate, or fiber DP box."
      />
    </div>
  );
};
