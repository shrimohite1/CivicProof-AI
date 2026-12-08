import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { resolveSafePath } from '../utils/safePath.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEMO_IMAGES_DIR = path.resolve(__dirname, '../../public/demo-images');

const SVG_TEMPLATES = {
  'pothole-before.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#334155"/></linearGradient>
    <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#374151"/><stop offset="100%" stop-color="#1f2937"/></linearGradient>
  </defs>
  <rect width="640" height="160" fill="url(#sky)"/>
  <rect y="160" width="640" height="240" fill="url(#road)"/>
  <rect x="0" y="160" width="640" height="12" fill="#64748b"/>
  <rect x="295" y="190" width="50" height="10" rx="2" fill="#fbbf24" opacity="0.8"/>
  <rect x="290" y="340" width="60" height="12" rx="2" fill="#fbbf24" opacity="0.8"/>
  <ellipse cx="320" cy="280" rx="130" ry="52" fill="#0f172a" stroke="#475569" stroke-width="5"/>
  <ellipse cx="325" cy="285" rx="96" ry="34" fill="#1e1b18"/>
  <path d="M220 270 Q260 250 320 255 T420 275" stroke="#64748b" stroke-width="3" fill="none"/>
  <path d="M195 290 L225 280 M420 295 L455 305 M260 325 L245 345" stroke="#475569" stroke-width="2.5"/>
  <rect x="18" y="18" width="230" height="32" rx="6" fill="#7f1d1d" opacity="0.9"/>
  <text x="30" y="39" fill="#fecaca" font-family="sans-serif" font-size="13" font-weight="bold">DEMO EVIDENCE: DEEP POTHOLE</text>
</svg>`,

  'pothole-after.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="100%" stop-color="#334155"/></linearGradient>
    <linearGradient id="road" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#374151"/><stop offset="100%" stop-color="#1f2937"/></linearGradient>
  </defs>
  <rect width="640" height="160" fill="url(#sky)"/>
  <rect y="160" width="640" height="240" fill="url(#road)"/>
  <rect x="0" y="160" width="640" height="12" fill="#64748b"/>
  <ellipse cx="320" cy="280" rx="135" ry="54" fill="#27303f" stroke="#4b5563" stroke-width="3"/>
  <rect x="295" y="190" width="50" height="10" rx="2" fill="#fbbf24"/>
  <rect x="290" y="275" width="60" height="10" rx="2" fill="#fbbf24"/>
  <rect x="290" y="340" width="60" height="12" rx="2" fill="#fbbf24"/>
  <rect x="18" y="18" width="245" height="32" rx="6" fill="#064e3b" opacity="0.95"/>
  <text x="30" y="39" fill="#a7f3d0" font-family="sans-serif" font-size="13" font-weight="bold">DEMO AFTER: RESURFACED ASPHALT</text>
</svg>`,

  'garbage-before.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <rect width="640" height="220" fill="#1e293b"/>
  <rect y="220" width="640" height="180" fill="#334155"/>
  <rect x="90" y="120" width="140" height="160" rx="8" fill="#1e3a5f" stroke="#475569" stroke-width="4"/>
  <rect x="82" y="106" width="156" height="22" rx="4" fill="#3b82f6" opacity="0.6"/>
  <circle cx="280" cy="275" r="42" fill="#1f2937" stroke="#64748b" stroke-width="3"/>
  <circle cx="345" cy="282" r="38" fill="#0f172a" stroke="#475569" stroke-width="3"/>
  <circle cx="230" cy="292" r="34" fill="#292524" stroke="#57534e" stroke-width="3"/>
  <polygon points="390,295 450,245 495,295" fill="#475569"/>
  <rect x="18" y="18" width="245" height="32" rx="6" fill="#7c2d12" opacity="0.9"/>
  <text x="30" y="39" fill="#fed7aa" font-family="sans-serif" font-size="13" font-weight="bold">DEMO EVIDENCE: WASTE OVERFLOW</text>
</svg>`,

  'garbage-after.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <rect width="640" height="220" fill="#1e293b"/>
  <rect y="220" width="640" height="180" fill="#334155"/>
  <rect x="90" y="120" width="140" height="160" rx="8" fill="#1e3a5f" stroke="#60a5fa" stroke-width="3"/>
  <rect x="82" y="106" width="156" height="20" rx="4" fill="#2563eb"/>
  <line x1="250" y1="295" x2="540" y2="295" stroke="#475569" stroke-width="3"/>
  <rect x="18" y="18" width="250" height="32" rx="6" fill="#064e3b" opacity="0.95"/>
  <text x="30" y="39" fill="#a7f3d0" font-family="sans-serif" font-size="13" font-weight="bold">DEMO AFTER: SANITIZED &amp; CLEARED</text>
</svg>`,

  'streetlight-before.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <rect width="640" height="400" fill="#090f1f"/>
  <rect y="300" width="640" height="100" fill="#1e293b"/>
  <rect x="290" y="75" width="16" height="235" fill="#475569"/>
  <path d="M298 80 Q330 60 390 75" stroke="#64748b" stroke-width="10" fill="none"/>
  <rect x="378" y="72" width="44" height="18" rx="6" fill="#334155"/>
  <line x1="390" y1="90" x2="410" y2="115" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 3"/>
  <rect x="18" y="18" width="255" height="32" rx="6" fill="#7f1d1d" opacity="0.9"/>
  <text x="30" y="39" fill="#fecaca" font-family="sans-serif" font-size="13" font-weight="bold">DEMO EVIDENCE: LAMP OUTAGE</text>
</svg>`,

  'streetlight-after.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <rect width="640" height="400" fill="#0f172a"/>
  <polygon points="400,90 250,310 550,310" fill="#fef08a" opacity="0.16"/>
  <rect y="300" width="640" height="100" fill="#1e293b"/>
  <rect x="290" y="75" width="16" height="235" fill="#64748b"/>
  <path d="M298 80 Q330 60 390 75" stroke="#94a3b8" stroke-width="10" fill="none"/>
  <rect x="378" y="72" width="44" height="18" rx="6" fill="#fde047"/>
  <rect x="18" y="18" width="265" height="32" rx="6" fill="#064e3b" opacity="0.95"/>
  <text x="30" y="39" fill="#a7f3d0" font-family="sans-serif" font-size="13" font-weight="bold">DEMO AFTER: LED LUMINAIRE RESTORED</text>
</svg>`,

  'waterleak-before.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <rect width="640" height="210" fill="#1e293b"/>
  <rect y="210" width="640" height="190" fill="#334155"/>
  <rect x="120" y="185" width="42" height="75" rx="6" fill="#dc2626"/>
  <ellipse cx="340" cy="305" rx="210" ry="48" fill="#0284c7" opacity="0.55"/>
  <path d="M162 230 Q220 215 260 270 T370 295" stroke="#38bdf8" stroke-width="6" fill="none"/>
  <rect x="18" y="18" width="250" height="32" rx="6" fill="#1e3a8a" opacity="0.95"/>
  <text x="30" y="39" fill="#bae6fd" font-family="sans-serif" font-size="13" font-weight="bold">DEMO EVIDENCE: MAIN PIPE LEAK</text>
</svg>`,

  'infra-before.svg': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400">
  <rect width="640" height="210" fill="#1e293b"/>
  <rect y="210" width="640" height="190" fill="#334155"/>
  <rect x="80" y="150" width="16" height="120" fill="#64748b"/>
  <rect x="280" y="155" width="16" height="115" transform="rotate(14 280 270)" fill="#94a3b8"/>
  <rect x="490" y="150" width="16" height="120" fill="#64748b"/>
  <line x1="88" y1="168" x2="290" y2="195" stroke="#cbd5e1" stroke-width="10"/>
  <line x1="290" y1="195" x2="498" y2="168" stroke="#cbd5e1" stroke-width="10"/>
  <rect x="18" y="18" width="275" height="32" rx="6" fill="#7f1d1d" opacity="0.9"/>
  <text x="30" y="39" fill="#fecaca" font-family="sans-serif" font-size="13" font-weight="bold">DEMO EVIDENCE: DAMAGED GUARDRAIL</text>
</svg>`,
};

export function ensureDemoImages() {
  fs.mkdirSync(DEMO_IMAGES_DIR, { recursive: true });
  for (const [filename, svg] of Object.entries(SVG_TEMPLATES)) {
    const target = resolveSafePath(DEMO_IMAGES_DIR, filename, {
      allowedExtensions: ['.svg'],
      flatFilenameOnly: true,
    });
    try {
      fs.writeFileSync(target, svg, { encoding: 'utf-8', flag: 'wx' });
    } catch (err) {
      if (err?.code !== 'EEXIST') {
        throw err;
      }
    }
  }
}
