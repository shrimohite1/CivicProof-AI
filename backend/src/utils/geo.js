// Fictional CivicGrid Demo City zones (centered around fictional coordinates 40.7306, -73.9866)
export const DEMO_AREAS = [
  {
    name: 'Central Transit Hub',
    lat: 40.7335,
    lng: -73.9905,
    impactLevel: 'High',
    impactReason: 'Major commuter rail & bus interchange with heavy pedestrian volume',
  },
  {
    name: 'Oakridge School District',
    lat: 40.7282,
    lng: -73.9812,
    impactLevel: 'High',
    impactReason: 'Adjacent to Oakridge Elementary & pedestrian school crossing',
  },
  {
    name: 'Harborview Medical Corridor',
    lat: 40.7248,
    lng: -73.9942,
    impactLevel: 'Critical',
    impactReason: 'Primary emergency ambulance route to Harborview General Hospital',
  },
  {
    name: 'Maplecrest Residential Ward',
    lat: 40.7368,
    lng: -73.9785,
    impactLevel: 'Medium',
    impactReason: 'Dense residential avenue with evening foot traffic',
  },
  {
    name: 'TechPark Innovation Boulevard',
    lat: 40.7295,
    lng: -73.9748,
    impactLevel: 'Medium',
    impactReason: 'Commercial campus arterial roadway and bike lane corridor',
  },
];

const EARTH_RADIUS_METERS = 6371000;

export function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle distance in meters using the Haversine formula.
 */
export function haversineDistanceMeters(lat1, lng1, lat2, lng2) {
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Infers the nearest fictional district/area for analytics grouping and impact scoring.
 */
export function inferAreaAndImpact(lat, lng, address = '', description = '') {
  let nearest = DEMO_AREAS[0];
  let minDistance = Infinity;

  for (const area of DEMO_AREAS) {
    const d = haversineDistanceMeters(lat, lng, area.lat, area.lng);
    if (d < minDistance) {
      minDistance = d;
      nearest = area;
    }
  }

  const combinedText = `${address} ${description}`.toLowerCase();
  const criticalKeywords = ['hospital', 'ambulance', 'school', 'highway', 'bridge', 'station', 'intersection', 'crosswalk'];
  const matchedKeyword = criticalKeywords.find((kw) => combinedText.includes(kw));

  if (matchedKeyword) {
    return {
      area: minDistance <= 2500 ? nearest.name : 'CivicGrid Metro Sector',
      impactLevel: 'High',
      impactScore: 18,
      impactReason: `High public exposure near "${matchedKeyword}" (${nearest.name} vicinity)`,
    };
  }

  if (minDistance <= 900) {
    const scoreMap = { Critical: 20, High: 16, Medium: 11, Low: 6 };
    return {
      area: nearest.name,
      impactLevel: nearest.impactLevel,
      impactScore: scoreMap[nearest.impactLevel] || 10,
      impactReason: nearest.impactReason,
    };
  }

  return {
    area: 'Outer Civic District',
    impactLevel: 'Standard',
    impactScore: 8,
    impactReason: 'Standard neighborhood street segment',
  };
}
