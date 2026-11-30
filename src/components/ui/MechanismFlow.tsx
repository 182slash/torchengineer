'use client'

import { useEffect, useRef, useState } from 'react'
import { SignalDeskScene } from './mechanism/SignalDeskScene'
import { FlowPilotScene } from './mechanism/FlowPilotScene'
import { FleetPulseScene } from './mechanism/FleetPulseScene'
import { CarePathScene } from './mechanism/CarePathScene'
import { GridSenseScene } from './mechanism/GridSenseScene'
import { IntelGraphScene } from './mechanism/IntelGraphScene'
import { DataFlowScene } from './mechanism/DataFlowScene'
import type { SceneProps } from './mechanism/shared'

type Step = { title: string; text: string }
export type MechanismVariant = 'signaldesk' | 'flowpilot' | 'fleetpulse' | 'carepath' | 'gridsense' | 'intelgraph' | 'dataflow'
type Locale = 'en' | 'id'
type DiagramText = {
  title: string
  source: string
  engine: string
  output: string
  trace: string
  inputs: string[]
  modules: string[]
  outputs: string[]
  events: string[]
  mode: string
}

const DIAGRAMS: Record<MechanismVariant, Record<Locale, DiagramText>> = {
  signaldesk: {
    en: {
      title: 'SIGNALDESK / INCIDENT PIPELINE', source: 'EVENT SOURCES', engine: 'CORRELATION ENGINE', output: 'RESPONSE QUEUE', trace: 'EVENT TRACE', mode: 'HUMAN-LED RESPONSE',
      inputs: ['Service logs', 'Uptime checks', 'Security events'], modules: ['Normalize events', 'Correlate signals', 'Set priority'], outputs: ['Incident brief', 'Owner + runbook', 'Audit trail'],
      events: ['EVENTS RECEIVED · SIGNALS GROUPED', 'RELATED EVENTS CORRELATED', 'SEVERITY + CONTEXT ATTACHED', 'RESPONSE ROUTED · HUMAN ACK REQUIRED'],
    },
    id: {
      title: 'SIGNALDESK / ALUR INSIDEN', source: 'SUMBER PERISTIWA', engine: 'MESIN KORELASI', output: 'ANTREAN RESPONS', trace: 'JEJAK PERISTIWA', mode: 'RESPONS OLEH MANUSIA',
      inputs: ['Log layanan', 'Pemeriksaan uptime', 'Peristiwa keamanan'], modules: ['Normalisasi peristiwa', 'Korelasi sinyal', 'Tentukan prioritas'], outputs: ['Ringkasan insiden', 'PIC + panduan', 'Jejak audit'],
      events: ['PERISTIWA DITERIMA · SINYAL DIKELOMPOKKAN', 'PERISTIWA TERKAIT DIKORELASIKAN', 'TINGKAT + KONTEKS DITAMBAHKAN', 'RESPONS DIALIHKAN · MENUNGGU KONFIRMASI'],
    },
  },
  flowpilot: {
    en: {
      title: 'FLOWPILOT / WORKFLOW ENGINE', source: 'TRIGGERS', engine: 'WORKFLOW ORCHESTRATOR', output: 'ACTIONS', trace: 'RUN HISTORY', mode: 'CHECKPOINTED AUTOMATION',
      inputs: ['Form submitted', 'Schedule / timer', 'External webhook'], modules: ['Match workflow rules', 'Run connected actions', 'Retry or request review'], outputs: ['Updated records', 'Exception inbox', 'Completion notice'],
      events: ['TRIGGER VALIDATED · RUN CREATED', 'RULES MATCHED · STEPS ORDERED', 'ACTIONS EXECUTED · RETRIES GUARDED', 'RESULT LOGGED · EXCEPTIONS ASSIGNED'],
    },
    id: {
      title: 'FLOWPILOT / MESIN ALUR KERJA', source: 'PEMICU', engine: 'ORKETRATOR ALUR KERJA', output: 'TINDAKAN', trace: 'RIWAYAT EKSEKUSI', mode: 'OTOMASI DENGAN TITIK KONTROL',
      inputs: ['Form dikirim', 'Jadwal / timer', 'Webhook eksternal'], modules: ['Cocokkan aturan alur', 'Jalankan tindakan terhubung', 'Ulangi atau minta tinjauan'], outputs: ['Data diperbarui', 'Kotak pengecualian', 'Notifikasi selesai'],
      events: ['PEMICU VALID · EKSEKUSI DIBUAT', 'ATURAN COCOK · LANGKAH DIURUTKAN', 'TINDAKAN DIJALANKAN · RETRY DIKENDALIKAN', 'HASIL DICATAT · PENGECUALIAN DITUGASKAN'],
    },
  },
  fleetpulse: {
    en: {
      title: 'FLEETPULSE / ROUTE INTELLIGENCE', source: 'FLEET SIGNALS', engine: 'ROUTE & ETA ENGINE', output: 'DISPATCH DESK', trace: 'TRIP EVENT TRACE', mode: 'DISPATCHER IN CONTROL',
      inputs: ['Vehicle GPS pings', 'Driver app status', 'Delivery orders'], modules: ['Merge location signals', 'Score route options', 'Estimate arrival windows'], outputs: ['Live fleet board', 'Route suggestions', 'ETA notifications'],
      events: ['VEHICLE + ORDER STATE MERGED', 'CONSTRAINTS CHECKED · ROUTES RANKED', 'ARRIVAL WINDOW RECALCULATED', 'DISPATCH VIEW UPDATED · REVIEW AVAILABLE'],
    },
    id: {
      title: 'FLEETPULSE / INTELIJEN RUTE', source: 'SINYAL ARMADA', engine: 'MESIN RUTE & ETA', output: 'MEJA DISPATCH', trace: 'JEJAK PERJALANAN', mode: 'DISPATCHER TETAP MEMEGANG KENDALI',
      inputs: ['Lokasi GPS kendaraan', 'Status aplikasi pengemudi', 'Pesanan pengiriman'], modules: ['Gabungkan sinyal lokasi', 'Nilai opsi rute', 'Perkirakan waktu tiba'], outputs: ['Dasbor armada langsung', 'Saran rute', 'Notifikasi ETA'],
      events: ['STATUS KENDARAAN + PESANAN DIGABUNG', 'KENDALA DIPERIKSA · RUTE DIURUTKAN', 'PERKIRAAN WAKTU TIBA DIPERBARUI', 'TAMPILAN DISPATCH DIPERBARUI · SIAP DITINJAU'],
    },
  },
  carepath: {
    en: {
      title: 'CAREPATH / CLINIC OPERATIONS', source: 'FRONT-DESK INPUTS', engine: 'SCHEDULING ENGINE', output: 'CARE TEAM BOARD', trace: 'VISIT WORKFLOW', mode: 'ADMINISTRATIVE COORDINATION',
      inputs: ['Appointment request', 'Arrival / queue status', 'Room & staff calendar'], modules: ['Check available slots', 'Balance team capacity', 'Schedule follow-up'], outputs: ['Patient timetable', 'Team worklist', 'Reminder queue'],
      events: ['REQUEST RECEIVED · RECORD MATCHED', 'SLOT + RESOURCE AVAILABILITY CHECKED', 'QUEUE AND TEAM VIEWS REFRESHED', 'REMINDERS QUEUED · STAFF CAN OVERRIDE'],
    },
    id: {
      title: 'CAREPATH / OPERASIONAL KLINIK', source: 'MASUKAN FRONT DESK', engine: 'MESIN PENJADWALAN', output: 'DASBOR TIM PERAWATAN', trace: 'ALUR KUNJUNGAN', mode: 'KOORDINASI ADMINISTRATIF',
      inputs: ['Permintaan janji', 'Status kedatangan / antrean', 'Kalender ruang & staf'], modules: ['Periksa slot tersedia', 'Seimbangkan kapasitas tim', 'Jadwalkan tindak lanjut'], outputs: ['Jadwal pasien', 'Daftar kerja tim', 'Antrean pengingat'],
      events: ['PERMINTAAN DITERIMA · DATA DICOCOKKAN', 'SLOT + SUMBER DAYA DIPERIKSA', 'TAMPILAN ANTREAN DAN TIM DIPERBARUI', 'PENGINGAT DIANTREKAN · STAF DAPAT MENGUBAH'],
    },
  },
  gridsense: {
    en: {
      title: 'GRIDSENSE / ENERGY INTELLIGENCE', source: 'BUILDING TELEMETRY', engine: 'DEMAND ANALYSIS', output: 'ENERGY CONTROL DESK', trace: 'USAGE EVENT TRACE', mode: 'RECOMMENDATIONS, NOT AUTOPILOT',
      inputs: ['Smart meter readings', 'Building sensor data', 'Tariff / time windows'], modules: ['Normalize usage data', 'Detect demand peaks', 'Compare control options'], outputs: ['Energy dashboard', 'Peak-load warnings', 'Savings tracker'],
      events: ['METER SAMPLES INGESTED · GAPS FLAGGED', 'BASELINE + PEAK WINDOW CALCULATED', 'POSSIBLE SCHEDULE SHIFTS COMPARED', 'RECOMMENDATIONS PUBLISHED FOR REVIEW'],
    },
    id: {
      title: 'GRIDSENSE / INTELIJEN ENERGI', source: 'TELEMETRI BANGUNAN', engine: 'ANALISIS KEBUTUHAN DAYA', output: 'PANEL KENDALI ENERGI', trace: 'JEJAK PENGGUNAAN', mode: 'REKOMENDASI, BUKAN AUTOPILOT',
      inputs: ['Pembacaan meter pintar', 'Data sensor bangunan', 'Tarif / rentang waktu'], modules: ['Normalisasi data energi', 'Deteksi puncak beban', 'Bandingkan opsi kendali'], outputs: ['Dasbor energi', 'Peringatan beban puncak', 'Pelacak penghematan'],
      events: ['SAMPEL METER DITERIMA · CELAH DITANDAI', 'BASELINE + PUNCAK BEBAN DIHITUNG', 'OPSI PERGESERAN JADWAL DIBANDINGKAN', 'REKOMENDASI DITERBITKAN UNTUK DITINJAU'],
    },
  },
  intelgraph: {
    en: {
      title: 'AI INVESTIGATION / CASE INTELLIGENCE', source: 'LAWFUL SOURCES', engine: 'RELATIONSHIP GRAPH', output: 'FINDINGS REPORT', trace: 'EVIDENCE TRACE', mode: 'EVERY CLAIM TRACEABLE',
      inputs: ['Public records', 'Authorized case files', 'Reference documents'], modules: ['Profile entities', 'Map relationships', 'Sequence the timeline'], outputs: ['Cited report', 'Link diagram', 'Source index'],
      events: ['SOURCES LOGGED · PROVENANCE KEPT', 'ENTITIES PROFILED AND GROUPED', 'RELATIONSHIPS MAPPED AND RATED', 'TIMELINE CHECKED · CONFLICTS FLAGGED', 'REPORT COMPILED · ANALYST REVIEW'],
    },
    id: {
      title: 'INVESTIGASI AI / INTELIJEN KASUS', source: 'SUMBER SAH', engine: 'GRAF RELASI', output: 'LAPORAN TEMUAN', trace: 'JEJAK BUKTI', mode: 'SETIAP KLAIM DAPAT DITELUSURI',
      inputs: ['Catatan publik', 'Berkas kasus resmi', 'Dokumen rujukan'], modules: ['Profilkan entitas', 'Petakan relasi', 'Urutkan linimasa'], outputs: ['Laporan bersumber', 'Diagram relasi', 'Indeks sumber'],
      events: ['SUMBER DICATAT · ASAL-USUL DISIMPAN', 'ENTITAS DIPROFILKAN DAN DIKELOMPOKKAN', 'RELASI DIPETAKAN DAN DINILAI', 'LINIMASA DIPERIKSA · KONFLIK DITANDAI', 'LAPORAN DISUSUN · DITINJAU ANALIS'],
    },
  },
  dataflow: {
    en: {
      title: 'DATA INTEGRATION / LIVE OPERATIONS', source: 'PROCESS STAGES', engine: 'UNIFIED DATA STORE', output: 'HQ DASHBOARD', trace: 'DATA TRACE', mode: 'CORRECTIONS APPENDED, NEVER OVERWRITTEN',
      inputs: ['Stage-level records', 'Site operational data', 'Reporting inputs'], modules: ['Consolidate records', 'Reconcile against targets', 'Log every correction'], outputs: ['Live HQ dashboard', 'Automated reports', 'Audit trail'],
      events: ['RECORDS CAPTURED · TIMESTAMPED AT SOURCE', 'STAGES MERGED INTO ONE STORE', 'HQ DASHBOARD UPDATING LIVE', 'DISCREPANCY FLAGGED · CORRECTION LOGGED', 'REPORT COMPILED AUTOMATICALLY'],
    },
    id: {
      title: 'INTEGRASI DATA / OPERASI LANGSUNG', source: 'TAHAP PROSES', engine: 'PENYIMPANAN DATA TERPADU', output: 'DASBOR HQ', trace: 'JEJAK DATA', mode: 'KOREKSI DITAMBAHKAN, TIDAK DITIMPA',
      inputs: ['Catatan tiap tahap', 'Data operasional lokasi', 'Masukan pelaporan'], modules: ['Konsolidasi rekaman', 'Rekonsiliasi dengan target', 'Catat setiap koreksi'], outputs: ['Dasbor HQ langsung', 'Laporan otomatis', 'Jejak audit'],
      events: ['REKAMAN DICATAT · BERCAP WAKTU DI SUMBER', 'TAHAP DIGABUNG KE SATU PENYIMPANAN', 'DASBOR HQ DIPERBARUI LANGSUNG', 'SELISIH DITANDAI · KOREKSI DICATAT', 'LAPORAN DISUSUN OTOMATIS'],
    },
  },
}

