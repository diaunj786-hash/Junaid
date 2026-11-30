import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { clearLocalShift, getLocalShift, saveLocalShift } from '../lib/idb';
import { calculateDistanceMeters } from '../lib/fraudEngine';
import { INITIAL_LOCATION_POINTS, INITIAL_SHIFTS } from '../lib/mockData';
import { LocationPoint, Shift } from '../types';
import { useAuth } from './AuthContext';

interface TrackingContextType {
  activeShift: Shift | null;
  isClockedIn: boolean;
  isTracking: boolean;
  gpsPermission: 'granted' | 'prompt' | 'denied' | 'unknown';
  lastLocation: LocationPoint | null;
  lastSentAt: string | null;
  gpsError: string | null;
  batteryInfo: { level: number | null; charging: boolean };
  breadcrumbs: LocationPoint[];
  allShifts: Shift[];
  clockIn: (isAuto?: boolean) => Promise<{ success: boolean; error?: string }>;
  clockOut: (isAuto?: boolean) => Promise<{ success: boolean; error?: string }>;
  refreshLocationManually: () => Promise<LocationPoint | null>;
  // Auto Clock In / Out (9:00 AM - 10:00 PM Shift)
  isAutoShiftEnabled: boolean;
  setIsAutoShiftEnabled: (enabled: boolean) => void;
  isInShiftWindow: boolean;
  shiftWindowDescription: string;
  autoClockNotification: string | null;
  dismissAutoClockNotification: () => void;
  simulatedShiftHour: number | null;
  setSimulatedShiftHour: (hour: number | null) => void;
}

const TrackingContext = createContext<TrackingContextType | undefined>(undefined);

