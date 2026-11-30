import React, { useState } from 'react';
import { Package, Plus, Trash2, Edit2, CheckCircle2, X } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { formatPKR } from '../../lib/formatters';
import { PackageItem } from '../../types';

export const PackageManagement: React.FC = () => {
  const { packages, savePackage, deletePackage } = useData();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState<PackageItem | null>(null);

  const [name, setName] = useState('');
  const [serviceType, setServiceType] = useState<'Flash Fiber' | 'Internet' | 'Telephone' | 'Other'>('Flash Fiber');
  const [speedMbps, setSpeedMbps] = useState('50');
  const [pricePkr, setPricePkr] = useState('3499');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);

  const handleOpenCreate = () => {
    setEditingPkg(null);
    setName('');
    setServiceType('Flash Fiber');
    setSpeedMbps('50');
    setPricePkr('3499');
    setDescription('');
    setIsActive(true);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (pkg: PackageItem) => {
    setEditingPkg(pkg);
    setName(pkg.name);
    setServiceType(pkg.service_type);
    setSpeedMbps(pkg.speed_mbps.toString());
    setPricePkr(pkg.price_pkr.toString());
    setDescription(pkg.description);
    setIsActive(pkg.is_active);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await savePackage({
      id: editingPkg ? editingPkg.id : 'pkg-' + Date.now(),
      name: name.trim(),
      service_type: serviceType,
      speed_mbps: parseInt(speedMbps, 10) || 50,
      price_pkr: parseInt(pricePkr, 10) || 3499,
      description: description.trim(),
      is_active: isActive,
    });

    setIsModalOpen(false);
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">PTCL Product & Package Catalog</h2>
          <p className="text-xs text-slate-500">
            Broadband tariffs, Flash Fiber speeds, and active bundles displayed on application forms
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-3.5 py-2 text-xs font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Package
        </button>
      </div>

      {/* Package Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {packages.map((pkg) => (
          <div key={pkg.id} className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-[#006B32]">
                  {pkg.service_type}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${pkg.is_active ? 'bg-emerald-100 text-[#006B32]' : 'bg-slate-100 text-slate-500'}`}>
                  {pkg.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <h3 className="font-bold text-sm text-slate-900">{pkg.name}</h3>
              <p className="text-xs text-slate-500">{pkg.description}</p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-base font-black text-[#00843D] block">
                  {formatPKR(pkg.price_pkr)}
                </span>
                <span className="text-[10px] text-slate-400">{pkg.speed_mbps} Mbps Bandwidth</span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleOpenEdit(pkg)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
                  title="Edit Package"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deletePackage(pkg.id)}
                  className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-50 rounded-lg"
                  title="Delete Package"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h3 className="text-base font-bold text-slate-900">
              {editingPkg ? 'Edit Package' : 'New Broadband Package'}
            </h3>

            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Package Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. PTCL Flash Fiber Fast 50 Mbps"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Service Type *</label>
                  <select
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                  >
                    <option value="Flash Fiber">Flash Fiber</option>
                    <option value="Internet">Internet (VDSL)</option>
                    <option value="Telephone">Telephone</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Speed (Mbps) *</label>
                  <input
                    type="number"
                    required
                    value={speedMbps}
                    onChange={(e) => setSpeedMbps(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Monthly Price (PKR) *</label>
                <input
                  type="number"
                  required
                  value={pricePkr}
                  onChange={(e) => setPricePkr(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Symmetrical optical fiber with optical router and voice line..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="activePkgCheck"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="rounded text-[#00843D] focus:ring-[#00843D]"
                />
                <label htmlFor="activePkgCheck" className="font-semibold text-slate-800">
                  Active (Display on customer verification order form)
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl"
                >
                  Save Package
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
