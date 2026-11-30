import { FraudReason, LocationPoint, TrustLevel, Visit, Zone } from '../types';
import { calculateHammingDistance } from './dhash';

export interface FraudEvaluationInput {
  visitLat: number;
  visitLng: number;
  visitAccuracy: number;
  isMocked: boolean;
  photoHash: string;
  hasPhoto: boolean;
  customerPhone: string;
  salesmanId: string;
  visitTimestamp?: string;
  previousVisits: Visit[];
  salesmanBreadcrumbs: LocationPoint[];
  assignedZone?: Zone;
  aiHint?: string;
}

export interface FraudEvaluationResult {
  trustScore: number; // 0 to 100
  trustLabel: TrustLevel; // Green, Amber, Red
  reasons: FraudReason[];
}

/**
 * Calculates Haversine distance in meters between two coordinates
 */
export function calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth radius in meters
  const phi1 = (lat1 * Math.PI) / 180;
  const phi2 = (lat2 * Math.PI) / 180;
  const deltaPhi = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLambda = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
    Math.cos(phi1) * Math.cos(phi2) * Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Evaluates a field visit against anti-fraud rules
 */
export function evaluateVisitTrust(input: FraudEvaluationInput): FraudEvaluationResult {
  const reasons: FraudReason[] = [];
  let score = 0;
  const now = input.visitTimestamp ? new Date(input.visitTimestamp).getTime() : Date.now();

  // 1. Missing Photo or Mock Location or Poor GPS Accuracy
  if (!input.hasPhoto || !input.photoHash || input.photoHash === '0000000000000000') {
    score += 45;
    reasons.push({
      code: 'MISSING_PHOTO',
      title: 'Missing Visit Verification Photo',
      description: 'Visit record was submitted without capturing a live customer premises photo.',
      points: 45,
    });
  }

  if (input.isMocked) {
    score += 45;
    reasons.push({
      code: 'MOCK_GPS_DETECTED',
      title: 'Mock Location Flag Detected',
      description: 'The operating system indicated location was provided by a fake/mock GPS app.',
      points: 45,
    });
  }

  if (input.visitAccuracy > 100) {
    score += 25;
    reasons.push({
      code: 'POOR_GPS_ACCURACY',
      title: 'Inadequate GPS Accuracy',
      description: `GPS accuracy reported was ${Math.round(input.visitAccuracy)}m (threshold is <= 100m).`,
      points: 25,
    });
  }

  // 2. Duplicate or Similar Photo (dHash <= 5 bits difference)
  if (input.photoHash && input.photoHash !== '0000000000000000') {
    let duplicateFound: Visit | null = null;
    let minHamming = 64;

    for (const prev of input.previousVisits) {
      if (prev.photo_hash && prev.photo_hash !== '0000000000000000') {
        const dist = calculateHammingDistance(input.photoHash, prev.photo_hash);
        if (dist <= 5) {
          duplicateFound = prev;
          minHamming = dist;
          break;
        }
      }
    }

    if (duplicateFound) {
      score += 45;
      reasons.push({
        code: 'DUPLICATE_PHOTO_HASH',
        title: 'Duplicate Photo Fingerprint Detected',
        description: `Photo dHash matched earlier visit ${duplicateFound.reference_no} (${minHamming} bits difference). Probable recycled picture.`,
        points: 45,
      });
    }
  }

  // 3. Location Trail Check (Is visit close to breadcrumbs recorded near this time?)
  if (input.salesmanBreadcrumbs && input.salesmanBreadcrumbs.length > 0) {
    // Find breadcrumbs within +/- 20 minutes of visit
    const recentCrumbs = input.salesmanBreadcrumbs.filter((pt) => {
      const ptTime = new Date(pt.recorded_at).getTime();
      return Math.abs(now - ptTime) <= 20 * 60 * 1000;
    });

    if (recentCrumbs.length === 0) {
      score += 25;
      reasons.push({
        code: 'NO_RECENT_BREADCRUMBS',
        title: 'No Active Breadcrumbs Near Visit Time',
        description: 'Salesman device recorded no background GPS location pings within 20 minutes of visit.',
        points: 25,
      });
    } else {
      // Find closest breadcrumb
      let minDistanceToTrail = Infinity;
      for (const pt of recentCrumbs) {
        const d = calculateDistanceMeters(input.visitLat, input.visitLng, pt.lat, pt.lng);
        if (d < minDistanceToTrail) {
          minDistanceToTrail = d;
        }
      }

      if (minDistanceToTrail > 350) {
        score += 30;
        reasons.push({
          code: 'OUT_OF_TRAIL',
          title: 'Visit Far From Salesman GPS Trail',
          description: `Visit coordinate is ${Math.round(minDistanceToTrail)}m away from closest breadcrumb during the shift.`,
          points: 30,
        });
      }
    }
  }

  // 4. Assigned Zone Check
  if (input.assignedZone) {
    const distFromZoneCenter = calculateDistanceMeters(
      input.visitLat,
      input.visitLng,
      input.assignedZone.center_lat,
      input.assignedZone.center_lng
    );
    if (distFromZoneCenter > input.assignedZone.radius_meters) {
      score += 20;
      reasons.push({
        code: 'OUTSIDE_ASSIGNED_ZONE',
        title: 'Visit Outside Assigned Territory',
        description: `Visit location is ${Math.round(distFromZoneCenter - input.assignedZone.radius_meters)}m outside ${input.assignedZone.name} radius.`,
        points: 20,
      });
    }
  }

  // 5. Impossible Travel Speed Between Consecutive Visits
  const recentSalesmanVisits = input.previousVisits
    .filter((v) => v.salesman_id === input.salesmanId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  if (recentSalesmanVisits.length > 0) {
    const lastVisit = recentSalesmanVisits[0];
    const timeDeltaHours = (now - new Date(lastVisit.created_at).getTime()) / (1000 * 3600);
    if (timeDeltaHours > 0 && timeDeltaHours < 2) {
      const distMeters = calculateDistanceMeters(input.visitLat, input.visitLng, lastVisit.lat, lastVisit.lng);
      const speedKmH = distMeters / 1000 / timeDeltaHours;
      if (speedKmH > 65) {
        score += 35;
        reasons.push({
          code: 'IMPOSSIBLE_SPEED',
          title: 'Suspicious Travel Velocity',
          description: `Speed calculated between consecutive visits was ${Math.round(speedKmH)} km/h across ${Math.round(distMeters)}m in ${Math.round(timeDeltaHours * 60)} minutes.`,
          points: 35,
        });
      }
    }
  }

  // 6. Repeated Phone within 24 hours
  const normalizedPhone = input.customerPhone.replace(/\D/g, '');
  if (normalizedPhone) {
    const twentyFourHoursAgo = now - 24 * 3600 * 1000;
    const samePhoneRecent = input.previousVisits.find((v) => {
      const vTime = new Date(v.created_at).getTime();
      return vTime >= twentyFourHoursAgo && v.customer_phone.replace(/\D/g, '') === normalizedPhone;
    });

    if (samePhoneRecent) {
      score += 20;
      reasons.push({
        code: 'REPEATED_PHONE_24H',
        title: 'Repeated Phone Number within 24 Hours',
        description: `Customer phone was logged previously in visit ${samePhoneRecent.reference_no} within the last day.`,
        points: 20,
      });
    }
  }

  // Cap score at 100
  const finalScore = Math.min(100, Math.max(0, score));

  // Determine trust label: Green < 30, Amber 30 to 59, Red 60+
  let trustLabel: TrustLevel = 'Green';
  if (finalScore >= 60) {
    trustLabel = 'Red';
  } else if (finalScore >= 30) {
    trustLabel = 'Amber';
  }

  return {
    trustScore: finalScore,
    trustLabel,
    reasons,
  };
}
