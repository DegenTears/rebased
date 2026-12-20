import {
  ArchiveRecord,
  LedgerEntry,
  SafeguardingThresholds,
  SecondaryResponder,
  TelemetrySnapshot,
  TransitRoute,
} from '../types/terminal';

export const PRIMARY_CARER_LABEL = 'Designated Carer [KN-04]';
export const PRIMARY_CARER_CODE = 'KN-04';

export const INITIAL_TELEMETRY: TelemetrySnapshot = {
  isLive: true,
  blockHeight: 849204,
  gmtTime: '14:20 GMT',
  pm25: 11.4,
  enclaveDaqi: 3,
  transitDaqi: 4,
  filtrationActive: true,
  lastPulseTime: '14:05 GMT',
  pulseDb: 45,
  rtkErrorMeters: 1.8,
  carerDistanceKm: 3.4,
  carerEtaMin: 9,
  carrierLatencyMs: 420,
  zkValidatedAt: '11:14 GMT',
  zkHash: '7c89a03f4e82b3d9f12a88c40b59e11d10e4a7d6',
  chassisAnomalies: 0,
  bleRssiDbm: -54,
  strapBatteryPct: 91,
  escalationLevel: 1,
};

export const INITIAL_THRESHOLDS: SafeguardingThresholds = {
  maxPm25: 25,
  maxTransitMinutes: 20,
  maxZkStalenessHours: 6,
  autoEscalateMesh: true,
  acousticSirenArmed: true,
};

export const INITIAL_RESPONDERS: SecondaryResponder[] = [
  {
    id: 'resp-1',
    name: 'Cllr. Arthur Pendlebury',
    role: 'Civic Mesh Warden · Sector 4',
    ward: 'Swinley WN1',
    distanceKm: 1.1,
    etaMin: 4,
    meshSignal: 'LoRa -68 dBm',
    status: 'STANDBY',
  },
  {
    id: 'resp-2',
    name: 'Nurse Clara Houghton',
    role: 'Community Rapid Triage',
    ward: 'Mesnes WN1',
    distanceKm: 1.9,
    etaMin: 6,
    meshSignal: 'BLE + LoRa -72 dBm',
    status: 'STANDBY',
  },
];

export const TRANSIT_ROUTES: TransitRoute[] = [
  {
    id: 'b5249-bypass',
    code: 'B5249',
    name: 'B5249 Clean-Air Bypass',
    corridorType: 'CLEAN-AIR BYPASS',
    distanceKm: 3.4,
    etaMinutes: 9,
    corridorDaqi: 3,
    peakPm25: 11.4,
    recommended: true,
    summary:
      'Low-particulate tree-lined perimeter corridor avoiding Wigan Lane idling junctions. Minimises pulmonary load for WN1 resident transport.',
    waypoints: ['Standish WN6 Node', 'Woodhouse Lane Spur', 'B5249 Canal Perimeter', 'WN1 Basin Enclave'],
    svgPath: 'M 330 48 C 295 40, 210 38, 150 92 C 102 135, 76 168, 56 202',
  },
  {
    id: 'a49-direct',
    code: 'A49',
    name: 'A49 Wigan Lane Arterial',
    corridorType: 'DIRECT ARTERIAL',
    distanceKm: 3.0,
    etaMinutes: 8,
    corridorDaqi: 5,
    peakPm25: 23.8,
    recommended: false,
    summary:
      'Shortest linear mileage via A49 signalised corridor. Elevated diesel particulate spike near hospital crossroad (DAQI 5).',
    waypoints: ['Standish WN6 Node', 'A49 Boars Head', 'Wigan Infirmary Junction', 'WN1 Basin Enclave'],
    svgPath: 'M 330 48 L 240 105 L 155 155 L 56 202',
  },
  {
    id: 'canal-blue',
    code: 'CAD-01',
    name: '999 Blue-Light Priority Corridor',
    corridorType: 'BLUE-LIGHT PRIORITY',
    distanceKm: 3.1,
    etaMinutes: 5,
    corridorDaqi: 4,
    peakPm25: 16.2,
    recommended: false,
    summary:
      'Reserved statutory emergency priority transit with automated signal pre-emption between Standish WN6 and WN1 Basin.',
    waypoints: ['Standish WN6 Node', 'B5375 Priority Gate', 'Mesnes Park Cut', 'WN1 Basin Enclave'],
    svgPath: 'M 330 48 C 300 95, 250 155, 195 178 C 135 198, 95 204, 56 202',
  },
];

