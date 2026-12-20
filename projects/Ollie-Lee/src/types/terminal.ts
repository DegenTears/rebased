export type TabId = 'compartment' | 'ledger' | 'transit' | 'interdict' | 'archive';

export type LedgerCategory = 'ZK-POL' | 'ACOUSTIC' | 'DISPATCH' | 'ATMOSPHERIC' | 'CHASSIS';

export interface LedgerEntry {
  id: string;
  blockNumber: number;
  timestamp: string;
  category: LedgerCategory;
  title: string;
  detail: string;
  blake2bHash: string;
  status: 'VERIFIED' | 'QUEUED' | 'NOMINAL' | 'ALERT';
  payload: Record<string, string | number | boolean>;
}

export interface TransitRoute {
  id: string;
  code: string;
  name: string;
  corridorType: 'CLEAN-AIR BYPASS' | 'DIRECT ARTERIAL' | 'BLUE-LIGHT PRIORITY';
  distanceKm: number;
  etaMinutes: number;
  corridorDaqi: number;
  peakPm25: number;
  recommended: boolean;
  summary: string;
  waypoints: string[];
  svgPath: string;
}

export interface SecondaryResponder {
  id: string;
  name: string;
  role: string;
  ward: string;
  distanceKm: number;
  etaMin: number;
  meshSignal: string;
  status: 'STANDBY' | 'NOTIFIED' | 'EN ROUTE';
}

export interface ArchiveRecord {
  id: string;
  type: 'DOSSIER_PDF' | 'AUDIT_JSON' | 'CARER_DISPATCH' | 'INTERDICT_LOG';
  title: string;
  createdAt: string;
  blockRef: string;
  classification: string;
  hash: string;
  summary: string;
  content: string;
}

export interface SafeguardingThresholds {
  maxPm25: number;
  maxTransitMinutes: number;
  maxZkStalenessHours: number;
  autoEscalateMesh: boolean;
  acousticSirenArmed: boolean;
}

export interface TelemetrySnapshot {
  isLive: boolean;
  blockHeight: number;
  gmtTime: string;
  pm25: number;
  enclaveDaqi: number;
  transitDaqi: number;
  filtrationActive: boolean;
  lastPulseTime: string;
  pulseDb: number;
  rtkErrorMeters: number;
  carerDistanceKm: number;
  carerEtaMin: number;
  carrierLatencyMs: number;
  zkValidatedAt: string;
  zkHash: string;
  chassisAnomalies: number;
  bleRssiDbm: number;
  strapBatteryPct: number;
  escalationLevel: 1 | 2 | 3;
}
