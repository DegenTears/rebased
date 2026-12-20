import { useEffect, useMemo, useState } from 'react';
import { BottomRail } from './components/BottomRail';
import { TerminalHeader } from './components/TerminalHeader';
import { ModalPayload, TerminalModal } from './components/TerminalModal';
import { ArchiveScreen } from './components/screens/ArchiveScreen';
import { CompartmentScreen } from './components/screens/CompartmentScreen';
import { InterdictScreen } from './components/screens/InterdictScreen';
import { StrapLedgerScreen } from './components/screens/StrapLedgerScreen';
import { TransitScreen } from './components/screens/TransitScreen';
import {
  formatBlockDisplay,
  formatShortHash,
  generateBlake2bMockHash,
  INITIAL_ARCHIVE_RECORDS,
  INITIAL_LEDGER_ENTRIES,
  INITIAL_RESPONDERS,
  INITIAL_TELEMETRY,
  INITIAL_THRESHOLDS,
  TRANSIT_ROUTES,
} from './data/terminalData';
import {
  ArchiveRecord,
  LedgerEntry,
  SafeguardingThresholds,
  SecondaryResponder,
  TabId,
  TelemetrySnapshot,
} from './types/terminal';
import { playCalibrationPulse, playInterdictWarningBurst } from './utils/audioPulse';

const STORAGE_KEYS = {
  archive: 'compartment_archive_v2',
  ledger: 'compartment_ledger_v2',
  thresholds: 'compartment_thresholds_v1',
};