export const INITIAL_LEDGER_ENTRIES: LedgerEntry[] = [
  {
    id: 'led-849204',
    blockNumber: 849204,
    timestamp: '14:20:04 GMT',
    category: 'ATMOSPHERIC',
    title: 'HEPA Enclave & Corridor DAQI Sweep',
    detail: 'Indoor PM2.5 stabilised at 11.4 µg/m³ · B5249 corridor advisory active (DAQI 3).',
    blake2bHash: 'a41f92c8e0b31d7a94e501f87d6c2b43e98a11c0',
    status: 'NOMINAL',
    payload: {
      indoorPm25: 11.4,
      enclaveDaqi: 3,
      transitDaqi: 4,
      filtrationMode: 'CONTINUOUS_HEPA',
    },
  },
  {
    id: 'led-849201',
    blockNumber: 849201,
    timestamp: '14:05:19 GMT',
    category: 'ACOUSTIC',
    title: '45 dB Transducer Pulse Calibration',
    detail: 'Piezo chirp verified at 45 dB; 115 dB emergency acoustic stage remains armed.',
    blake2bHash: '5f31d8a7b92c4e01d83f22b49a6c71e034b8f912',
    status: 'VERIFIED',
    payload: {
      pulseDb: 45,
      emergencyThresholdDb: 115,
      rtkAccuracyM: 1.8,
      what3words: '///parish.wigan.basin',
    },
  },
  {
    id: 'led-849196',
    blockNumber: 849196,
    timestamp: '13:42:51 GMT',
    category: 'DISPATCH',
    title: 'Carrier Enclave SMS Ack Confirmed',
    detail: 'O2-UK link heartbeat to Designated Carer [KN-04] (WN6) acknowledged in 420ms.',
    blake2bHash: '91b40e6d2c3f8a75b102d94e6f7a8c3109d2e5b7',
    status: 'VERIFIED',
    payload: {
      carer: 'Designated Carer [KN-04] (WN6)',
      carrier: 'O2-UK',
      rttMs: 420,
      distanceKm: 3.4,
    },
  },
  {
    id: 'led-849184',
    blockNumber: 849184,
    timestamp: '11:14:00 GMT',
    category: 'ZK-POL',
    title: 'On-Device zk-Proof of Life Attestation',
    detail: 'Zero-knowledge strap telemetry proof verified without exposing raw biometric PII.',
    blake2bHash: '7c89a03f4e82b3d9f12a88c40b59e11d10e4a7d6',
    status: 'VERIFIED',
    payload: {
      prover: 'STRAP_ENCLAVE_V4',
      zeroPiiPreserved: true,
      tamperFlag: false,
      circuitAnomalies: 0,
    },
  },
  {
    id: 'led-849172',
    blockNumber: 849172,
    timestamp: '09:30:12 GMT',
    category: 'CHASSIS',
    title: 'Chassis Tamper & Continuity Sweep',
    detail: 'Wrist-strap optical continuity loop and enclosure Hall-effect seal passed.',
    blake2bHash: '3e7a14f9c28d5b01e6a47c39d2f81b04c5e92a11',
    status: 'NOMINAL',
    payload: {
      hallSeal: 'LOCKED',
      opticalLoopOhm: 12.4,
      anomalies: 0,
    },
  },
];

export const INITIAL_ARCHIVE_RECORDS: ArchiveRecord[] = [
  {
    id: 'arc-s42-001',
    type: 'DOSSIER_PDF',
    title: 'S.42 Statutory Safeguarding Dossier · WN1-24C',
    createdAt: '14:20 GMT · Today',
    blockRef: 'BLK#849.204',
    classification: 'OFFICIAL-SENSITIVE // CARE ACT 2014 S.42',
    hash: '7c89a03f...10e4a7d6',
    summary:
      'Signed multi-vector safeguarding audit confirming 98.4% enclave resilience, B5249 clean-air routing, and Standish WN6 kin carer readiness.',
    content: `CROWN CIVIC SAFEGUARD — STATUTORY S.42 RISK DOSSIER
Directive: 24-C // Care Act 2014 s.42 & Equality Act 2010
Subject Node: Elderly Resident (WN1) · ///parish.wigan.basin
Primary Carer: Designated Carer [KN-04] (Standish WN6 · 3.4 km · ~9 min)
Overall Resilience: 98.4% (LOW / NOMINAL)
Vector 01 (Atmospheric): 11.4 ug/m3 PM2.5 · Enclave DAQI 3 · B5249 Bypass Recommended
Vector 02 (Acoustic/RTK): 45 dB Pulse OK · 115 dB Armed · RTK +/-1.8m
Vector 03 (Dispatch): O2-UK 420ms Ack · 2 Mesh Responders on Standby
Vector 04 (zk-PoL): BLAKE2B 7c89a03f4e82b3d9...10e4a7d6 (ZERO TAMPER)
Zero PII telemetry preserved in statutory enclave.`,
  },
  {
    id: 'arc-json-002',
    type: 'AUDIT_JSON',
    title: 'Blake2b-256 Telemetry Audit Stream',
    createdAt: '11:14 GMT · Today',
    blockRef: 'BLK#849.184',
    classification: 'CRYPTOGRAPHIC PROOF BUNDLE',
    hash: '91b40e6d...09d2e5b7',
    summary:
      'Chained JSON telemetry export covering on-device zk-Proof of Life, RTK fix precision, and chassis circuit continuity.',
    content: JSON.stringify(
      {
        directive: '24-C',
        block: 849184,
        enclave: 'WN1_BASIN',
        what3words: '///parish.wigan.basin',
        zkProofOfLife: '7c89a03f4e82b3d9f12a88c40b59e11d10e4a7d6',
        resiliencePct: 98.4,
        pm25: 11.4,
        rtkErrorMeters: 1.8,
        zeroPiiPreserved: true,
      },
      null,
      2
    ),
  },
];

export function generateBlake2bMockHash(seed: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `${part(h1)}${part(h2)}${part(h1 ^ 0xa5a5a5a5)}${part(h2 ^ 0x5a5a5a5a)}${part(h1 + h2)}`;
}

export function formatShortHash(hash: string): string {
  if (hash.length <= 24) return hash;
  return `${hash.slice(0, 16)}...${hash.slice(-8)}`;
}

export function formatBlockDisplay(blockHeight: number): string {
  const thousands = Math.floor(blockHeight / 1000);
  const remainder = String(blockHeight % 1000).padStart(3, '0');
  return `BLK#${thousands}.${remainder}`;
}

export function formatHeaderBlockDisplay(blockHeight: number): string {
  const kVal = (blockHeight / 1000).toFixed(2);
  return `BLK#${kVal}K`;
}
