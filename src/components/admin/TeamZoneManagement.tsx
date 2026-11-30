import React, { useState } from 'react';
import { MapPin, Users, Plus, Trash2, Edit2, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { Team, Zone } from '../../types';

export const TeamZoneManagement: React.FC = () => {
  const { teams } = useAuth();
  const { zones, saveZone, deleteZone } = useData();

  const [isZoneModalOpen, setIsZoneModalOpen] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);

  const [zoneName, setZoneName] = useState('');
  const [zoneCity, setZoneCity] = useState('Islamabad');
  const [centerLat, setCenterLat] = useState('33.7215');
  const [centerLng, setCenterLng] = useState('73.0560');
  const [radiusMeters, setRadiusMeters] = useState('5000');

  const handleOpenCreate = () => {
    setEditingZone(null);
    setZoneName('');
    setZoneCity('Islamabad');
    setCenterLat('33.7215');
    setCenterLng('73.0560');
    setRadiusMeters('5000');
    setIsZoneModalOpen(true);
  };

  const handleOpenEdit = (zone: Zone) => {
    setEditingZone(zone);
    setZoneName(zone.name);
    setZoneCity(zone.city);
    setCenterLat(zone.center_lat.toString());
    setCenterLng(zone.center_lng.toString());
    setRadiusMeters(zone.radius_meters.toString());
    setIsZoneModalOpen(true);
  };

  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim()) return;

    await saveZone({
      id: editingZone ? editingZone.id : 'zone-' + Date.now(),
      name: zoneName.trim(),
      city: zoneCity.trim(),
      center_lat: parseFloat(centerLat) || 33.7215,
      center_lng: parseFloat(centerLng) || 73.0560,
      radius_meters: parseInt(radiusMeters, 10) || 5000,
    });

    setIsZoneModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Field Teams & Geofence Zones</h2>
          <p className="text-xs text-slate-500">
            Define operational territories, territory boundary centers, and geofence radii
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="px-3.5 py-2 text-xs font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Add Geofence Zone
        </button>
      </div>

      {/* Grid of Zones */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {zones.map((zone) => {
          const assignedTeams = teams.filter((t) => t.zone_id === zone.id);
          return (
            <div key={zone.id} className="bg-white rounded-2xl p-5 border border-slate-200 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">
                    {zone.city}
                  </span>
                  <h3 className="font-bold text-sm text-slate-900 mt-1">{zone.name}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => handleOpenEdit(zone)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
                    title="Edit Zone"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteZone(zone.id)}
                    className="p-1.5 text-red-400 hover:text-red-700 hover:bg-red-50 rounded-lg"
                    title="Delete Zone"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-3 text-xs space-y-1 text-slate-600">
                <p>
                  <strong>Center GPS:</strong> {zone.center_lat.toFixed(4)}, {zone.center_lng.toFixed(4)}
                </p>
                <p>
                  <strong>Geofence Radius:</strong> {(zone.radius_meters / 1000).toFixed(1)} km ({zone.radius_meters}m)
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 text-xs">
                <span className="text-slate-400 block text-[11px] font-semibold">Assigned Sales Teams:</span>
                {assignedTeams.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {assignedTeams.map((t) => (
                      <span key={t.id} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium">
                        {t.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-400 text-[11px] mt-1">No teams linked</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Zone Edit/Create Modal */}
      {isZoneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              {editingZone ? 'Edit Geofence Zone' : 'Create New Geofence Zone'}
            </h3>

            <form onSubmit={handleSaveZone} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Zone Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Islamabad Sector F-7 / F-8"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">City *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Islamabad"
                  value={zoneCity}
                  onChange={(e) => setZoneCity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Center Latitude *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={centerLat}
                    onChange={(e) => setCenterLat(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Center Longitude *</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={centerLng}
                    onChange={(e) => setCenterLng(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Radius (in meters) *</label>
                <input
                  type="number"
                  required
                  value={radiusMeters}
                  onChange={(e) => setRadiusMeters(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#00843D]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsZoneModalOpen(false)}
                  className="flex-1 py-2 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 font-bold text-white bg-[#00843D] hover:bg-[#006B32] rounded-xl"
                >
                  Save Zone
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