function currentGmtLabel(withSeconds = false): string {
  const now = new Date();
  const hh = String(now.getUTCHours()).padStart(2, '0');
  const mm = String(now.getUTCMinutes()).padStart(2, '0');
  if (!withSeconds) return `${hh}:${mm} GMT`;
  const ss = String(now.getUTCSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss} GMT`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('compartment');
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(INITIAL_TELEMETRY);
  const [selectedRouteId, setSelectedRouteId] = useState<string>(TRANSIT_ROUTES[0].id);
  const [responders, setResponders] = useState<SecondaryResponder[]>(INITIAL_RESPONDERS);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalPayload | null>(null);

  const [thresholds, setThresholds] = useState<SafeguardingThresholds>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.thresholds);
      return saved ? { ...INITIAL_THRESHOLDS, ...JSON.parse(saved) } : INITIAL_THRESHOLDS;
    } catch {
      return INITIAL_THRESHOLDS;
    }
  });

  const [ledger, setLedger] = useState<LedgerEntry[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.ledger);
      return saved ? JSON.parse(saved) : INITIAL_LEDGER_ENTRIES;
    } catch {
      return INITIAL_LEDGER_ENTRIES;
    }
  });

  const [archive, setArchive] = useState<ArchiveRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.archive);
      return saved ? JSON.parse(saved) : INITIAL_ARCHIVE_RECORDS;
    } catch {
      return INITIAL_ARCHIVE_RECORDS;
    }
  });

  useEffect(() => {
    try {
      localStorage.removeItem('compartment_archive_v1');
      localStorage.removeItem('compartment_ledger_v1');
    } catch {
      // Ignore storage cleanup errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.thresholds, JSON.stringify(thresholds));
    } catch {
      // Ignore storage quota errors
    }
  }, [thresholds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ledger, JSON.stringify(ledger.slice(0, 40)));
    } catch {
      // Ignore storage quota errors
    }
  }, [ledger]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.archive, JSON.stringify(archive.slice(0, 30)));
    } catch {
      // Ignore storage quota errors
    }
  }, [archive]);

  // Subtle live telemetry heartbeat when SYS.LIVE is active
  useEffect(() => {
    if (!telemetry.isLive) return;
    const interval = setInterval(() => {
      setTelemetry((prev) => {
        const nextBlock = prev.blockHeight + 1;
        const pmJitter = Number((Math.max(9.8, Math.min(28.5, prev.pm25 + (Math.random() - 0.5) * 0.2))).toFixed(1));
        const rttJitter = Math.round(Math.max(380, Math.min(480, prev.carrierLatencyMs + (Math.random() - 0.5) * 14)));
        return {
          ...prev,
          blockHeight: nextBlock,
          pm25: pmJitter,
          carrierLatencyMs: rttJitter,
        };
      });
    }, 6500);
    return () => clearInterval(interval);
  }, [telemetry.isLive]);

  const resiliencePct = useMemo(() => {
    let score = 98.4;
    if (telemetry.pm25 > thresholds.maxPm25) score -= 14.5;
    if (telemetry.carerEtaMin > thresholds.maxTransitMinutes) score -= 11.0;
    if (telemetry.escalationLevel === 2) score -= 6.5;
    if (telemetry.escalationLevel === 3) score -= 24.0;
    if (!thresholds.acousticSirenArmed) score -= 2.0;
    return Math.max(12.0, Math.min(99.9, Number(score.toFixed(1))));
  }, [telemetry, thresholds]);

  const appendLedgerEvent = (
    category: LedgerEntry['category'],
    title: string,
    detail: string,
    payload: Record<string, string | number | boolean>,
    status: LedgerEntry['status'] = 'VERIFIED'
  ) => {
    const nextBlock = telemetry.blockHeight + 1;
    const hash = generateBlake2bMockHash(`${nextBlock}-${title}-${Date.now()}`);
    const entry: LedgerEntry = {
      id: `led-${nextBlock}-${Date.now()}`,
      blockNumber: nextBlock,
      timestamp: currentGmtLabel(true),
      category,
      title,
      detail,
      blake2bHash: hash,
      status,
      payload,
    };
    setTelemetry((prev) => ({ ...prev, blockHeight: nextBlock }));
    setLedger((prev) => [entry, ...prev]);
    return { nextBlock, hash };
  };

  const buildDossierContent = (blockRef: string) => `CROWN CIVIC SAFEGUARD — STATUTORY S.42 RISK DOSSIER
Directive: 24-C // Care Act 2014 s.42 & Equality Act 2010
Block Reference: ${blockRef}
Generated At: ${currentGmtLabel(true)}
Subject Node: Elderly Resident (WN1) · ///parish.wigan.basin
Primary Carer: Designated Carer [KN-04] (Standish WN6 · ${telemetry.carerDistanceKm.toFixed(1)} km · ~${telemetry.carerEtaMin} min)
Overall Resilience: ${resiliencePct.toFixed(1)}% (Escalation Level ${telemetry.escalationLevel})
Vector 01 (Atmospheric): ${telemetry.pm25.toFixed(1)} ug/m3 PM2.5 · Enclave DAQI ${telemetry.enclaveDaqi} · B5249 Clean-Air Bypass
Vector 02 (Acoustic/RTK): ${telemetry.pulseDb} dB Pulse OK · 115 dB ${thresholds.acousticSirenArmed ? 'Armed' : 'Safe'} · RTK +/-${telemetry.rtkErrorMeters.toFixed(1)}m
Vector 03 (Dispatch): O2-UK ${telemetry.carrierLatencyMs}ms Ack · ${responders.length} Mesh Responders
Vector 04 (zk-PoL): BLAKE2B ${telemetry.zkHash} (ZERO TAMPER)
Zero PII telemetry preserved in statutory enclave.`;

  const buildAuditJsonContent = () =>
    JSON.stringify(
      {
        directive: '24-C',
        blockHeight: telemetry.blockHeight,
        generatedAt: currentGmtLabel(true),
        enclave: 'WN1_BASIN',
        what3words: '///parish.wigan.basin',
        resiliencePct,
        escalationLevel: telemetry.escalationLevel,
        telemetry,
        thresholds,
        recentLedger: ledger.slice(0, 5),
      },
      null,
      2
    );

  const handleRunPulseTest = () => {
    playCalibrationPulse();
    const gmt = currentGmtLabel();
    setTelemetry((prev) => ({ ...prev, lastPulseTime: gmt }));
    appendLedgerEvent(
      'ACOUSTIC',
      '45 dB Transducer Pulse Calibration',
      'Manual 45 dB piezo diagnostic pulse verified; 115 dB emergency stage intact.',
      { pulseDb: 45, emergencyThresholdDb: 115, rtkAccuracyM: telemetry.rtkErrorMeters }
    );
    setToastMessage(`45 dB acoustic calibration pulse verified at ${gmt}.`);
  };

  const handleReattestZkPol = () => {
    const gmt = currentGmtLabel();
    const freshHash = generateBlake2bMockHash(`zkpol-${telemetry.blockHeight}-${Date.now()}`);
    setTelemetry((prev) => ({
      ...prev,
      zkValidatedAt: gmt,
      zkHash: freshHash,
    }));
    appendLedgerEvent(
      'ZK-POL',
      'On-Device zk-Proof of Life Re-Attested',
      `Fresh zero-knowledge strap proof generated (${formatShortHash(freshHash)}).`,
      { prover: 'STRAP_ENCLAVE_V4', zeroPiiPreserved: true, hash: freshHash }
    );
    setToastMessage(`zk-PoL re-attested at ${gmt}. Hash logged to Strap Ledger.`);
  };

  const handleTransmitToCarer = async () => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    const { nextBlock, hash } = appendLedgerEvent(
      'DISPATCH',
      'Risk Assessment Dispatched to Carer [KN-04]',
      `Encrypted S.42 summary delivered via O2-UK Enclave (${telemetry.carrierLatencyMs}ms).`,
      { recipient: 'Designated Carer [KN-04] (WN6)', resiliencePct, carrier: 'O2-UK' }
    );
    const blockRef = formatBlockDisplay(nextBlock);
    const receipt: ArchiveRecord = {
      id: `arc-disp-${nextBlock}`,
      type: 'CARER_DISPATCH',
      title: `Carer Dispatch Receipt · ${blockRef}`,
      createdAt: currentGmtLabel(true),
      blockRef,
      classification: 'O2-UK ENCLAVE SMS ACK',
      hash: formatShortHash(hash),
      summary: `Risk digest transmitted to Designated Carer [KN-04] (Standish WN6) at ${resiliencePct.toFixed(1)}% resilience.`,
      content: buildDossierContent(blockRef),
    };
    setArchive((prev) => [receipt, ...prev]);
    setToastMessage('Report transmitted. Carer SMS digest delivered via O2-UK Enclave.');
  };

  const handleOpenDossierPdf = () => {
    const blockRef = formatBlockDisplay(telemetry.blockHeight);
    const content = buildDossierContent(blockRef);
    const hash = generateBlake2bMockHash(content);
    const newDoc: ArchiveRecord = {
      id: `arc-dos-${telemetry.blockHeight}-${Date.now()}`,
      type: 'DOSSIER_PDF',
      title: `S.42 Statutory Risk Dossier · ${blockRef}`,
      createdAt: currentGmtLabel(true),
      blockRef,
      classification: 'OFFICIAL-SENSITIVE // CARE ACT 2014 S.42',
      hash: formatShortHash(hash),
      summary: `Snapshot generated at ${resiliencePct.toFixed(1)}% enclave resilience (${telemetry.pm25.toFixed(1)} µg/m³ PM2.5).`,
      content,
    };
    setArchive((prev) => [newDoc, ...prev]);
    setToastMessage('Generated S.42 Statutory Risk Dossier snapshot.');
    setModal({
      kind: 'document',
      title: 'S.42 STATUTORY RISK DOSSIER (.PDF / TEXT)',
      subtitle: `${blockRef} · CARE ACT 2014 S.42`,
      content,
      filename: `compartment-s42-dossier-${telemetry.blockHeight}.txt`,
      mimeType: 'text/plain',
    });
  };

  const handleOpenAuditJson = () => {
    const blockRef = formatBlockDisplay(telemetry.blockHeight);
    const content = buildAuditJsonContent();
    const hash = generateBlake2bMockHash(content);
    const newDoc: ArchiveRecord = {
      id: `arc-json-${telemetry.blockHeight}-${Date.now()}`,
      type: 'AUDIT_JSON',
      title: `Blake2b-256 Audit Stream · ${blockRef}`,
      createdAt: currentGmtLabel(true),
      blockRef,
      classification: 'CRYPTOGRAPHIC TELEMETRY JSON',
      hash: formatShortHash(hash),
      summary: `Signed JSON audit snapshot covering ${ledger.length} strap blocks and active thresholds.`,
      content,
    };
    setArchive((prev) => [newDoc, ...prev]);
    setToastMessage('Blake2b-256 Telemetry JSON audit stream verified.');
    setModal({
      kind: 'document',
      title: 'BLAKE2B-256 AUDIT STREAM (.JSON)',
      subtitle: `${blockRef} · ZERO PII ENCLAVE EXPORT`,
      content,
      filename: `compartment-audit-${telemetry.blockHeight}.json`,
      mimeType: 'application/json',
    });
  };

  const handleNotifyResponder = (id: string) => {
    setResponders((prev) =>
      prev.map((r) =>
        r.id === id
          ? { ...r, status: r.status === 'STANDBY' ? 'NOTIFIED' : 'EN ROUTE' }
          : r
      )
    );
    const target = responders.find((r) => r.id === id);
    if (target) {
      appendLedgerEvent(
        'DISPATCH',
        `Local Mesh Ping: ${target.name}`,
        `Secondary safeguard responder in ${target.ward} pinged via ${target.meshSignal}.`,
        { responder: target.name, ward: target.ward, etaMin: target.etaMin }
      );
      setToastMessage(`Local Mesh ping sent to ${target.name} (${target.ward}).`);
    }
  };

  const handleSelectRoute = (routeId: string) => {
    setSelectedRouteId(routeId);
    const route = TRANSIT_ROUTES.find((r) => r.id === routeId);
    if (route) {
      setTelemetry((prev) => ({
        ...prev,
        carerDistanceKm: route.distanceKm,
        carerEtaMin: route.etaMinutes,
        transitDaqi: route.corridorDaqi,
      }));
    }
  };

  const handleDispatchRouteToCarer = (routeCode: string, etaMin: number) => {
    appendLedgerEvent(
      'DISPATCH',
      `Corridor ${routeCode} Transmitted to Carer`,
      `Turn-by-turn ${routeCode} clean-air corridor (~${etaMin} min) sent to Designated Carer [KN-04] (WN6).`,
      { routeCode, etaMin, recipient: 'Designated Carer [KN-04]' }
    );
    setToastMessage(`Route ${routeCode} transmitted to Designated Carer [KN-04] (Standish WN6).`);
  };

  const handleSetEscalationLevel = (level: 1 | 2 | 3) => {
    setTelemetry((prev) => ({ ...prev, escalationLevel: level }));
    if (level === 3) {
      playInterdictWarningBurst();
    }
    const { nextBlock, hash } = appendLedgerEvent(
      'DISPATCH',
      `Statutory Dispatch Level ${level} Activated`,
      `Care Act s.42 escalation shifted to Level ${level}.`,
      { escalationLevel: level, rtkCoords: '///parish.wigan.basin' },
      level === 3 ? 'ALERT' : 'VERIFIED'
    );
    if (level >= 2) {
      const blockRef = formatBlockDisplay(nextBlock);
      const record: ArchiveRecord = {
        id: `arc-int-${nextBlock}`,
        type: 'INTERDICT_LOG',
        title: `Statutory Escalation Level ${level} · ${blockRef}`,
        createdAt: currentGmtLabel(true),
        blockRef,
        classification: `CARE ACT S.42 LEVEL ${level}`,
        hash: formatShortHash(hash),
        summary: `Terminal escalated to Level ${level} with RTK fix ///parish.wigan.basin.`,
        content: buildDossierContent(blockRef),
      };
      setArchive((prev) => [record, ...prev]);
    }
  };

  const handleTriggerInterdictBurst = () => {
    playInterdictWarningBurst();
    appendLedgerEvent(
      'ACOUSTIC',
      'Interdict Acoustic Burst Diagnostic',
      'Dual-tone statutory warning burst verified on local transducer.',
      { armed115dB: thresholds.acousticSirenArmed, diagnostic: true }
    );
    setToastMessage('Acoustic warning burst diagnostic completed.');
  };

  const handleSimulatePm25Spike = () => {
    setTelemetry((prev) => {
      const spiking = prev.pm25 <= thresholds.maxPm25;
      const nextPm25 = spiking ? Number((thresholds.maxPm25 + 6.4).toFixed(1)) : 11.4;
      return {
        ...prev,
        pm25: nextPm25,
        enclaveDaqi: spiking ? 6 : 3,
      };
    });
  };

  return (
    <div className="min-h-screen bg-concrete text-pitch font-body flex flex-col">
      <TerminalHeader
        telemetry={telemetry}
        onSelectTab={setActiveTab}
        onOpenHardwareModal={() => setModal({ kind: 'hardware' })}
        onOpenProfileModal={() => setModal({ kind: 'profile' })}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto p-4 pb-24 flex flex-col gap-4">
        {activeTab === 'compartment' && (
          <CompartmentScreen
            telemetry={telemetry}
            thresholds={thresholds}
            resiliencePct={resiliencePct}
            responders={responders}
            toastMessage={toastMessage}
            onDismissToast={() => setToastMessage(null)}
            onToggleLive={() => setTelemetry((p) => ({ ...p, isLive: !p.isLive }))}
            onOpenProfileModal={() => setModal({ kind: 'profile' })}
            onNavigateTab={setActiveTab}
            onRunPulseTest={handleRunPulseTest}
            onReattestZkPol={handleReattestZkPol}
            onTransmitToCarer={handleTransmitToCarer}
            onOpenDossierPdf={handleOpenDossierPdf}
            onOpenAuditJson={handleOpenAuditJson}
          />
        )}

        {activeTab === 'ledger' && (
          <StrapLedgerScreen
            entries={ledger}
            telemetry={telemetry}
            onBackToCompartment={() => setActiveTab('compartment')}
            onNavigateTab={setActiveTab}
            onReattestZkPol={handleReattestZkPol}
          />
        )}

        {activeTab === 'transit' && (
          <TransitScreen
            telemetry={telemetry}
            selectedRouteId={selectedRouteId}
            responders={responders}
            onSelectRoute={handleSelectRoute}
            onDispatchRouteToCarer={handleDispatchRouteToCarer}
            onNotifyResponder={handleNotifyResponder}
            onBackToCompartment={() => setActiveTab('compartment')}
          />
        )}

        {activeTab === 'interdict' && (
          <InterdictScreen
            telemetry={telemetry}
            thresholds={thresholds}
            onBackToCompartment={() => setActiveTab('compartment')}
            onSetEscalationLevel={handleSetEscalationLevel}
            onUpdateThresholds={(next) =>
              setThresholds((prev) => ({ ...prev, ...next }))
            }
            onRunPulseTest={handleRunPulseTest}
            onTriggerInterdictBurst={handleTriggerInterdictBurst}
            onSimulatePm25Spike={handleSimulatePm25Spike}
          />
        )}

        {activeTab === 'archive' && (
          <ArchiveScreen
            records={archive}
            onBackToCompartment={() => setActiveTab('compartment')}
            onInspectRecord={(rec) =>
              setModal({
                kind: 'document',
                title: rec.title,
                subtitle: `${rec.blockRef} · ${rec.classification}`,
                content: rec.content,
                filename: `${rec.id}.${rec.type === 'AUDIT_JSON' ? 'json' : 'txt'}`,
                mimeType: rec.type === 'AUDIT_JSON' ? 'application/json' : 'text/plain',
              })
            }
            onGenerateNewDossier={handleOpenDossierPdf}
            onExportJsonSnapshot={handleOpenAuditJson}
            onDeleteRecord={(id) =>
              setArchive((prev) => prev.filter((item) => item.id !== id))
            }
          />
        )}
      </main>

      <BottomRail
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        escalationLevel={telemetry.escalationLevel}
      />

      <TerminalModal
        modal={modal}
        onClose={() => setModal(null)}
        telemetry={telemetry}
        onToggleLive={() => setTelemetry((p) => ({ ...p, isLive: !p.isLive }))}
        responders={responders}
        onNotifyResponder={handleNotifyResponder}
      />
    </div>
  );
}
