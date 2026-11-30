import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapPin, Clock, ExternalLink, Building2, CheckCircle2, AlertCircle } from 'lucide-react';
import { OfficeServiceDetail, RegionalOfficeLocation } from '../types/sahulat';

interface OfficeMapTabProps {
  offices: RegionalOfficeLocation[];
  selectedTaluka: string;
}

type ServiceFilter =
  | 'nadra_cnic'
  | 'domicile_prc'
  | 'sepco_overbilling'
  | 'ssgc_complaint'
  | 'rti_request';

const SERVICE_FILTERS: { key: ServiceFilter; label: string }[] = [
  { key: 'nadra_cnic', label: 'NADRA CNIC' },
  { key: 'domicile_prc', label: 'Domicile & PRC' },
  { key: 'sepco_overbilling', label: 'SEPCO Electricity' },
  { key: 'ssgc_complaint', label: 'SSGC Gas' },
  { key: 'rti_request', label: 'RTI Act 2016' },
];

export const OfficeMapTab: React.FC<OfficeMapTabProps> = ({ offices, selectedTaluka }) => {
  const [serviceFilter, setServiceFilter] = useState<ServiceFilter>('nadra_cnic');
  const [activeOffice, setActiveOffice] = useState<RegionalOfficeLocation | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!activeOffice && offices.length > 0) {
      const match =
        offices.find((o) => o.taluka.toLowerCase() === selectedTaluka.toLowerCase()) || offices[0];
      setActiveOffice(match);
    }
  }, [offices, selectedTaluka, activeOffice]);

  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [27.35, 68.65],
      zoom: 9,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    for (const office of offices) {
      if (typeof office.lat !== 'number' || typeof office.lng !== 'number') continue;
      const svc: OfficeServiceDetail = office[serviceFilter];
      const isSelected = activeOffice?.taluka === office.taluka;

      const marker = L.circleMarker([office.lat, office.lng], {
        radius: isSelected ? 12 : 9,
        fillColor: isSelected ? '#dc2626' : svc?.hq_visit_needed ? '#d97706' : '#01411C',
        color: '#ffffff',
        weight: 3,
        opacity: 1,
        fillOpacity: 0.95,
      });

      marker.bindPopup(
        `<div style="min-width:190px;font-family:sans-serif">
          <strong style="color:#01411C">${office.taluka} (${office.district})</strong><br/>
          <span style="font-size:12px;font-weight:600">${svc?.office_name || ''}</span><br/>
          <span style="font-size:11px;color:#475569">${svc?.address || ''}</span>
        </div>`
      );

      marker.on('click', () => {
        setActiveOffice(office);
      });

      marker.addTo(layer);
    }

    if (activeOffice && typeof activeOffice.lat === 'number') {
      map.panTo([activeOffice.lat, activeOffice.lng], { animate: true });
    }
  }, [offices, serviceFilter, activeOffice]);

  const currentServiceInfo = activeOffice ? activeOffice[serviceFilter] : null;

  return (
    <div className="space-y-4 animate-fade-slide-up">
      {/* Filter Bar */}
      <div className="bg-white rounded-2xl p-4 border border-emerald-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold text-[#01411C] flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-600" />
            Khairpur (8 Talukas) &amp; Sukkur Civic Office Map
          </h2>
          <p className="text-xs text-slate-600">
            Click any pin on the map or select a taluka to view exact office locations &amp; directions.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SERVICE_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setServiceFilter(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                serviceFilter === f.key
                  ? 'bg-[#01411C] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-emerald-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Map + Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Leaflet Map */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div ref={mapContainerRef} className="w-full h-[430px] z-0" />
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-4 text-[11px] font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#01411C] inline-block" /> Handled Locally
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-600 inline-block" /> Requires District HQ Visit
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-red-600 inline-block" /> Selected Office
            </span>
          </div>
        </div>

        {/* Selected Office Card + Taluka List */}
        <div className="lg:col-span-4 space-y-4">
          {activeOffice && currentServiceInfo && (
            <div className="bg-white rounded-2xl p-4 border-2 border-[#01411C]/30 shadow-sm space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    {activeOffice.taluka} • {activeOffice.district}
                  </span>
                  <h3 className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {currentServiceInfo.office_name}
                  </h3>
                </div>
                <Building2 className="w-5 h-5 text-[#01411C] shrink-0" />
              </div>

              <div className="text-xs text-slate-700 space-y-1.5">
                <div className="flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <span>{currentServiceInfo.address}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{activeOffice.timings}</span>
                </div>
              </div>

              <div
                className={`p-2.5 rounded-xl text-xs font-bold flex items-center gap-2 ${
                  currentServiceInfo.hq_visit_needed
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                }`}
              >
                {currentServiceInfo.hq_visit_needed ? (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {currentServiceInfo.hq_visit_needed
                    ? 'Verify locally first, then visit Khairpur HQ'
                    : 'Handled locally at your Taluka office'}
                </span>
              </div>

              {currentServiceInfo.notes && (
                <p className="text-xs text-slate-600 leading-relaxed">{currentServiceInfo.notes}</p>
              )}

              <a
                href={`https://www.google.com/maps/search/?api=1&query=${activeOffice.lat},${activeOffice.lng}`}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 rounded-xl bg-[#01411C] hover:bg-[#046A38] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition"
              >
                <span>Open Directions in Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Quick Taluka Picker */}
          <div className="bg-white rounded-2xl p-3 border border-slate-200 shadow-sm">
            <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 px-1">
              All Locations ({offices.length})
            </div>
            <div className="grid grid-cols-2 gap-1.5 max-h-[180px] overflow-y-auto">
              {offices.map((o) => (
                <button
                  key={o.taluka}
                  type="button"
                  onClick={() => setActiveOffice(o)}
                  className={`text-left px-2.5 py-2 rounded-xl text-xs font-bold transition ${
                    activeOffice?.taluka === o.taluka
                      ? 'bg-[#01411C] text-white'
                      : 'bg-slate-50 text-slate-700 hover:bg-emerald-50'
                  }`}
                >
                  {o.taluka}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