export const TrackingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, isDemoMode, addAuditLog } = useAuth();
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [gpsPermission, setGpsPermission] = useState<'granted' | 'prompt' | 'denied' | 'unknown'>('unknown');
  const [lastLocation, setLastLocation] = useState<LocationPoint | null>(null);
  const [lastSentAt, setLastSentAt] = useState<string | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [batteryInfo, setBatteryInfo] = useState<{ level: number | null; charging: boolean }>({
    level: null,
    charging: false,
  });

  const [breadcrumbs, setBreadcrumbs] = useState<LocationPoint[]>(() => {
    const saved = localStorage.getItem('ptcl_breadcrumbs_db');
    return saved ? JSON.parse(saved) : INITIAL_LOCATION_POINTS;
  });

  const [allShifts, setAllShifts] = useState<Shift[]>(() => {
    const saved = localStorage.getItem('ptcl_shifts_db');
    return saved ? JSON.parse(saved) : INITIAL_SHIFTS;
  });

  // Auto Shift Clock In / Out (9:00 AM – 10:00 PM)
  const [isAutoShiftEnabled, setIsAutoShiftEnabledState] = useState<boolean>(() => {
    const saved = localStorage.getItem('ptcl_auto_shift_clock');
    return saved !== null ? saved === 'true' : true;
  });
  const [autoClockNotification, setAutoClockNotification] = useState<string | null>(null);
  const [simulatedShiftHour, setSimulatedShiftHour] = useState<number | null>(null);
  const [isInShiftWindow, setIsInShiftWindow] = useState<boolean>(true);

  const setIsAutoShiftEnabled = (enabled: boolean) => {
    setIsAutoShiftEnabledState(enabled);
    localStorage.setItem('ptcl_auto_shift_clock', String(enabled));
  };

  const shiftWindowDescription = '9:00 AM – 10:00 PM PKT';

  const watchIdRef = useRef<number | null>(null);
  const intervalIdRef = useRef<any>(null);

  // Sync breadcrumbs & shifts to storage
  useEffect(() => {
    localStorage.setItem('ptcl_breadcrumbs_db', JSON.stringify(breadcrumbs));
  }, [breadcrumbs]);

  useEffect(() => {
    localStorage.setItem('ptcl_shifts_db', JSON.stringify(allShifts));
  }, [allShifts]);

  // Load shift from IndexedDB on startup
  useEffect(() => {
    async function initShift() {
      if (currentUser?.role === 'salesman') {
        const local = await getLocalShift();
        if (local && local.user_id === currentUser.id && local.is_active) {
          setActiveShift(local);
        } else {
          // Check in allShifts for this user
          const existing = allShifts.find((s) => s.user_id === currentUser.id && s.is_active);
          if (existing) {
            setActiveShift(existing);
          }
        }
      } else {
        setActiveShift(null);
      }
    }
    initShift();
  }, [currentUser]);

  // Check battery status if supported
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      (navigator as any)
        .getBattery()
        .then((battery: any) => {
          setBatteryInfo({
            level: battery.level,
            charging: battery.charging,
          });

          const updateBattery = () => {
            setBatteryInfo({
              level: battery.level,
              charging: battery.charging,
            });
          };

          battery.addEventListener('levelchange', updateBattery);
          battery.addEventListener('chargingchange', updateBattery);
        })
        .catch(() => {
          // Not critical
        });
    }

    // Check GPS permission state
    if (navigator?.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' as PermissionName })
        .then((res) => {
          setGpsPermission(res.state as any);
          res.onchange = () => setGpsPermission(res.state as any);
        })
        .catch(() => {});
    }
  }, []);

  // Real GPS Capture Helper
  const getDeviceCoordinates = (): Promise<GeolocationPosition> => {
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        reject(new Error('Geolocation is not supported by your browser.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsPermission('granted');
          setGpsError(null);
          resolve(pos);
        },
        (err) => {
          let msg = 'Failed to obtain GPS fix.';
          if (err.code === err.PERMISSION_DENIED) {
            msg = 'GPS Permission Denied. Please enable location permissions in browser settings.';
            setGpsPermission('denied');
          } else if (err.code === err.POSITION_UNAVAILABLE) {
            msg = 'GPS Signal Unavailable. Ensure Device Location / GPS is turned ON.';
          } else if (err.code === err.TIMEOUT) {
            msg = 'GPS Satellite Lock Timed Out.';
          }
          setGpsError(msg);
          reject(new Error(msg));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 10000,
        }
      );
    });
  };

  // Helper to get minutes from midnight in Asia/Karachi (09:00 = 540, 22:00 = 1320)
  const getShiftMinutes = (simHour: number | null): number => {
    if (simHour !== null) {
      return simHour * 60;
    }
    const now = new Date();
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Karachi',
        hour: 'numeric',
        minute: 'numeric',
        hour12: false,
      }).formatToParts(now);
      const hour = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10);
      const minute = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
      return hour * 60 + minute;
    } catch {
      return now.getHours() * 60 + now.getMinutes();
    }
  };

  // Clock In Action (supports manual or auto-shift trigger)
  const clockIn = async (isAuto = false): Promise<{ success: boolean; error?: string }> => {
    if (!currentUser) return { success: false, error: 'User not authenticated' };

    try {
      let lat = 33.7215;
      let lng = 73.0560;
      let accuracy = 10;
      let isMocked = false;

      try {
        const pos = await getDeviceCoordinates();
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        accuracy = pos.coords.accuracy;
        isMocked = Boolean((pos.coords as any).mocked);
      } catch (err: any) {
        if (!isDemoMode) {
          return { success: false, error: err.message || 'GPS location is required to Clock In.' };
        }
        // In demo mode with denied GPS, use default Islamabad field HQ coordinates
        setGpsError('GPS simulated for Islamabad Sector F-7 territory (Demo mode).');
      }

      const newShift: Shift = {
        id: 'shift-' + Date.now(),
        user_id: currentUser.id,
        team_id: currentUser.team_id,
        clock_in_at: new Date().toISOString(),
        clock_in_lat: lat,
        clock_in_lng: lng,
        clock_in_accuracy: accuracy,
        is_active: true,
        distance_meters: 0,
      };

      const firstPoint: LocationPoint = {
        id: 'pt-' + Date.now(),
        shift_id: newShift.id,
        user_id: currentUser.id,
        userName: currentUser.full_name,
        lat,
        lng,
        accuracy,
        battery_level: batteryInfo.level,
        is_charging: batteryInfo.charging,
        is_mocked: isMocked,
        speed: 0,
        recorded_at: newShift.clock_in_at,
      };

      setActiveShift(newShift);
      setLastLocation(firstPoint);
      setLastSentAt(newShift.clock_in_at);
      setBreadcrumbs((prev) => [firstPoint, ...prev]);
      setAllShifts((prev) => [newShift, ...prev]);
      await saveLocalShift(newShift);

      addAuditLog(isAuto ? 'AUTO_SHIFT_CLOCK_IN' : 'SHIFT_CLOCK_IN', 'shift', newShift.id, {
        lat,
        lng,
        accuracy,
        isAuto,
        shiftWindow: '9:00 AM – 10:00 PM',
        time: newShift.clock_in_at,
      });

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Error clocking in' };
    }
  };

  // Clock Out Action (supports manual or auto-shift trigger)
  const clockOut = async (isAuto = false): Promise<{ success: boolean; error?: string }> => {
    if (!activeShift) return { success: false, error: 'No active shift found.' };

    try {
      let lat = activeShift.clock_in_lat;
      let lng = activeShift.clock_in_lng;
      let accuracy = 10;

      try {
        const pos = await getDeviceCoordinates();
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
        accuracy = pos.coords.accuracy;
      } catch (e) {
        // Fallback to last known position
        if (lastLocation) {
          lat = lastLocation.lat;
          lng = lastLocation.lng;
        }
      }

      const updatedShift: Shift = {
        ...activeShift,
        clock_out_at: new Date().toISOString(),
        clock_out_lat: lat,
        clock_out_lng: lng,
        clock_out_accuracy: accuracy,
        is_active: false,
      };

      // Stop tracking
      if (watchIdRef.current !== null) {
        navigator.geolocation?.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (intervalIdRef.current !== null) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }

      setActiveShift(null);
      setAllShifts((prev) => prev.map((s) => (s.id === updatedShift.id ? updatedShift : s)));
      await clearLocalShift();

      addAuditLog(isAuto ? 'AUTO_SHIFT_CLOCK_OUT' : 'SHIFT_CLOCK_OUT', 'shift', updatedShift.id, {
        distance_meters: updatedShift.distance_meters,
        isAuto,
        shiftWindow: '9:00 AM – 10:00 PM',
        time: updatedShift.clock_out_at,
      });

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message || 'Error clocking out' };
    }
  };

  // Automatic Clock On (at 9:00 AM) and Off (at 10:00 PM) Monitoring Loop
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'salesman' || !isAutoShiftEnabled) {
      return;
    }

    const evaluateShiftSchedule = async () => {
      // 9:00 AM = 540 min, 10:00 PM = 1320 min
      const currentMins = getShiftMinutes(simulatedShiftHour);
      const inShift = currentMins >= 540 && currentMins < 1320;
      setIsInShiftWindow(inShift);

      // Auto Clock ON at or after 9:00 AM (if not already clocked in)
      if (inShift && (!activeShift || !activeShift.is_active)) {
        console.log('[AutoShift] In shift window (9:00 AM – 10:00 PM) -> Auto clocking on');
        const res = await clockIn(true);
        if (res.success) {
          setAutoClockNotification('Auto Shift: Clocked In automatically (9:00 AM – 10:00 PM shift active). Live GPS tracking started.');
        }
      }
      // Auto Clock OFF at or after 10:00 PM (if currently clocked in)
      else if (!inShift && activeShift && activeShift.is_active) {
        console.log('[AutoShift] Shift window ended at 10:00 PM -> Auto clocking off');
        const res = await clockOut(true);
        if (res.success) {
          setAutoClockNotification('Auto Shift: Clocked Out automatically (Shift concluded at 10:00 PM). GPS tracking stopped.');
        }
      }
    };

    // Check immediately on shift state or simulation change
    evaluateShiftSchedule();

    // Check periodically every 15 seconds
    const interval = setInterval(evaluateShiftSchedule, 15000);
    return () => clearInterval(interval);
  }, [
    currentUser?.id,
    currentUser?.role,
    isAutoShiftEnabled,
    activeShift?.id,
    activeShift?.is_active,
    simulatedShiftHour,
  ]);

  // Dispatch single breadcrumb point
  const recordPoint = (pos: GeolocationPosition) => {
    if (!activeShift || !currentUser) return;

    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;
    const accuracy = pos.coords.accuracy;
    const isMocked = Boolean((pos.coords as any).mocked);
    const speed = pos.coords.speed;
    const heading = pos.coords.heading;
    const recordedAt = new Date().toISOString();

    // Incremental distance calculation
    let incrementalMeters = 0;
    if (lastLocation) {
      incrementalMeters = calculateDistanceMeters(lastLocation.lat, lastLocation.lng, lat, lng);
    }

    const newPoint: LocationPoint = {
      id: 'pt-' + Date.now(),
      shift_id: activeShift.id,
      user_id: currentUser.id,
      userName: currentUser.full_name,
      lat,
      lng,
      accuracy,
      battery_level: batteryInfo.level,
      is_charging: batteryInfo.charging,
      is_mocked: isMocked,
      speed,
      heading,
      recorded_at: recordedAt,
    };

    setLastLocation(newPoint);
    setLastSentAt(recordedAt);
    setBreadcrumbs((prev) => [newPoint, ...prev]);

    // Update distance in active shift if moved realistically (>5m and <500m per ping)
    if (incrementalMeters >= 5 && incrementalMeters <= 500) {
      setActiveShift((prev) => {
        if (!prev) return null;
        const updated = {
          ...prev,
          distance_meters: Math.round(prev.distance_meters + incrementalMeters),
        };
        saveLocalShift(updated);
        return updated;
      });
    }
  };

  // Periodic breadcrumb tracking loop while clocked in (every 45 seconds)
  useEffect(() => {
    if (!activeShift || currentUser?.role !== 'salesman') {
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
      return;
    }

    const sendPeriodicPing = () => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => recordPoint(pos),
          (err) => {
            console.warn('Background ping missed:', err.message);
            setGpsError(err.message);
          },
          { enableHighAccuracy: true, timeout: 12000, maximumAge: 5000 }
        );
      }
    };

    // Run first ping after 10s then every 45s
    const timer = setTimeout(sendPeriodicPing, 10000);
    intervalIdRef.current = setInterval(sendPeriodicPing, 45000);

    return () => {
      clearTimeout(timer);
      if (intervalIdRef.current) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
    };
  }, [activeShift?.id, currentUser?.id]);

  const refreshLocationManually = async (): Promise<LocationPoint | null> => {
    try {
      const pos = await getDeviceCoordinates();
      recordPoint(pos);
      return lastLocation;
    } catch {
      return null;
    }
  };

  return (
    <TrackingContext.Provider
      value={{
        activeShift,
        isClockedIn: Boolean(activeShift?.is_active),
        isTracking: Boolean(activeShift?.is_active),
        gpsPermission,
        lastLocation,
        lastSentAt,
        gpsError,
        batteryInfo,
        breadcrumbs,
        allShifts,
        clockIn,
        clockOut,
        refreshLocationManually,
        isAutoShiftEnabled,
        setIsAutoShiftEnabled,
        isInShiftWindow,
        shiftWindowDescription,
        autoClockNotification,
        dismissAutoClockNotification: () => setAutoClockNotification(null),
        simulatedShiftHour,
        setSimulatedShiftHour,
      }}
    >
      {children}
    </TrackingContext.Provider>
  );
};

export const useTracking = () => {
  const context = useContext(TrackingContext);
  if (!context) {
    throw new Error('useTracking must be used within a TrackingProvider');
  }
  return context;
};