const SCENES: Record<MechanismVariant, (p: SceneProps) => JSX.Element> = {
  signaldesk: SignalDeskScene, flowpilot: FlowPilotScene, fleetpulse: FleetPulseScene, carepath: CarePathScene, gridsense: GridSenseScene, intelgraph: IntelGraphScene, dataflow: DataFlowScene,
}

/** A looping, interactive system schematic for new archive projects. All sample activity is illustrative. */
export function MechanismFlow({ variant, steps, locale }: { variant: MechanismVariant; steps: Step[]; locale: Locale }) {
  const [stage, setStage] = useState(0)
  const [paused, setPaused] = useState(false)
  const [tick, setTick] = useState(0)
  const host = useRef<HTMLDivElement>(null)
  const visible = useRef(true)
  const reduce = useRef(false)
  const diagram = DIAGRAMS[variant][locale]

  useEffect(() => {
    reduce.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce.current) { setStage(4); return }
    const io = new IntersectionObserver(([entry]) => { visible.current = entry.isIntersecting })
    if (host.current) io.observe(host.current)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (reduce.current || paused) return
    const id = window.setTimeout(() => {
      if (visible.current) setStage(s => (s + 1) % 5)
      else setTick(n => n + 1)
    }, stage === 4 ? 3400 : 2300)
    return () => window.clearTimeout(id)
  }, [stage, paused, tick])

  const Scene = SCENES[variant]
  return (
    <div ref={host} className={`ivss mechanism mx-${variant}`}>
      <div className="mx-head">
        <span>{diagram.title}</span>
        <span>{diagram.mode} · {locale === 'id' ? 'DATA SIMULASI' : 'SIMULATED DATA'}</span>
      </div>
      <div className="ivss-scroll">
        <svg viewBox="0 0 640 366" role="img" aria-label={`${diagram.title} animation`} className="mx w-full">
          <Scene stage={stage} locale={locale} reduce={reduce.current} />
        </svg>
      </div>

      <ol className="ivss-steps">
        {steps.map((step, i) => (
          <li key={step.title}>
            <button type="button" className={stage === i ? 'on' : ''} onClick={() => { setStage(i); setPaused(true) }} aria-current={stage === i ? 'step' : undefined}>
              <span>{String(i + 1).padStart(2, '0')}</span>
              <b>{step.title}</b>
              <em>{step.text}</em>
            </button>
          </li>
        ))}
      </ol>
      {paused && <button type="button" className="t-eyebrow mt-4 hover:text-white" onClick={() => setPaused(false)}>{locale === 'id' ? '▶ putar otomatis' : '▶ auto-play'}</button>}
    </div>
  )
}
