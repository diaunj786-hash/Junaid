import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { 
  Users, 
  MapPin, 
  Battery, 
  Clock, 
  AlertTriangle, 
  Radio, 
  Layers, 
  RefreshCw 
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTracking } from '../../context/TrackingContext';
import { useData } from '../../context/DataContext';
import { formatPKT, formatPKTTimeOnly } from '../../lib/formatters';
import { WorkerLiveStatus } from '../../types';

export const LiveTeamMap: React.FC = () => {
  const { currentUser, allProfiles, teams } = useAuth();
  const { breadcrumbs, allShifts } = useTracking();
  const { visits, systemSettings, zones } = useData();

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('all');
  const [showVisits, setShowVisits] = useState(true);
  const [showBreadcrumbs, setShowBreadcrumbs] = useState(true);

  // Manager sees ONLY own team members
  const teamMembers = allProfiles.filter(
    (p) => p.role === 'salesman' && p.team_id === currentUser?.team_id
  );

  const silentThresholdMinutes = systemSettings.silent_worker_threshold_minutes || 5;

  // Compute live worker statuses
  const workerStatuses: WorkerLiveStatus[] = teamMembers.map((member) => {
    // Find active shift
    const shift = allShifts.find((s) => s.user_id === member.id && s.is_active);
    
    // Find latest location point
    const userPoints = breadcrumbs
      .filter((b) => b.user_id === member.id)
      .sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());
    
    const lastPoint = userPoints[0];

    // Today's visits
    const todayCount = visits.filter((v) => {
      const isToday = new Date(v.created_at).toDateString() === new Date().toDateString();
      return isToday && v.salesman_id === member.id;
    }).length;

    let status: 'Active' | 'Silent' | 'Offline' = 'Offline';
    let minutesSinceLastUpdate = 0;

    if (shift && lastPoint) {
      const diffMs = Date.now() - new Date(lastPoint.recorded_at).getTime();
      minutesSinceLastUpdate = Math.round(diffMs / (60 * 1000));

      if (minutesSinceLastUpdate <= silentThresholdMinutes) {
        status = 'Active';
      } else {
        status = 'Silent';
      }
    } else if (shift) {
      status = 'Silent';
    }

    return {
      profile: member,
      lastPoint,
      shift,
      status,
      minutesSinceLastUpdate,
      todayVisitsCount: todayCount,
    };
  });

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      // Default center around Islamabad F-7 or team's zone
      const map = L.map(mapContainerRef.current, {
        zoomControl: true,
      }).setView([33.7215, 73.0560], 14);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      markersLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Render Markers on Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const bounds = L.latLngBounds([]);

    // 1. Draw Team Geofence Zone Circle
    const assignedZone = zones.find((z) => z.id === currentUser?.team_id) || zones[0];
    if (assignedZone) {
      const zoneCircle = L.circle([assignedZone.center_lat, assignedZone.center_lng], {
        radius: assignedZone.radius_meters,
        color: '#00843D',
        fillColor: '#00843D',
        fillOpacity: 0.06,
        weight: 1.5,
        dashArray: '4, 4',
      }).bindPopup(`<strong>${assignedZone.name}</strong><br/>Assigned radius: ${assignedZone.radius_meters}m`);
      layer.addLayer(zoneCircle);
    }

    // 2. Draw Salesmen Pins
    workerStatuses.forEach((ws) => {
      if (selectedWorkerId !== 'all' && ws.profile.id !== selectedWorkerId) return;
      if (!ws.lastPoint) return;

      const latLng = L.latLng(ws.lastPoint.lat, ws.lastPoint.lng);
      bounds.extend(latLng);

      // Icon colors: Green for Active, Amber for Silent, Grey for Offline
      const colorHex = ws.status === 'Active' ? '#00843D' : ws.status === 'Silent' ? '#F59E0B' : '#64748B';

      const customIcon = L.divIcon({
        className: 'custom-worker-marker',
        html: `
          <div style="background-color: ${colorHex}; width: 34px; height: 34px; border-radius: 50%; border: 3px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 11px;">
            ${ws.profile.full_name.slice(0, 2).toUpperCase()}
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });

      const workerMarker = L.marker(latLng, { icon: customIcon });

      const popupContent = `
        <div style="font-family: 'Plus Jakarta Sans', sans-serif; font-size: 12px; line-height: 1.4; padding: 2px;">
          <strong style="font-size: 13px; color: #17211B;">${ws.profile.full_name}</strong>
          <div style="margin: 4px 0;">
            <span style="font-weight: 600; color: ${colorHex};">${ws.status.toUpperCase()}</span>
            ${ws.status === 'Silent' ? `<span style="color: #92400e;">(${ws.minutesSinceLastUpdate}m no pings)</span>` : ''}
          </div>
          <div>Phone: <strong>${ws.profile.phone}</strong></div>
          <div>Visits Today: <strong>${ws.todayVisitsCount}</strong></div>
          <div>Accuracy: ±${Math.round(ws.lastPoint.accuracy)}m</div>
          <div>Battery: ${ws.lastPoint.battery_level != null ? Math.round(ws.lastPoint.battery_level * 100) + '%' : 'N/A'}</div>
          <div style="color: #64748B; font-size: 11px; margin-top: 4px;">Last Ping: ${formatPKTTimeOnly(ws.lastPoint.recorded_at)}</div>
        </div>
      `;

      workerMarker.bindPopup(popupContent);
      layer.addLayer(workerMarker);

      // Draw breadcrumb trail for this worker if enabled
      if (showBreadcrumbs) {
        const userCrumbs = breadcrumbs
          .filter((b) => b.user_id === ws.profile.id)
          .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());

        if (userCrumbs.length > 1) {
          const pathCoords = userCrumbs.map((c) => [c.lat, c.lng] as [number, number]);
          const polyline = L.polyline(pathCoords, {
            color: colorHex,
            weight: 3,
            opacity: 0.7,
            dashArray: '3, 6',
          });
          layer.addLayer(polyline);
        }
      }
    });

    // 3. Draw Today's Visits Markers
    if (showVisits) {
      const teamVisits = visits.filter((v) => {
        const isToday = new Date(v.created_at).toDateString() === new Date().toDateString();
        const isSalesmanMatch = selectedWorkerId === 'all' || v.salesman_id === selectedWorkerId;
        const isTeamMatch = teamMembers.some((m) => m.id === v.salesman_id);
        return isToday && isSalesmanMatch && isTeamMatch;
      });

      teamVisits.forEach((v) => {
        const visitLatLng = L.latLng(v.lat, v.lng);
        bounds.extend(visitLatLng);

        const vColor = v.trust_label === 'Green' ? '#16A34A' : v.trust_label === 'Amber' ? '#F59E0B' : '#DC2626';

        const visitIcon = L.divIcon({
          className: 'custom-visit-marker',
          html: `
            <div style="background-color: ${vColor}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>
          `,
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        });

        const vMarker = L.marker(visitLatLng, { icon: visitIcon });
        vMarker.bindPopup(`
          <div style="font-size: 11px; font-family: sans-serif;">
            <strong>${v.reference_no}</strong> - ${v.customer_name}<br/>
            Salesman: ${v.salesman_name}<br/>
            Outcome: <strong>${v.outcome}</strong><br/>
            Trust: <span style="font-weight: bold; color: ${vColor};">${v.trust_label} (${v.trust_score})</span><br/>
            Time: ${formatPKTTimeOnly(v.created_at)}
          </div>
        `);
        layer.addLayer(vMarker);
      });
    }

    // Fit bounds if we have points
    if (bounds.isValid()) {
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  }, [workerStatuses, selectedWorkerId, showVisits, showBreadcrumbs, breadcrumbs, visits]);

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      {/* Top Map Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Live Team Map & Field Breadcrumbs</h2>
          <p className="text-xs text-slate-500">
            Real-time tracking · Silent alert threshold: {silentThresholdMinutes} minutes
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={selectedWorkerId}
            onChange={(e) => setSelectedWorkerId(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
          >
            <option value="all">All Team Members ({teamMembers.length})</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.full_name}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showVisits}
              onChange={(e) => setShowVisits(e.target.checked)}
              className="rounded text-[#00843D] focus:ring-[#00843D]"
            />
            <span>Today's Visits</span>
          </label>

          <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={showBreadcrumbs}
              onChange={(e) => setShowBreadcrumbs(e.target.checked)}
              className="rounded text-[#00843D] focus:ring-[#00843D]"
            />
            <span>Route Trails</span>
          </label>
        </div>
      </div>

      {/* Silent Workers Alert Banner */}
      {workerStatuses.some((ws) => ws.status === 'Silent') && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Attention Required:</strong>{' '}
              {workerStatuses
                .filter((ws) => ws.status === 'Silent')
                .map((ws) => `${ws.profile.full_name} (${ws.minutesSinceLastUpdate}m silence)`)
                .join(', ')}{' '}
              have stopped emitting GPS points. Call worker or verify phone battery.
            </span>
          </div>
        </div>
      )}

      {/* Split View: Map Container + Live Worker Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Leaflet Map Frame */}
        <div className="lg:col-span-3 bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative h-[560px]">
          <div ref={mapContainerRef} className="w-full h-full" />

          {/* Map Legend */}
          <div className="absolute bottom-4 left-4 z-20 bg-white/95 backdrop-blur-md p-3 rounded-xl border border-slate-200 shadow-md text-xs space-y-1.5 pointer-events-auto">
            <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wider">
              Map Legend
            </span>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="w-3 h-3 rounded-full bg-[#00843D]" />
              <span>Active Worker (&lt;{silentThresholdMinutes}m ping)</span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="w-3 h-3 rounded-full bg-[#F59E0B]" />
              <span>Silent Worker (&gt;{silentThresholdMinutes}m ping)</span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="w-3 h-3 rounded-full bg-slate-400" />
              <span>Offline (Not Clocked In)</span>
            </div>
            <div className="flex items-center gap-2 text-[11px] pt-1 border-t border-slate-100">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              <span>Verified Genuine Visit</span>
            </div>
            <div className="flex items-center gap-2 text-[11px]">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
              <span>Flagged / High-Risk Visit</span>
            </div>
          </div>
        </div>

        {/* Worker Roster Side Card */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200 space-y-3 h-[560px] overflow-y-auto">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Team Roster ({workerStatuses.length})
            </h3>
            <span className="text-xs font-bold text-[#00843D]">
              {workerStatuses.filter((ws) => ws.status === 'Active').length} Active
            </span>
          </div>

          <div className="space-y-2.5">
            {workerStatuses.map((ws) => {
              const isSelected = selectedWorkerId === ws.profile.id;
              return (
                <div
                  key={ws.profile.id}
                  onClick={() => setSelectedWorkerId(isSelected ? 'all' : ws.profile.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-[#00843D] bg-emerald-50/50'
                      : ws.status === 'Silent'
                      ? 'border-amber-300 bg-amber-50/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{ws.profile.full_name}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        ws.status === 'Active'
                          ? 'bg-emerald-100 text-[#006B32]'
                          : ws.status === 'Silent'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {ws.status}
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-500 font-mono mt-0.5">{ws.profile.phone}</p>

                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{ws.todayVisitsCount} visits today</span>
                    <span>
                      {ws.lastPoint ? formatPKTTimeOnly(ws.lastPoint.recorded_at) : 'No fix'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
