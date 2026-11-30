import React, { useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { 
  FileText, 
  User, 
  FileCheck, 
  Package, 
  MapPin, 
  CheckCircle2, 
  Camera, 
  ArrowRight, 
  ArrowLeft, 
  AlertTriangle,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTracking } from '../../context/TrackingContext';
import { useData } from '../../context/DataContext';
import { CameraCaptureModal } from '../common/CameraCaptureModal';
import { clearApplicationDraft, getApplicationDraft, saveApplicationDraft } from '../../lib/idb';
import { formatPKR, normalizeCNIC, normalizePhone } from '../../lib/formatters';
import { ApplicationRecord, PackageItem } from '../../types';

export const ApplicationWizard: React.FC<{ onSuccess: () => void; onCancel: () => void }> = ({
  onSuccess,
  onCancel,
}) => {
  const { currentUser } = useAuth();
  const { lastLocation } = useTracking();
  const { packages, submitApplication } = useData();

  // Wizard Step: 1 = Details, 2 = Documents, 3 = Package, 4 = Location, 5 = Review
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Client UUID generated on open (idempotent, prevents double submits)
  const [appId] = useState<string>(() => uuidv4());

  // Step 1: Customer Details
  const [customerName, setCustomerName] = useState('');
  const [customerFatherName, setCustomerFatherName] = useState('');
  const [customerCnic, setCustomerCnic] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [email, setEmail] = useState('');
  const [motherMaidenName, setMotherMaidenName] = useState('');
  const [installationAddress, setInstallationAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [area, setArea] = useState('Sector F-7/1, Islamabad');
  const [city, setCity] = useState('Islamabad');

  // Step 2: Documents (Camera captures, shrunk to 800px)
  const [cnicFrontUrl, setCnicFrontUrl] = useState<string | null>(null);
  const [cnicBackUrl, setCnicBackUrl] = useState<string | null>(null);
  const [utilityBillUrl, setUtilityBillUrl] = useState<string | null>(null);
  const [activeCameraTarget, setActiveCameraTarget] = useState<'cnic_front' | 'cnic_back' | 'bill' | null>(null);

  // Optional OCR Simulation
  const [ocrStatus, setOcrStatus] = useState<'idle' | 'scanning' | 'completed' | 'unavailable'>('idle');
  const [ocrConfirmed, setOcrConfirmed] = useState(true);

  // Step 3: Package Selection
  const [selectedPackageId, setSelectedPackageId] = useState<string>(packages[1]?.id || packages[0]?.id || '');

  // Step 4: Location
  const [lat, setLat] = useState<number>(lastLocation?.lat || 33.7225);
  const [lng, setLng] = useState<number>(lastLocation?.lng || 73.0565);

  // Step 5: Notes & Submit
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasRestoredDraft, setHasRestoredDraft] = useState(false);
  const [submitSuccessRecord, setSubmitSuccessRecord] = useState<ApplicationRecord | null>(null);

  // 1. Restore Autosaved Draft from IndexedDB
  useEffect(() => {
    async function restoreDraft() {
      if (!currentUser) return;
      const draft = await getApplicationDraft(currentUser.id);
      if (draft && !hasRestoredDraft) {
        if (draft.customer_name) setCustomerName(draft.customer_name);
        if (draft.customer_father_name) setCustomerFatherName(draft.customer_father_name);
        if (draft.customer_cnic) setCustomerCnic(draft.customer_cnic);
        if (draft.customer_phone) setCustomerPhone(draft.customer_phone);
        if (draft.alt_phone) setAltPhone(draft.alt_phone);
        if (draft.installation_address) setInstallationAddress(draft.installation_address);
        if (draft.area) setArea(draft.area);
        if (draft.package_id) setSelectedPackageId(draft.package_id);
        if (draft.cnic_front_url) setCnicFrontUrl(draft.cnic_front_url);
        if (draft.cnic_back_url) setCnicBackUrl(draft.cnic_back_url);
        setHasRestoredDraft(true);
      }
    }
    restoreDraft();
  }, [currentUser]);

  // 2. Autosave Every Field to IndexedDB on Change
  useEffect(() => {
    if (!currentUser || submitSuccessRecord) return;
    const timeout = setTimeout(() => {
      saveApplicationDraft(currentUser.id, {
        id: appId,
        customer_name: customerName,
        customer_father_name: customerFatherName,
        customer_cnic: customerCnic,
        customer_phone: customerPhone,
        alt_phone: altPhone,
        installation_address: installationAddress,
        landmark,
        area,
        city,
        package_id: selectedPackageId,
        cnic_front_url: cnicFrontUrl || undefined,
        cnic_back_url: cnicBackUrl || undefined,
        utility_bill_url: utilityBillUrl || undefined,
      });
    }, 400);

    return () => clearTimeout(timeout);
  }, [
    customerName,
    customerFatherName,
    customerCnic,
    customerPhone,
    altPhone,
    installationAddress,
    landmark,
    area,
    selectedPackageId,
    cnicFrontUrl,
    cnicBackUrl,
  ]);

  const handleSimulateOCR = () => {
    setOcrStatus('scanning');
    setTimeout(() => {
      // Simulate OCR extraction from CNIC
      if (!customerCnic) setCustomerCnic('37405-1234567-1');
      if (!customerName) setCustomerName('Muhammad Tariq Khan');
      if (!customerFatherName) setCustomerFatherName('Abdul Rehman Khan');
      setOcrStatus('completed');
    }, 1200);
  };

  const handleFinalSubmit = async () => {
    if (!currentUser) return;
    setIsSubmitting(true);
    try {
      const selectedPkg = packages.find((p) => p.id === selectedPackageId);
      const res = await submitApplication({
        id: appId, // UUID
        salesman_id: currentUser.id,
        salesman_name: currentUser.full_name,
        team_id: currentUser.team_id,
        package_id: selectedPackageId,
        packageName: selectedPkg?.name,
        packagePrice: selectedPkg?.price_pkr,
        customer_name: customerName.trim(),
        customer_father_name: customerFatherName.trim() || undefined,
        customer_cnic: customerCnic.trim(),
        customer_phone: customerPhone.trim(),
        alt_phone: altPhone.trim() || undefined,
        email: email.trim() || undefined,
        mother_maiden_name: motherMaidenName.trim() || undefined,
        installation_address: installationAddress.trim(),
        landmark: landmark.trim() || undefined,
        area: area.trim(),
        city: city.trim(),
        cnic_front_url: cnicFrontUrl || undefined,
        cnic_back_url: cnicBackUrl || undefined,
        utility_bill_url: utilityBillUrl || undefined,
        is_ocr_confirmed: ocrConfirmed,
        lat,
        lng,
        accuracy: lastLocation?.accuracy || 10,
        status: 'Submitted',
        notes: notes.trim() || undefined,
      });

      if (res.success) {
        setSubmitSuccessRecord(res.application);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success Confirmation Screen
  if (submitSuccessRecord) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 text-center space-y-5 animate-in zoom-in-95">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#00843D] flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <div>
          <span className="text-xs font-bold text-[#006B32] uppercase tracking-wider bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md">
            Application Dispatched
          </span>
          <h2 className="text-xl font-extrabold text-slate-900 mt-2">
            Order Reference #{submitSuccessRecord.reference_no}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Status: <span className="font-bold text-[#00843D]">Submitted & Queued for Line Verification</span>
          </p>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 text-xs text-left space-y-2 border border-slate-200">
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span className="text-slate-500">Applicant:</span>
            <span className="font-bold text-slate-900">{submitSuccessRecord.customer_name}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span className="text-slate-500">CNIC:</span>
            <span className="font-mono text-slate-800">{submitSuccessRecord.customer_cnic}</span>
          </div>
          <div className="flex justify-between border-b border-slate-200 pb-1.5">
            <span className="text-slate-500">Selected Package:</span>
            <span className="font-semibold text-slate-900">{submitSuccessRecord.packageName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Installation Address:</span>
            <span className="text-slate-800">{submitSuccessRecord.installation_address}</span>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onSuccess}
            className="flex-1 py-3 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors"
          >
            Done · Return to Overview
          </button>
        </div>
      </div>
    );
  }

  const selectedPkg = packages.find((p) => p.id === selectedPackageId);

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-slate-200 space-y-6">
      {/* Step Header */}
      <div className="flex justify-between items-start border-b border-slate-100 pb-4">
        <div>
          <span className="text-[10px] font-mono text-slate-400 uppercase">
            Auto-Saving to Phone · Step {step} of 5
          </span>
          <h2 className="text-lg font-bold text-slate-900 mt-0.5">
            PTCL Flash Fiber Verification Application
          </h2>
          <p className="text-xs text-slate-500">
            {step === 1 && 'Step 1: Customer Personal & Contact Credentials'}
            {step === 2 && 'Step 2: CNIC & Utility Bill Document Upload (Camera Only)'}
            {step === 3 && 'Step 3: Broadband Speed & Package Selection'}
            {step === 4 && 'Step 4: Premises Geotagging & Map Coordinate Verification'}
            {step === 5 && 'Step 5: Review & Final Dispatch to Area Operations'}
          </p>
        </div>
        <button onClick={onCancel} className="text-xs text-slate-400 hover:text-slate-700 font-semibold">
          Cancel
        </button>
      </div>

      {/* Progress Dots */}
      <div className="flex items-center justify-between px-2">
        {[1, 2, 3, 4, 5].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                s === step
                  ? 'bg-[#00843D] text-white'
                  : s < step
                  ? 'bg-emerald-100 text-[#006B32]'
                  : 'bg-slate-100 text-slate-400'
              }`}
            >
              {s < step ? '✓' : s}
            </div>
            {s < 5 && <div className="hidden sm:block w-12 h-0.5 bg-slate-200" />}
          </div>
        ))}
      </div>

      {/* Step 1: Customer Details */}
      {step === 1 && (
        <div className="space-y-4 animate-in fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Customer Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Muhammad Tariq Khan"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Father / Husband Name</label>
              <input
                type="text"
                placeholder="e.g. Abdul Rehman Khan"
                value={customerFatherName}
                onChange={(e) => setCustomerFatherName(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">13-Digit CNIC Number *</label>
              <input
                type="text"
                required
                placeholder="xxxxx-xxxxxxx-x"
                value={customerCnic}
                onChange={(e) => setCustomerCnic(normalizeCNIC(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Primary Mobile (03xx) *</label>
              <input
                type="tel"
                required
                placeholder="0300-5123987"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(normalizePhone(e.target.value))}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Installation Address *</label>
            <input
              type="text"
              required
              placeholder="House 14-B, Street 33, Sector F-7/1"
              value={installationAddress}
              onChange={(e) => setInstallationAddress(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nearby Landmark</label>
              <input
                type="text"
                placeholder="e.g. Opposite Hill View Park"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Area / Sector *</label>
              <input
                type="text"
                required
                placeholder="Sector F-7/1"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">City *</label>
              <input
                type="text"
                required
                placeholder="Islamabad"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
              />
            </div>
          </div>

          <div className="pt-4 flex justify-end">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={!customerName.trim() || !customerCnic.trim() || !customerPhone.trim() || !installationAddress.trim()}
              className="py-2.5 px-6 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              Continue to Documents
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Documents */}
      {step === 2 && (
        <div className="space-y-5 animate-in fade-in">
          {/* Optional OCR Assistant */}
          <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <div>
                <p className="text-xs font-bold text-blue-900">Optional Smart OCR Autofill</p>
                <p className="text-[11px] text-blue-700">Worker always confirms extracted text before submission.</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSimulateOCR}
              disabled={ocrStatus === 'scanning'}
              className="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-semibold hover:bg-blue-700 transition-colors cursor-pointer"
            >
              {ocrStatus === 'scanning' ? 'Scanning...' : ocrStatus === 'completed' ? 'Re-scan CNIC' : 'Test OCR Fill'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* CNIC Front */}
            <div className="border border-slate-200 rounded-2xl p-4 text-center space-y-2 bg-slate-50/50">
              <span className="text-xs font-bold text-slate-800 block">CNIC Front *</span>
              {cnicFrontUrl ? (
                <div className="relative">
                  <img src={cnicFrontUrl} alt="CNIC Front" className="h-24 w-full object-cover rounded-lg border border-slate-200" />
                  <span className="text-[10px] text-emerald-700 font-bold block mt-1">✓ Captured</span>
                </div>
              ) : (
                <div className="h-24 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-xs">
                  Required
                </div>
              )}
              <button
                type="button"
                onClick={() => setActiveCameraTarget('cnic_front')}
                className="w-full py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {cnicFrontUrl ? 'Retake' : 'Capture Front'}
              </button>
            </div>

            {/* CNIC Back */}
            <div className="border border-slate-200 rounded-2xl p-4 text-center space-y-2 bg-slate-50/50">
              <span className="text-xs font-bold text-slate-800 block">CNIC Back *</span>
              {cnicBackUrl ? (
                <div className="relative">
                  <img src={cnicBackUrl} alt="CNIC Back" className="h-24 w-full object-cover rounded-lg border border-slate-200" />
                  <span className="text-[10px] text-emerald-700 font-bold block mt-1">✓ Captured</span>
                </div>
              ) : (
                <div className="h-24 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-xs">
                  Required
                </div>
              )}
              <button
                type="button"
                onClick={() => setActiveCameraTarget('cnic_back')}
                className="w-full py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {cnicBackUrl ? 'Retake' : 'Capture Back'}
              </button>
            </div>

            {/* Utility Bill Photo */}
            <div className="border border-slate-200 rounded-2xl p-4 text-center space-y-2 bg-slate-50/50">
              <span className="text-xs font-bold text-slate-800 block">Electricity / Gas Bill</span>
              {utilityBillUrl ? (
                <div className="relative">
                  <img src={utilityBillUrl} alt="Bill Photo" className="h-24 w-full object-cover rounded-lg border border-slate-200" />
                  <span className="text-[10px] text-emerald-700 font-bold block mt-1">✓ Attached</span>
                </div>
              ) : (
                <div className="h-24 rounded-lg border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-xs">
                  Optional
                </div>
              )}
              <button
                type="button"
                onClick={() => setActiveCameraTarget('bill')}
                className="w-full py-1.5 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {utilityBillUrl ? 'Retake' : 'Capture Bill'}
              </button>
            </div>
          </div>

          <div className="pt-4 flex justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="py-2.5 px-4 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              disabled={!cnicFrontUrl || !cnicBackUrl}
              className="py-2.5 px-6 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              Continue to Package
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Package Selection */}
      {step === 3 && (
        <div className="space-y-4 animate-in fade-in">
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Choose Flash Fiber Subscription Tier:
          </label>
          <div className="space-y-2.5">
            {packages.map((pkg) => {
              const isSelected = selectedPackageId === pkg.id;
              return (
                <div
                  key={pkg.id}
                  onClick={() => setSelectedPackageId(pkg.id)}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'border-[#00843D] bg-emerald-50/60 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{pkg.name}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {pkg.speed_mbps} Mbps
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{pkg.description}</p>
                  </div>
                  <div className="text-right shrink-0 pl-3">
                    <span className="text-base font-extrabold text-[#00843D] block">
                      {formatPKR(pkg.price_pkr)}
                    </span>
                    <span className="text-[10px] text-slate-400">/ month + tax</span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 flex justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="py-2.5 px-4 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(4)}
              className="py-2.5 px-6 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              Continue to Location
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Location Geotagging */}
      {step === 4 && (
        <div className="space-y-4 animate-in fade-in">
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#00843D]" />
                Customer DP Installation Geotag
              </span>
              <span className="text-[11px] font-mono text-slate-500">
                {lat.toFixed(5)}, {lng.toFixed(5)}
              </span>
            </div>

            {/* Static Leaflet Preview Box */}
            <div className="h-44 bg-slate-200 rounded-xl overflow-hidden relative flex items-center justify-center border border-slate-300">
              <div className="text-center p-4">
                <MapPin className="w-8 h-8 text-[#00843D] mx-auto animate-bounce" />
                <p className="text-xs font-bold text-slate-800 mt-1">Geotag Locked: {installationAddress}</p>
                <p className="text-[11px] text-slate-500">Area: {area} · Coordinates Captured</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Field Installation & DP Box Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. DP box DP-F7-12 is right across the lane. Optical drop cable required is approx 45 meters."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
            />
          </div>

          <div className="pt-4 flex justify-between">
            <button
              type="button"
              onClick={() => setStep(3)}
              className="py-2.5 px-4 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(5)}
              className="py-2.5 px-6 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              Review Application
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Review & Submit */}
      {step === 5 && (
        <div className="space-y-4 animate-in fade-in">
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-3">
            <h3 className="font-bold text-slate-900 border-b border-slate-200 pb-2">
              Verification Summary
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-slate-400 block text-[11px]">Customer Name</span>
                <span className="font-bold text-slate-900">{customerName}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">CNIC Number</span>
                <span className="font-mono text-slate-900">{customerCnic}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Mobile Phone</span>
                <span className="font-mono text-slate-900">{customerPhone}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Selected Package</span>
                <span className="font-bold text-[#00843D]">{selectedPkg?.name} ({formatPKR(selectedPkg?.price_pkr || 0)}/mo)</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200">
              <span className="text-slate-400 block text-[11px]">Installation Address</span>
              <span className="text-slate-800">{installationAddress}, {area}, {city}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="text-slate-500">Documents Attached:</span>
              <span className="font-semibold text-emerald-700">CNIC Front ✓ · CNIC Back ✓ {utilityBillUrl && '· Bill ✓'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-[#006B32]">
            <input
              type="checkbox"
              id="confirmOcrCheck"
              checked={ocrConfirmed}
              onChange={(e) => setOcrConfirmed(e.target.checked)}
              className="rounded text-[#00843D] focus:ring-[#00843D]"
            />
            <label htmlFor="confirmOcrCheck" className="font-semibold">
              I have physically verified the customer original CNIC and premises eligibility.
            </label>
          </div>

          <div className="pt-4 flex justify-between">
            <button
              type="button"
              onClick={() => setStep(4)}
              className="py-2.5 px-4 border border-slate-300 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={handleFinalSubmit}
              disabled={isSubmitting || !ocrConfirmed}
              className="py-3 px-8 bg-[#00843D] text-white rounded-xl text-xs font-bold hover:bg-[#006B32] transition-colors shadow-md disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? 'Submitting Application...' : 'Confirm & Dispatch Application'}
            </button>
          </div>
        </div>
      )}

      {/* In-app Camera Modal for Documents */}
      <CameraCaptureModal
        isOpen={activeCameraTarget !== null}
        onClose={() => setActiveCameraTarget(null)}
        onCapture={(res) => {
          if (activeCameraTarget === 'cnic_front') setCnicFrontUrl(res.dataUrl);
          if (activeCameraTarget === 'cnic_back') setCnicBackUrl(res.dataUrl);
          if (activeCameraTarget === 'bill') setUtilityBillUrl(res.dataUrl);
          setActiveCameraTarget(null);
        }}
        title={`Capture ${
          activeCameraTarget === 'cnic_front'
            ? 'CNIC Front Side'
            : activeCameraTarget === 'cnic_back'
            ? 'CNIC Back Side'
            : 'Utility Bill Photo'
        }`}
        guideText="Hold document flat in good lighting without glare."
      />
    </div>
  );
};
