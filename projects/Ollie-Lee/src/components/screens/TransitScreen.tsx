import React, { useState } from 'react';
import { TRANSIT_ROUTES } from '../../data/terminalData';
import { SecondaryResponder, TelemetrySnapshot } from '../../types/terminal';
import { CarerPortrait } from '../CarerPortrait';

interface TransitScreenProps {
  telemetry: TelemetrySnapshot;
  selectedRouteId: string;
  responders: SecondaryResponder[];
  onSelectRoute: (routeId: string) => void;
  onDispatchRouteToCarer: (routeCode: string, etaMin: number) => void;
  onNotifyResponder: (id: string) => void;
  onBackToCompartment: () => void;
}

export const TransitScreen: React.FC<TransitScreenProps> = ({
  telemetry,
  selectedRouteId,
  responders,
  onSelectRoute,
  onDispatchRouteToCarer,
  onNotifyResponder,
  onBackToCompartment,
}) => {
  const [dispatchedCode, setDispatchedCode] = useState<string | null>(null);

  const activeRoute =
    TRANSIT_ROUTES.find((r) => r.id === selectedRouteId) ?? TRANSIT_ROUTES[0];

  const handleDispatch = () => {
    onDispatchRouteToCarer(activeRoute.code, activeRoute.etaMinutes);
    setDispatchedCode(activeRoute.code);
    setTimeout(() => setDispatchedCode(null), 3500);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Authority Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBackToCompartment}
          className="inline-flex items-center gap-1.5 bg-concrete-light border-2 border-pitch px-2.5 py-1.5 brutalist-shadow-sm hover:bg-acid transition-colors cursor-pointer min-h-[40px]"
        >
          <span className="material-symbols-outlined text-[15px]">arrow_back</span>
          <span className="font-mono text-[10px] font-bold uppercase whitespace-nowrap">
            COMPARTMENT OVERVIEW
          </span>
        </button>
        <span className="bg-cobalt text-on-cobalt border-2 border-pitch px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase brutalist-shadow-sm whitespace-nowrap">
          CORRIDOR: {activeRoute.code}
        </span>
      </div>

      {/* Hero Summary */}
      <section className="bg-acid text-on-acid border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-[10px] font-bold uppercase bg-pitch text-on-pitch px-2 py-0.5 w-fit">
            TRANSIT CORRIDOR // STANDISH WN6 → WN1 BASIN
          </span>
          <h2 className="font-display text-[24px] sm:text-[27px] font-extrabold leading-tight mt-1">
            Clean-Air &amp; Proximity Routing
          </h2>
          <p className="text-[12px] font-semibold text-pitch">
            Active Selection: {activeRoute.name} ({activeRoute.corridorType})
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="bg-concrete-light border-2 border-pitch p-2.5">
            <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
              DISTANCE
            </span>
            <span className="font-mono text-[16px] font-bold text-pitch tabular-nums">
              {activeRoute.distanceKm.toFixed(1)} km
            </span>
          </div>
          <div className="bg-concrete-light border-2 border-pitch p-2.5">
            <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
              MOTOR ETA
            </span>
            <span className="font-mono text-[16px] font-bold text-cobalt tabular-nums">
              ~{activeRoute.etaMinutes} MIN
            </span>
          </div>
          <div className="bg-concrete-light border-2 border-pitch p-2.5">
            <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
              PEAK PM2.5
            </span>
            <span className="font-mono text-[16px] font-bold text-pitch tabular-nums">
              {activeRoute.peakPm25.toFixed(1)} µg
            </span>
          </div>
        </div>
      </section>

      {/* Main Split on Desktop: Tactical Corridor Schematic + Route Selector */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Tactical SVG Corridor Map */}
        <section className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3">
          <div className="flex items-center justify-between border-b-2 border-pitch pb-2">
            <div>
              <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                ORDNANCE BASIN SCHEMATIC
              </span>
              <h3 className="font-display text-[17px] font-bold">
                WN6 ↔ WN1 Telemetry Vector
              </h3>
            </div>
            <span className="font-mono text-[10px] font-bold bg-pitch text-acid px-2 py-0.5">
              RTK ±{telemetry.rtkErrorMeters.toFixed(1)}m
            </span>
          </div>

          <div className="bg-pitch border-2 border-pitch p-2 relative">
            <svg
              viewBox="0 0 380 240"
              className="w-full h-auto block"
              role="img"
              aria-label="Schematic map of transit corridors between Standish WN6 and Wigan Basin WN1"
            >
              {/* Grid lines */}
              <defs>
                <pattern id="brutalist-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                  <path
                    d="M 24 0 L 0 0 0 24"
                    fill="none"
                    stroke="#27272A"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="380" height="240" fill="url(#brutalist-grid)" />

              {/* Contour Rings around WN1 Basin */}
              <circle cx="56" cy="202" r="46" fill="none" stroke="#3F3F46" strokeDasharray="4 4" />
              <circle cx="56" cy="202" r="24" fill="none" stroke="#C8FF00" strokeOpacity="0.4" />

              {/* Unselected Routes */}
              {TRANSIT_ROUTES.filter((r) => r.id !== activeRoute.id).map((route) => (
                <path
                  key={route.id}
                  d={route.svgPath}
                  fill="none"
                  stroke="#71717A"
                  strokeWidth="3"
                  strokeDasharray="6 5"
                  className="cursor-pointer"
                  onClick={() => onSelectRoute(route.id)}
                />
              ))}

              {/* Active Selected Route */}
              <path
                d={activeRoute.svgPath}
                fill="none"
                stroke="#C8FF00"
                strokeWidth="5"
                strokeLinecap="square"
              />
              <path
                d={activeRoute.svgPath}
                fill="none"
                stroke="#0038FF"
                strokeWidth="2"
                strokeDasharray="8 6"
              />

              {/* DAQI Sensor Nodes */}
              <g transform="translate(150, 92)">
                <rect x="-28" y="-12" width="56" height="20" fill="#F4F4F0" stroke="#09090B" strokeWidth="2" />
                <text
                  x="0"
                  y="2"
                  textAnchor="middle"
                  fill="#09090B"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  B5249 D3
                </text>
              </g>

              <g transform="translate(222, 130)">
                <rect x="-24" y="-10" width="48" height="18" fill="#27272A" stroke="#71717A" strokeWidth="1.5" />
                <text
                  x="0"
                  y="2"
                  textAnchor="middle"
                  fill="#E4E4DF"
                  fontSize="8"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  A49 D5
                </text>
              </g>

              {/* Standish WN6 Carer Node */}
              <g transform="translate(330, 48)">
                <rect x="-10" y="-10" width="20" height="20" fill="#0038FF" stroke="#F4F4F0" strokeWidth="2" />
                <text
                  x="-16"
                  y="4"
                  textAnchor="end"
                  fill="#F4F4F0"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  WN6 CARER
                </text>
              </g>

              {/* WN1 Basin Subject Node */}
              <g transform="translate(56, 202)">
                <rect x="-10" y="-10" width="20" height="20" fill="#C8FF00" stroke="#F4F4F0" strokeWidth="2" />
                <text
                  x="16"
                  y="4"
                  textAnchor="start"
                  fill="#C8FF00"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="700"
                >
                  WN1 BASIN
                </text>
              </g>
            </svg>
          </div>

          <div className="bg-concrete border-2 border-pitch p-2.5 flex flex-col gap-1">
            <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted">
              WAYPOINTS ({activeRoute.waypoints.length})
            </span>
            <p className="font-mono text-[11px] text-pitch">
              {activeRoute.waypoints.join(' → ')}
            </p>
          </div>
        </section>

        {/* Corridor Selection & Carer Dispatch */}
        <section className="flex flex-col gap-3">
          {TRANSIT_ROUTES.map((route) => {
            const isSelected = route.id === activeRoute.id;
            return (
              <button
                key={route.id}
                type="button"
                onClick={() => onSelectRoute(route.id)}
                className={`text-left border-2 border-pitch p-3.5 brutalist-shadow transition-colors cursor-pointer flex flex-col gap-2 ${
                  isSelected
                    ? 'bg-acid text-on-acid'
                    : 'bg-concrete-light text-pitch hover:bg-concrete'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="bg-pitch text-acid font-mono text-[10px] font-bold px-2 py-0.5 shrink-0">
                      {route.code}
                    </span>
                    <span className="font-display text-[16px] font-bold truncate">
                      {route.name}
                    </span>
                  </div>
                  {route.recommended && (
                    <span className="bg-cobalt text-on-cobalt font-mono text-[9px] font-bold px-2 py-0.5 shrink-0">
                      CLEAN-AIR PICK
                    </span>
                  )}
                </div>

                <p className="text-[12px] leading-snug">{route.summary}</p>

                <div className="flex items-center justify-between font-mono text-[10px] font-bold border-t border-pitch/30 pt-2 tabular-nums">
                  <span>
                    {route.distanceKm.toFixed(1)} KM · ~{route.etaMinutes} MIN
                  </span>
                  <span>
                    DAQI {route.corridorDaqi} · {route.peakPm25.toFixed(1)} µg/m³
                  </span>
                </div>
              </button>
            );
          })}
        </section>
      </div>

      {/* Carer & Mesh Dispatch Card */}
      <section className="bg-concrete-light border-2 border-pitch p-4 brutalist-shadow flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CarerPortrait sizeClass="w-14 h-14" />
            <div>
              <span className="font-mono text-[9px] font-bold uppercase text-pitch-muted block">
                ACTIVE TRANSIT RECIPIENT
              </span>
              <div className="font-display text-[17px] font-bold">Designated Carer [KN-04]</div>
              <div className="font-mono text-[10px] text-cobalt font-bold">
                O2-UK {telemetry.carrierLatencyMs}ms · Standish WN6
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDispatch}
            className="bg-cobalt text-on-cobalt border-2 border-pitch brutalist-shadow-sm px-4 py-3 font-display text-[14px] font-bold hover:bg-pitch transition-colors cursor-pointer whitespace-nowrap"
          >
            {dispatchedCode
              ? `ROUTE ${dispatchedCode} SENT TO WN6`
              : `DISPATCH ${activeRoute.code} ROUTE TO CARER`}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-t-2 border-pitch pt-3">
          {responders.map((resp) => (
            <div
              key={resp.id}
              className="bg-concrete border-2 border-pitch p-2.5 flex items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="font-display text-[14px] font-bold truncate">{resp.name}</div>
                <div className="font-mono text-[10px] text-pitch-muted">
                  {resp.ward} · {resp.distanceKm} km · {resp.meshSignal}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNotifyResponder(resp.id)}
                className={`px-2.5 py-1.5 border border-pitch font-mono text-[10px] font-bold uppercase cursor-pointer shrink-0 ${
                  resp.status === 'STANDBY'
                    ? 'bg-concrete-light text-pitch hover:bg-acid'
                    : 'bg-cobalt text-on-cobalt'
                }`}
              >
                {resp.status === 'STANDBY' ? 'ALERT MESH' : resp.status}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
