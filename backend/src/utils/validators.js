export const ALLOWED_CATEGORIES = [
  'Potholes & Roads',
  'Garbage Accumulation',
  'Broken Streetlights',
  'Water Leakage',
  'Damaged Infrastructure',
];

export const ALLOWED_SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];

export const ALLOWED_STATUSES = [
  'Submitted',
  'Under Review',
  'Approved',
  'In Progress',
  'Awaiting Verification',
  'Resolved',
  'Rejected',
];

export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB

export function isValidResourceId(value) {
  return typeof value === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(value);
}

export function sanitizeText(value, maxLength = 1000) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function validateCoordinates(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    return { valid: false, error: 'Latitude must be between -90 and 90, and longitude between -180 and 180.' };
  }
  return { valid: true, latitude: Number(latitude.toFixed(6)), longitude: Number(longitude.toFixed(6)) };
}

export function validateReportPayload(body) {
  const errors = [];
  const title = sanitizeText(body.title, 140);
  const description = sanitizeText(body.description, 2000);
  const category = sanitizeText(body.category, 60);
  const address = sanitizeText(body.address || '', 240);

  if (title.length < 5) {
    errors.push('Title must be at least 5 characters.');
  }
  if (description.length < 15) {
    errors.push('Description must be at least 15 characters to support triage.');
  }
  if (!ALLOWED_CATEGORIES.includes(category)) {
    errors.push(`Category must be one of: ${ALLOWED_CATEGORIES.join(', ')}.`);
  }

  const coords = validateCoordinates(body.latitude, body.longitude);
  if (!coords.valid) {
    errors.push(coords.error);
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      title,
      description,
      category,
      address,
      latitude: coords.latitude,
      longitude: coords.longitude,
    },
  };
}

/**
 * Verifies magic bytes of uploaded image buffers to prevent MIME spoofing.
 */
export function verifyImageMagicBytes(buffer, mimetype) {
  if (!buffer || buffer.length < 12) return false;

  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimetype === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}
