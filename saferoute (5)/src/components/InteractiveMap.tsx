import React, { useState, useRef } from 'react';
import { Route, SafeSpot, SafetyReport } from '../types';
import { Shield, MapPin, Eye, Zap, AlertTriangle, CheckCircle, ZoomIn, ZoomOut, Maximize, Move } from 'lucide-react';

interface InteractiveMapProps {
  routes: Route[];
  selectedRouteId: string | null;
  safeSpots: SafeSpot[];
  reports: SafetyReport[];
  userLocation: { x: number; y: number } | null;
  illuminationMode: boolean;
  onMapClick?: (x: number, y: number) => void;
  onSelectSpot?: (spot: SafeSpot) => void;
  onSelectReport?: (report: SafetyReport) => void;
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  routes,
  selectedRouteId,
  safeSpots,
  reports,
  userLocation,
  illuminationMode,
  onMapClick,
  onSelectSpot,
  onSelectReport,
}) => {
  const [hoveredStreet, setHoveredStreet] = useState<string | null>(null);

  // Zoom & Pan states for mobile-style premium map interactions
  const [zoom, setZoom] = useState<number>(1.0);
  const [panX, setPanX] = useState<number>(0);
  const [panY, setPanY] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const mapContainerRef = useRef<HTMLDivElement>(null);

  const selectedRoute = routes.find((r) => r.id === selectedRouteId);

  // Predefined vector streets with bounding paths
  const mapStreets = [
    { name: 'Barbaros Bulvarı', d: 'M 15 80 L 35 75 L 50 60 L 70 45 L 85 35', shadowWidth: 16, lightLevel: 'Yüksek (%98)' },
    { name: 'Şair Nedim Caddesi', d: 'M 15 80 L 35 85 L 55 75 L 75 55 L 85 35', shadowWidth: 14, lightLevel: 'Orta (%84)' },
    { name: 'Dolmabahçe Caddesi (Sahil Yolu)', d: 'M 15 80 L 10 50 L 30 35 L 55 20 L 85 30', shadowWidth: 18, lightLevel: 'Yüksek (%92)' },
    { name: 'Yıldız Parkı Kestirme Patikası', d: 'M 35 75 L 20 40 L 40 15 L 70 45', shadowWidth: 8, lightLevel: 'Karanlık (%24)' },
  ];

  // Illuminated safety zones (glowing halos on the illumination map)
  const safeZones = [
    { x: 15, y: 80, radius: 10, color: 'bg-yellow-400' }, // Beşiktaş Meydan Node
    { x: 50, y: 60, radius: 15, color: 'bg-yellow-300' }, // Barbaros Hub
    { x: 85, y: 35, radius: 12, color: 'bg-yellow-400' }, // Şişli Junction
    { x: 30, y: 35, radius: 14, color: 'bg-yellow-200' }, // Sahil Middle
    { x: 58, y: 50, radius: 16, color: 'bg-emerald-400' }, // Youth Center Safe Area
    { x: 45, y: 35, radius: 15, color: 'bg-blue-400' }, // Police Node
  ];

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    // If dragging has occurred significantly, don't trigger report marker creation clicks
    if (isDragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    if (onMapClick) {
      onMapClick(x, y);
    }
  };

  // Drag handers
  const handleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).tagName === 'button' || (e.target as HTMLElement).closest('button')) {
      return; // prevent dragging when clicking on spots or reports
    }
    setIsDragging(true);
    setDragStart({ x: e.clientX - panX, y: e.clientY - panY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const newPanX = e.clientX - dragStart.x;
    const newPanY = e.clientY - dragStart.y;
    
    // Boundary checks to avoid sliding off visual spectrum
    const bound = (zoom - 1) * 180;
    setPanX(Math.max(-bound - 30, Math.min(bound + 30, newPanX)));
    setPanY(Math.max(-bound - 35, Math.min(bound + 35, newPanY)));
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    setIsDragging(true);
    const touch = e.touches[0];
    setDragStart({ x: touch.clientX - panX, y: touch.clientY - panY });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const touch = e.touches[0];
    const newPanX = touch.clientX - dragStart.x;
    const newPanY = touch.clientY - dragStart.y;
    
    const bound = (zoom - 1) * 180;
    setPanX(Math.max(-bound - 30, Math.min(bound + 30, newPanX)));
    setPanY(Math.max(-bound - 35, Math.min(bound + 35, newPanY)));
  };

  const zoomIn = () => {
    setZoom(prev => Math.min(4.0, prev + 0.5));
  };

  const zoomOut = () => {
    setZoom(prev => {
      const next = Math.max(1.0, prev - 0.5);
      if (next === 1.0) {
        setPanX(0);
        setPanY(0);
      }
      return next;
    });
  };

  const resetZoom = () => {
    setZoom(1.0);
    setPanX(0);
    setPanY(0);
  };

  return (
    <div 
      id="map-viewport"
      className="relative w-full aspect-[4/3] bg-[#0d131e] rounded-xl overflow-hidden border border-slate-850 shadow-inner select-none touch-none"
      ref={mapContainerRef}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUpOrLeave}
      onMouseLeave={handleMouseUpOrLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleMouseUpOrLeave}
    >
      {/* Zoom and Pan interactive container wrapper */}
      <div 
        id="map-transformable-layer"
        className="w-full h-full relative origin-center"
        style={{
          transform: `scale(${zoom}) translate(${panX / (zoom || 1)}px, ${panY / (zoom || 1)}px)`,
          transition: isDragging ? 'none' : 'transform 0.15s ease-out'
        }}
      >
        {/* Dynamic Background Grid and Vector Map */}
        <svg
          id="map-streets-svg"
          className="w-full h-full cursor-grab active:cursor-grabbing"
          onClick={handleSvgClick}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Geographic grid helper background */}
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#ffffff" strokeOpacity="0.04" strokeWidth="1" />
            </pattern>
            
            {/* Neon Glow Filters */}
            <filter id="route-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>

            <filter id="light-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="15" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
          
          {/* Draw subtle geographic terrain */}
          <rect width="100%" height="100%" fill="url(#grid)" />
          
          {/* Sea representation bottom-left */}
          <path d="M 0 45 Q 15 35, 25 20 T 45 0 L 0 0 Z" fill="#1e2c38" opacity="0.3" />
          <text x="8" y="20" className="text-[10px] font-mono fill-slate-600 tracking-wider uppercase">BOĞAZİÇİ</text>

          {/* Yıldız Parkı Forest area representing dark unlit forest section */}
          <path d="M 20 40 Q 30 15, 60 20 T 70 45 T 45 60 Z" fill="#13241b" fillOpacity="0.6" stroke="#253a2f" strokeWidth="1" strokeDasharray="3,3" />
          <text x="35" y="30" className="text-[10px] font-mono fill-emerald-800/85 tracking-widest font-bold uppercase pointer-events-none">Yıldız Ormanı (Düşük Işık)</text>

          {/* Illumination Yellow Safety Halos (Illumination Map Toggle) */}
          {illuminationMode && (
            <g>
              {safeZones.map((zone, idx) => (
                <circle
                  key={`halo-${idx}`}
                  cx={`${zone.x}%`}
                  cy={`${zone.y}%`}
                  r={`${zone.radius}%`}
                  className="fill-amber-400/10 stroke-amber-400/5 stroke-[3]"
                  style={{ filter: 'url(#light-glow)', mixBlendMode: 'screen' }}
                />
              ))}
              {/* Real Street Luminance heat overlays */}
              <path
                d="M 15 80 L 35 75 L 50 60 L 70 45 L 85 35"
                fill="none"
                stroke="#fbbf24"
                strokeWidth="24"
                strokeOpacity="0.05"
                style={{ filter: 'url(#light-glow)' }}
              />
              <path
                d="M 15 80 L 10 50 L 30 35 L 55 20 L 85 30"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="30"
                strokeOpacity="0.04"
                style={{ filter: 'url(#light-glow)' }}
              />
            </g>
          )}

          {/* Base Street Road Networks (Visual Layout Lines) */}
          {mapStreets.map((street, idx) => (
            <g key={`group-street-${idx}`}>
              {/* Thick hover container line */}
              <path
                d={street.d}
                fill="none"
                stroke="transparent"
                strokeWidth={street.shadowWidth}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredStreet(`${street.name} : ${street.lightLevel}`)}
                onMouseLeave={() => setHoveredStreet(null)}
              />
              {/* Road casing */}
              <path
                d={street.d}
                fill="none"
                stroke={hoveredStreet?.includes(street.name) ? '#334155' : '#1e293b'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-200"
              />
              {/* Inner dashed line indicating safety routing lanes */}
              <path
                d={street.d}
                fill="none"
                stroke="#0f172a"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="4,6"
              />
            </g>
          ))}

          {/* Key Street Text Labels directly on SVG */}
          <text x="18" y="65" transform="rotate(-15, 18, 65)" className="text-[8px] font-sans fill-slate-500 font-medium tracking-wide uppercase select-none pointer-events-none">Barbaros Bulvarı</text>
          <text x="28" y="85" transform="rotate(10, 28, 85)" className="text-[8px] font-sans fill-slate-500 font-medium tracking-wide uppercase select-none pointer-events-none">Şair Nedim Cd.</text>
          <text x="25" y="47" transform="rotate(-40, 25, 47)" className="text-[8px] font-sans fill-slate-500 font-medium tracking-wide uppercase select-none pointer-events-none">Sahil Yolu</text>

          {/* Highlight Selected Route Path rendering with NEON glow */}
          {selectedRoute && (
            <g>
              {/* Underlying broad glow path */}
              <path
                d={selectedRoute.path.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ')}
                fill="none"
                stroke={selectedRoute.lightRatio > 90 ? '#fbbf24' : '#818cf8'}
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.4"
                style={{ filter: 'url(#route-glow)' }}
              />
              {/* Animated dashed progress path */}
              <path
                d={selectedRoute.path.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ')}
                fill="none"
                className="stroke-amber-400 stroke-[3]"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="8 6"
                style={{ animation: 'dash 15s linear infinite' }}
              />
            </g>
          )}
        </svg>

        {/* Safe Spots rendering on top of the Map */}
        {safeSpots.map((spot) => {
          let icon = <MapPin className="w-4 h-4 text-emerald-400 pointer-events-none" />;
          let colorClasses = 'bg-emerald-500/20 text-emerald-300 border-emerald-500';
          if (spot.type === 'police') {
            icon = <Shield className="w-4 h-4 text-blue-400 pointer-events-none" />;
            colorClasses = 'bg-blue-500/20 text-blue-300 border-blue-500';
          } else if (spot.type === 'pharmacy') {
            icon = <Zap className="w-4 h-4 text-rose-400 pointer-events-none" />;
            colorClasses = 'bg-rose-500/20 text-rose-300 border-rose-500';
          }

          return (
            <button
              id={`safespot-marker-${spot.id}`}
              key={spot.id}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (onSelectSpot) onSelectSpot(spot);
              }}
              className={`absolute flex items-center justify-center p-1.5 rounded-full border shadow-md transition-all scale-95 hover:scale-110 cursor-pointer active:scale-90 ${colorClasses}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%`, transform: 'translate(-50%, -50%)' }}
              title={spot.name}
            >
              {icon}
            </button>
          );
        })}

        {/* Safety Hazard Reports rendering as Warning Triangles */}
        {reports.map((report) => {
          let icon = <AlertTriangle className="w-3.5 h-3.5 text-amber-500 pointer-events-none" />;
          let colorClasses = 'bg-amber-500/20 text-amber-300 border-amber-600';
          if (report.type === 'suspicious') {
            icon = <Eye className="w-3.5 h-3.5 text-red-500 pointer-events-none" />;
            colorClasses = 'bg-red-500/20 text-red-300 border-red-600';
          } else if (report.type === 'unlit') {
            icon = <Zap className="w-3.5 h-3.5 text-yellow-500 pointer-events-none" />;
            colorClasses = 'bg-yellow-500/20 text-yellow-300 border-yellow-500';
          } else if (report.type === 'safe-spot') {
            icon = <CheckCircle className="w-3.5 h-3.5 text-emerald-400 pointer-events-none" />;
            colorClasses = 'bg-emerald-500/20 text-emerald-300 border-emerald-500';
          }

          return (
            <button
              id={`report-marker-${report.id}`}
              key={report.id}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (onSelectReport) onSelectReport(report);
              }}
              className={`absolute flex items-center justify-center p-1.5 rounded-full border shadow-lg transition-all scale-95 hover:scale-115 active:scale-90 animate-pulse ${colorClasses}`}
              style={{ left: `${report.x}%`, top: `${report.y}%`, transform: 'translate(-50%, -50%)' }}
              title={report.description}
            >
              {icon}
            </button>
          );
        })}

        {/* Simulated/Verified Current User Coordinate marker with Ripple circles */}
        {userLocation && (
          <div
            id="user-location-marker"
            className="absolute flex items-center justify-center w-8 h-8 pointer-events-none"
            style={{ left: `${userLocation.x}%`, top: `${userLocation.y}%`, transform: 'translate(-50%, -50%)' }}
          >
            {/* Animated pulsing wave */}
            <div className="absolute w-6 h-6 bg-blue-500 rounded-full opacity-60 animate-ping" />
            <div className="absolute w-4 h-4 bg-blue-400 rounded-full opacity-40 animate-pulse" />
            {/* Main location core */}
            <div className="w-3 h-3 bg-blue-600 rounded-full border-2 border-white shadow-md" />
          </div>
        )}
      </div>

      {/* SVG Keyframes animation */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: -100;
          }
        }
      `}</style>

      {/* Street Tooltip on hover */}
      {hoveredStreet && (
        <div id="street-tooltip" className="absolute top-2 left-2 px-3 py-1 bg-slate-900/95 text-white border border-slate-700 text-xs rounded-md shadow-lg pointer-events-none transition-all z-20">
          <span className="font-semibold text-amber-400 font-display">Yol Analizi:</span> {hoveredStreet}
        </div>
      )}

      {/* ZOOM AND PAN FLOATING CONTROL PANEL */}
      <div id="map-zoom-controls" className="absolute top-3 right-3 flex flex-col gap-1.5 z-20">
        <button
          id="btn-zoom-in"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); zoomIn(); }}
          title="Yakınlaştır"
          className="w-8 h-8 bg-slate-900 border border-slate-750 hover:bg-slate-800 text-slate-200 rounded-lg flex items-center justify-center shadow-lg active:scale-90 transition-all cursor-pointer"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <button
          id="btn-zoom-out"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); zoomOut(); }}
          title="Uzaklaştır"
          className="w-8 h-8 bg-slate-900 border border-slate-750 hover:bg-slate-800 text-slate-200 rounded-lg flex items-center justify-center shadow-lg active:scale-90 transition-all cursor-pointer"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <button
          id="btn-zoom-reset"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); resetZoom(); }}
          title="Haritayı Sıfırla"
          className="w-8 h-8 bg-slate-900 border border-slate-750 hover:bg-slate-800 text-slate-200 rounded-lg flex items-center justify-center shadow-lg active:scale-90 transition-all cursor-pointer"
        >
          <Maximize className="w-3.5 h-3.5 text-amber-400" />
        </button>
      </div>

      {/* Sürükleme İpucu */}
      {zoom > 1 && (
        <div id="panning-status-badge" className="absolute bottom-3 left-3 bg-slate-900/95 border border-slate-800/80 px-2.5 py-1 rounded-md text-[10px] text-slate-300 flex items-center gap-1.5 shadow-md pointer-events-none animate-pulse z-20">
          <Move className="w-3 h-3 text-amber-400" />
          <span>Sürükleyip Keşfedin ({zoom.toFixed(1)}x)</span>
        </div>
      )}
    </div>
  );
};
