import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { CATEGORY_COLORS, DEMO_CITY_CENTER } from '../utils/constants.js';

export function LeafletMap({
  mode = 'view', // 'view' | 'pick'
  reports = [],
  selectedReportId = null,
  onSelectReport = null,
  pickedCoords = null,
  onPickCoords = null,
  heightClass = 'h-[460px]',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = pickedCoords
      ? [pickedCoords.lat, pickedCoords.lng]
      : DEMO_CITY_CENTER;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: 14,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Handle pick-mode clicks
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'pick' || !onPickCoords) return;

    const handleClick = (e) => {
      onPickCoords({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [mode, onPickCoords]);

  // Render markers for view or pick mode
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (mode === 'pick') {
      if (pickedCoords && Number.isFinite(pickedCoords.lat) && Number.isFinite(pickedCoords.lng)) {
        const marker = L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
          radius: 10,
          fillColor: '#3b82f6',
          color: '#ffffff',
          weight: 3,
          fillOpacity: 0.9,
        });
        marker
          .bindPopup(
            `<div class="text-xs"><strong>Selected Issue Pin</strong><br/>${pickedCoords.lat}, ${pickedCoords.lng}</div>`
          )
          .addTo(group);
        map.panTo([pickedCoords.lat, pickedCoords.lng], { animate: true });
      }
      return;
    }

    const bounds = [];
    for (const report of reports) {
      if (!Number.isFinite(report.latitude) || !Number.isFinite(report.longitude)) continue;

      const color = CATEGORY_COLORS[report.category] || '#3b82f6';
      const isSelected = report.reportId === selectedReportId;
      const isCritical = report.severity === 'Critical' || report.severity === 'High';

      const marker = L.circleMarker([report.latitude, report.longitude], {
        radius: isSelected ? 12 : isCritical ? 9 : 7,
        fillColor: color,
        color: isSelected ? '#ffffff' : isCritical ? '#fca5a5' : '#0f172a',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.9,
      });

      marker.bindPopup(`
        <div style="min-width:200px">
          <div style="font-size:11px;color:#38bdf8;font-family:monospace;margin-bottom:3px">${report.reportId} • ${report.severity}</div>
          <div style="font-weight:600;font-size:13px;color:#f8fafc;margin-bottom:4px">${report.title}</div>
          <div style="font-size:11px;color:#cbd5e1">${report.category} • <strong>${report.status}</strong></div>
          <div style="font-size:11px;color:#94a3b8;margin-top:4px">Priority: ${report.priorityScore}/100</div>
        </div>
      `);

      marker.on('click', () => {
        if (onSelectReport) onSelectReport(report);
      });

      marker.addTo(group);
      bounds.push([report.latitude, report.longitude]);
    }

    if (bounds.length > 1 && !selectedReportId) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 15 });
    }
  }, [mode, reports, selectedReportId, pickedCoords, onSelectReport]);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label={
        mode === 'pick'
          ? 'Interactive issue location picker map'
          : `Interactive civic issue map showing ${reports.length} locations`
      }
      className={`w-full overflow-hidden rounded-xl border border-slate-800 ${heightClass}`}
    />
  );
}
