import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Play, Pause, RotateCcw, AlertTriangle, Clock, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTracking } from '../../context/TrackingContext';
import { formatDistance, formatPKT, formatPKTTimeOnly } from '../../lib/formatters';
import { calculateDistanceMeters } from '../../lib/fraudEngine';

export const LocationRouteReplay: React.FC = () => {
  const { currentUser, allProfiles } = useAuth();
  const { breadcrumbs } = useTracking();

  const teamMembers = allProfiles.filter(
    (p) => p.role === 'salesman' && p.team_id === currentUser?.team_id
  );

  const [selectedWorkerId, setSelectedWorkerId] = useState<string>(teamMembers[0]?.id || '');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const pathLayerRef = useRef<L.LayerGroup | null>(null);
  const activeMarkerRef = useRef<L.Marker | null>(null);

  // Filter breadcrumbs for selected worker, sorted chronologically
  const workerPoints = breadcrumbs
    .filter((b) => b.user_id === selectedWorkerId)
    .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([33.7215, 73.0560], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      pathLayerRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update Path & Detect Gaps (> 15 minutes or > 800 meters between consecutive pings)
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = pathLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (workerPoints.length === 0) return;

    const bounds = L.latLngBounds([]);

    // Draw full trail with segments; highlight gap jumps in red
    for (let i = 0; i < workerPoints.length - 1; i++) {
      const p1 = workerPoints[i];
      const p2 = workerPoints[i + 1];
      const timeDiffMinutes = (new Date(p2.recorded_at).getTime() - new Date(p1.recorded_at).getTime()) / (60 * 1000);
      const distMeters = calculateDistanceMeters(p1.lat, p1.lng, p2.lat, p2.lng);

      const isGap = timeDiffMinutes > 15 || distMeters > 900;

      const segment = L.polyline(
        [
          [p1.lat, p1.lng],
          [p2.lat, p2.lng],
        ],
        {
          color: isGap ? '#DC2626' : '#00843D',
          weight: isGap ? 4 : 3,
          dashArray: isGap ? '4, 8' : undefined,
          opacity: 0.8,
        }
      ).bindPopup(
        isGap
          ? `<strong style="color:red">GAP DETECTED:</strong> ${Math.round(timeDiffMinutes)}m silence (${Math.round(distMeters)}m distance jump)`
          : `Point ${i + 1} to ${i + 2}`
      );

      layer.addLayer(segment);
      bounds.extend([p1.lat, p1.lng]);
    }

    if (workerPoints.length > 0) {
      bounds.extend([workerPoints[workerPoints.length - 1].lat, workerPoints[workerPoints.length - 1].lng]);
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [40, 40] });
      }
    }
  }, [workerPoints]);

  // Position animated marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = pathLayerRef.current;
    if (!map || !layer) return;

    if (workerPoints.length === 0 || currentIndex >= workerPoints.length) {
      if (activeMarkerRef.current) {
        layer.removeLayer(activeMarkerRef.current);
        activeMarkerRef.current = null;
      }
      return;
    }

    const currentPoint = workerPoints[currentIndex];
    const latLng = L.latLng(currentPoint.lat, currentPoint.lng);

    if (!activeMarkerRef.current) {
      const icon = L.divIcon({
        className: 'replay-active-marker',
        html: `
          <div style="background-color: #00843D; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 12px rgba(0,132,61,0.8);"></div>
        `,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });
      activeMarkerRef.current = L.marker(latLng, { icon }).addTo(layer);
    } else {
      activeMarkerRef.current.setLatLng(latLng);
    }
  }, [currentIndex, workerPoints]);

  // Animation Play loop
  useEffect(() => {
    if (!isPlaying) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev >= workerPoints.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 1500);

    return () => clearInterval(timer);
  }, [isPlaying, workerPoints.length]);

  const activePoint = workerPoints[currentIndex];

  return (
    <div className="space-y-4 max-w-7xl mx-auto">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Shift Route Replay & Telemetry Gaps</h2>
          <p className="text-xs text-slate-500">
            Playback chronological breadcrumbs · Red dashed lines indicate GPS silence &gt; 15 mins
          </p>
        </div>

        <select
          value={selectedWorkerId}
          onChange={(e) => {
            setSelectedWorkerId(e.target.value);
            setCurrentIndex(0);
            setIsPlaying(false);
          }}
          className="px-3 py-1.5 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-1 focus:ring-[#00843D]"
        >
          {teamMembers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.full_name}
            </option>
          ))}
        </select>
      </div>

      {/* Map Viewport with Floating Replay Toolbar */}
      <div className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative h-[500px]">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Floating Playback Controls Bar */}
        <div className="absolute bottom-4 left-4 right-4 z-20 bg-white/95 backdrop-blur-md p-3.5 rounded-2xl border border-slate-200 shadow-xl space-y-2 pointer-events-auto max-w-xl mx-auto">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-900">
              Point {workerPoints.length > 0 ? currentIndex + 1 : 0} of {workerPoints.length}
            </span>
            <span className="font-mono text-slate-600">
              {activePoint ? formatPKT(activePoint.recorded_at, true) : 'No Points Available'}
            </span>
          </div>

          {/* Timeline Slider */}
          <input
            type="range"
            min={0}
            max={Math.max(0, workerPoints.length - 1)}
            value={currentIndex}
            onChange={(e) => {
              setCurrentIndex(Number(e.target.value));
              setIsPlaying(false);
            }}
            disabled={workerPoints.length === 0}
            className="w-full accent-[#00843D] cursor-pointer"
          />

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                disabled={workerPoints.length === 0}
                className="py-1 px-3 bg-[#00843D] text-white rounded-lg text-xs font-bold hover:bg-[#006B32] transition-colors flex items-center gap-1 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isPlaying ? 'Pause' : 'Play Trail'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCurrentIndex(0);
                  setIsPlaying(false);
                }}
                disabled={workerPoints.length === 0}
                className="p-1.5 text-slate-600 hover:text-slate-900 border border-slate-300 rounded-lg transition-colors cursor-pointer"
                title="Restart Route"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {activePoint && (
              <div className="text-[11px] text-slate-500 font-medium">
                Speed: {activePoint.speed ? `${(activePoint.speed * 3.6).toFixed(1)} km/h` : '0 km/h'} · Accuracy: ±{Math.round(activePoint.accuracy)}m
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
