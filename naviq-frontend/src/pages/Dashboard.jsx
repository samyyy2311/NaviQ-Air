import { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea } from 'recharts'
import { fetchSummary, fetchPollutants, fetchHourlyPattern, fetchForecastStrip, getAQIColor, getAQICategory } from '../data/api'

const WARDS = [
  { name:'Pune City',    aqi:144, trend:'same' },
  { name:'Bhosari MIDC', aqi:198, trend:'up'   },
  { name:'Pimpri',       aqi:168, trend:'up'   },
  { name:'Hadapsar',     aqi:156, trend:'up'   },
  { name:'Chinchwad',    aqi:145, trend:'same' },
  { name:'Dhanori',      aqi:138, trend:'up'   },
  { name:'Kondhwa',      aqi:132, trend:'same' },
  { name:'Katraj',       aqi:128, trend:'down' },
  { name:'Sinhagad Rd',  aqi:121, trend:'same' },
  { name:'Viman Nagar',  aqi:115, trend:'down' },
  { name:'Shivajinagar', aqi:108, trend:'down' },
  { name:'Ambegaon',     aqi:102, trend:'same' },
  { name:'Wakad',        aqi:98,  trend:'down' },
  { name:'Kothrud',      aqi:94,  trend:'down' },
  { name:'Baner',        aqi:88,  trend:'down' },
  { name:'Aundh',        aqi:82,  trend:'down' },
]

// ─── Animated Radial Ring ──────────────────────────────────────────────────
function RadialRing({ value, max=400, size=124, color, T }) {
  const [displayed, setDisplayed] = useState(0)
  const r = 44, circ = 2 * Math.PI * r
  useEffect(() => {
    setDisplayed(0)
    let start = null
    const step = ts => {
      if (!start) start = ts
      const p = Math.min((ts - start) / 900, 1)
      const e = 1 - Math.pow(1 - p, 3)
      setDisplayed(Math.round(e * value))
      if (p < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [value])
  const off = circ * (1 - Math.min(displayed / max, 1))
  return (
    <div style={{ position:'relative', width:size, height:size, flexShrink:0 }}>
      <svg width={size} height={size} viewBox="0 0 108 108"
        style={{ transform:'rotate(-90deg)', position:'absolute', top:0, left:0 }}>
        <circle cx="54" cy="54" r={r} fill="none" stroke={T.surface3} strokeWidth="7"/>
        <circle cx="54" cy="54" r={r} fill="none" stroke={color}
          strokeWidth="7" strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"
          style={{ filter:`drop-shadow(0 0 8px ${color}55)`, transition:'stroke-dashoffset 0.04s linear' }}/>
      </svg>
      <div style={{ position:'absolute', inset:0, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
        <div style={{ fontSize:30, fontWeight:800, lineHeight:1, color, fontFamily:'DM Mono,monospace' }}>{displayed}</div>
        <div style={{ fontSize:8, fontWeight:700, color, letterSpacing:'0.6px', marginTop:2, fontFamily:'Montserrat,sans-serif', textTransform:'uppercase' }}>
          {getAQICategory(value)}
        </div>
      </div>
    </div>
  )
}

// ─── WHO Tooltip — Portal-based so it renders directly in body, never clipped ──
function WhoTooltip({ p, T, children }) {
  const [show,  setShow]  = useState(false)
  const [style, setStyle] = useState({})
  const ref = useRef(null)

  const ratio = (p.value / p.who_limit).toFixed(1)
  const rc    = ratio > 3 ? '#ef4444' : ratio > 1.5 ? '#f59e0b' : '#22c55e'
  const TT_W  = 200

  const handleEnter = () => {
    if (!ref.current) return
    const rect = ref.current.getBoundingClientRect()
    const spaceAbove = rect.top
    const spaceBelow = window.innerHeight - rect.bottom
    const showAbove  = spaceAbove > 160 || spaceAbove > spaceBelow

    let left = rect.left + rect.width / 2 - TT_W / 2
    // Keep within viewport
    left = Math.max(8, Math.min(left, window.innerWidth - TT_W - 8))

    setStyle({
      position:'fixed',
      width: TT_W,
      left,
      ...(showAbove
        ? { bottom: window.innerHeight - rect.top + 8 }
        : { top: rect.bottom + 8 }),
      zIndex: 99999,
    })
    setShow(true)
  }

  const tooltip = show ? (
    <div style={{
      ...style,
      background: T.surface,
      border: `1px solid ${T.border2}`,
      borderRadius: 12,
      padding: '12px 14px',
      boxShadow: T.shadowLg,
      pointerEvents: 'none',
      animation: 'fadeUp 0.12s ease both',
      fontFamily: 'Montserrat,sans-serif',
    }}>
      <div style={{ fontSize:8, fontWeight:700, color:T.text3, letterSpacing:'0.8px', marginBottom:8, fontFamily:'DM Mono,monospace' }}>
        WHO GUIDELINE
      </div>
      {[
        ['Guideline', `${p.who_limit} ${p.unit} (${p.who_note})`],
        ['Current',   `${p.value} ${p.unit}`],
      ].map(([l, v]) => (
        <div key={l} style={{ display:'flex', justifyContent:'space-between', marginBottom:5, gap:8 }}>
          <span style={{ fontSize:11, color:T.text2 }}>{l}</span>
          <span style={{ fontSize:11, fontWeight:700, color:T.text1, fontFamily:'DM Mono,monospace', textAlign:'right' }}>{v}</span>
        </div>
      ))}
      <div style={{ marginTop:8, padding:'5px 9px', borderRadius:6, background:`${rc}14`, border:`1px solid ${rc}30`, fontSize:12, fontWeight:800, color:rc, textAlign:'center', fontFamily:'DM Mono,monospace' }}>
        {ratio}× WHO Guideline
      </div>
    </div>
  ) : null

  return (
    <div ref={ref} style={{ height:'100%' }}
      onMouseEnter={handleEnter}
      onMouseLeave={() => setShow(false)}>
      {children}
      {show && tooltip && createPortal(tooltip, document.body)}
    </div>
  )
}

// ─── Forecast Strip ────────────────────────────────────────────────────────
function ForecastStrip({ data, T }) {
  const maxAqi = Math.max(...data.map(d => d.aqi))
  return (
    <div style={{ display:'flex', gap:4, padding:'10px 12px', background:T.surface2, borderRadius:10, border:`1px solid ${T.border}`, marginTop:10 }}>
      <div style={{ display:'flex', alignItems:'center', paddingRight:8, borderRight:`1px solid ${T.border}`, marginRight:4, flexShrink:0 }}>
        <div style={{ fontSize:7, fontWeight:700, color:T.text3, letterSpacing:'0.8px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', writingMode:'vertical-rl', transform:'rotate(180deg)' }}>
          Pattern Proj.
        </div>
      </div>
      {data.map((d, i) => {
        const color = getAQIColor(d.aqi)
        const barH  = Math.round((d.aqi / maxAqi) * 32)
        return (
          <div key={i} style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:2 }}>
            <div style={{ fontSize:8, fontWeight:i===0?700:400, color:i===0?T.text1:T.text3, fontFamily:'DM Mono,monospace' }}>
              {d.time}
            </div>
            <div style={{ width:'100%', height:36, display:'flex', alignItems:'flex-end', justifyContent:'center' }}>
              <div style={{ width:'55%', height:barH, background:color, borderRadius:'3px 3px 2px 2px' }}/>
            </div>
            <div style={{ fontSize:10, fontWeight:800, color, fontFamily:'DM Mono,monospace' }}>{d.aqi}</div>
          </div>
        )
      })}
    </div>
  )
}

const ChartTip = ({ active, payload, label, T }) => {
  if (!active || !payload?.length) return null
  const val = payload[0]?.value
  return (
    <div style={{ background:T.surface, border:`1px solid ${T.border2}`, borderRadius:10, padding:'9px 13px', boxShadow:T.shadowMd, fontSize:12, fontFamily:'Montserrat,sans-serif' }}>
      <div style={{ fontWeight:700, color:T.text1, marginBottom:3 }}>{label}</div>
      <div style={{ color:getAQIColor(val * 1.6), fontWeight:800, fontFamily:'DM Mono,monospace' }}>
        {val} <span style={{ fontSize:10, fontWeight:400 }}>µg/m³</span>
      </div>
    </div>
  )
}

// ─── Data Disclaimer Modal ────────────────────────────────────────────────
function DataDisclaimer({ T, onClose }) {
  return (
    <div style={{
      position:'fixed', inset:0, zIndex:99999,
      background:'rgba(0,0,0,0.55)', backdropFilter:'blur(4px)',
      display:'flex', alignItems:'center', justifyContent:'center',
      animation:'fadeUp 0.2s ease both',
    }} onClick={onClose}>
      <div onClick={e => e.stopPropagation()} style={{
        background:T.surface, borderRadius:18, width:520, maxWidth:'90vw',
        boxShadow:'0 24px 64px rgba(0,0,0,0.4)', border:`1px solid ${T.border2}`,
        overflow:'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding:'18px 22px 16px', borderBottom:`1px solid ${T.border}`,
          background: T.isDark ? 'rgba(59,130,246,0.06)' : 'rgba(59,130,246,0.04)',
          display:'flex', justifyContent:'space-between', alignItems:'flex-start',
        }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:4 }}>
              <div style={{ width:28, height:28, borderRadius:8, background:'rgba(59,130,246,0.12)', border:'1px solid rgba(59,130,246,0.25)', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
              </div>
              <div style={{ fontSize:14, fontWeight:800, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>About This Data</div>
            </div>
            <div style={{ fontSize:10, color:'#3b82f6', fontFamily:'DM Mono,monospace', fontWeight:600 }}>
              NaviQ Air · Data Transparency Notice
            </div>
          </div>
          <button onClick={onClose} style={{ background:'transparent', border:'none', cursor:'pointer', color:T.text3, padding:4, borderRadius:6 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div style={{ padding:'20px 22px', display:'flex', flexDirection:'column', gap:13 }}>

          {/* LIVE badge explanation */}
          <div style={{ padding:'11px 14px', borderRadius:10, background:'rgba(59,130,246,0.07)', border:'1px solid rgba(59,130,246,0.18)' }}>
            <div style={{ fontSize:11, fontWeight:700, color:'#3b82f6', marginBottom:5, fontFamily:'Montserrat,sans-serif' }}>
              What does "LIVE" mean?
            </div>
            <div style={{ fontSize:11, color:T.text2, lineHeight:1.65, fontFamily:'Montserrat,sans-serif' }}>
              The clock shows your <strong style={{color:T.text1}}>current local time</strong> — it is not a live air quality feed. All AQI and pollutant values are <strong style={{color:T.text1}}>historical averages computed from the CPCB Pune dataset</strong>, representing typical conditions for each hour and month. They do not update in real time.
            </div>
          </div>

          {/* Data source */}
          <div style={{ padding:'11px 14px', borderRadius:10, background:`${T.surface2}`, border:`1px solid ${T.border}` }}>
            <div style={{ fontSize:11, fontWeight:700, color:T.text1, marginBottom:8, fontFamily:'Montserrat,sans-serif' }}>Data Sources</div>
            <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
              {[
                ['CPCB Kaggle Dataset',  '8,010 hourly readings · Pune monitoring station · 2024'],
                ['Daily AQI Records',    '2,922 daily readings · 2017–2024 · 7-year trend analysis'],
                ['Ward AQI Estimates',   'Derived from station data using distance-weighted interpolation'],
                ['ML Predictions',       'XGBoost model trained on above dataset · not a live forecast'],
              ].map(([l,d]) => (
                <div key={l} style={{ display:'flex', gap:10, alignItems:'flex-start' }}>
                  <div style={{ width:5, height:5, borderRadius:'50%', background:'#3b82f6', flexShrink:0, marginTop:5 }}/>
                  <div>
                    <span style={{ fontSize:11, fontWeight:700, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>{l} </span>
                    <span style={{ fontSize:10, color:T.text2, fontFamily:'Montserrat,sans-serif' }}>{d}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Limitation notice */}
          <div style={{ padding:'11px 14px', borderRadius:10, background:'rgba(245,158,11,0.07)', border:'1px solid rgba(245,158,11,0.2)' }}>
            <div style={{ fontSize:11, fontWeight:700, color:'#f59e0b', marginBottom:4, fontFamily:'Montserrat,sans-serif' }}>Limitations</div>
            <div style={{ fontSize:11, color:T.text2, lineHeight:1.65, fontFamily:'Montserrat,sans-serif' }}>
              Ward-level AQI values are <strong style={{color:T.text1}}>estimates based on a single CPCB station</strong>. Actual readings may vary. This tool is a <strong style={{color:T.text1}}>prototype built for AMD Slingshot 2026</strong> and should not be used as a sole basis for health decisions. Consult official CPCB / SAFAR data for authoritative readings.
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{
          padding:'12px 22px', borderTop:`1px solid ${T.border}`,
          display:'flex', alignItems:'center', justifyContent:'space-between',
          background: T.surface2,
        }}>
          <div style={{ fontSize:10, color:T.text3, fontFamily:'DM Mono,monospace' }}>
                               · Wild Impala · AMD Slingshot 2026
          </div>
          <button onClick={onClose} style={{
            padding:'6px 16px', borderRadius:8, border:'none',
            background:'#3b82f6', color:'#fff',
            fontSize:11, fontWeight:700, cursor:'pointer', fontFamily:'Montserrat,sans-serif',
          }}>Got It</button>
        </div>
      </div>
    </div>
  )
}

// ─── Snapshot Bar ─────────────────────────────────────────────────────────
function SnapshotBar({ summary, selectedWard, displayAQI, aqiColor, T }) {
  const [status,  setStatus]  = useState('idle') // idle | loading | done | error
  const [showInfo, setShowInfo] = useState(false)

  const takeScreenshot = async () => {
    setStatus('loading')
    try {
      // Lazy-load html2canvas from CDN if not already present
      if (!window.html2canvas) {
        await new Promise((res, rej) => {
          const s = document.createElement('script')
          s.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js'
          s.onload = res; s.onerror = rej
          document.head.appendChild(s)
        })
      }
      const target = document.querySelector('main') || document.documentElement
      const canvas = await window.html2canvas(target, {
        scale: 2, useCORS: true, allowTaint: true,
        backgroundColor: null, logging: false,
      })
      const a = document.createElement('a')
      const ts = new Date().toISOString().slice(0,16).replace('T','_').replace(':','-')
      a.download = `NaviQ_${selectedWard.replace(/ /g,'_')}_${ts}.png`
      a.href = canvas.toDataURL('image/png')
      a.click()
      setStatus('done')
      setTimeout(() => setStatus('idle'), 2500)
    } catch(e) {
      console.error('Screenshot failed', e)
      setStatus('error')
      setTimeout(() => setStatus('idle'), 2000)
    }
  }

  return (
    <div style={{
      display:'flex', alignItems:'center', justifyContent:'space-between',
      padding:'8px 14px', borderRadius:10,
      background: T.surface, border:`1px solid ${T.border}`,
      boxShadow: T.shadow,
    }}>
      <div style={{ display:'flex', alignItems:'center', gap:10 }}>
        <div style={{ width:8, height:8, borderRadius:'50%', background:aqiColor }}/>
        <span style={{ fontSize:11, fontWeight:700, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>
          {selectedWard} · AQI {displayAQI} · {getAQICategory(displayAQI)}
        </span>
        <span style={{ fontSize:10, color:T.text3, fontFamily:'DM Mono,monospace' }}>
          PM2.5 {summary.pm25_mean.toFixed(0)} µg/m³ · WHO {summary.who_ratio}x · {summary.total_readings.toLocaleString()} readings
        </span>
      </div>
      <div style={{ display:'flex', gap:7 }}>
        <button onClick={takeScreenshot} disabled={status==='loading'} style={{
          display:'flex', alignItems:'center', gap:5,
          padding:'5px 12px', borderRadius:7, border:`1px solid ${T.border2}`,
          background: status==='done' ? 'rgba(34,197,94,0.1)' : status==='error' ? 'rgba(239,68,68,0.08)' : T.surface2,
          color: status==='done' ? '#22c55e' : status==='error' ? '#ef4444' : T.text2,
          fontSize:11, fontWeight:600, cursor: status==='loading' ? 'wait' : 'pointer',
          fontFamily:'Montserrat,sans-serif', transition:'all 0.2s', opacity: status==='loading'?0.6:1,
        }}>
          {status==='loading'
            ? <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" style={{animation:'spin 0.9s linear infinite'}}><path d="M21 12a9 9 0 1 1-6.22-8.56"/></svg> Capturing…</>
            : status==='done'
            ? <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Saved!</>
            : status==='error'
            ? <>⚠ Failed — try again</>
            : <><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg> Save Screenshot</>
          }
        </button>
        <button onClick={() => setShowInfo(true)} style={{
          display:'flex', alignItems:'center', gap:5,
          padding:'5px 10px', borderRadius:7, background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.2)',
          fontSize:10, fontWeight:700, color:'#3b82f6', fontFamily:'DM Mono,monospace',
          cursor:'pointer', transition:'all 0.15s',
        }}>
          <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          LIVE · {new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit',hour12:false})}
        </button>
        {showInfo && <DataDisclaimer T={T} onClose={() => setShowInfo(false)}/>}
      </div>
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────
export default function Dashboard({ selectedWard, setSelectedWard, T }) {
  const [summary,    setSummary]    = useState(null)
  const [pollutants, setPollutants] = useState([])
  const [hourly,     setHourly]     = useState([])
  const [forecast,   setForecast]   = useState([])
  const [wardOrder,  setWardOrder]  = useState('clean')
  const [hovered,    setHovered]    = useState(null)
  const [loading,    setLoading]    = useState(true)

  useEffect(() => {
    Promise.all([fetchSummary(), fetchPollutants(), fetchHourlyPattern(), fetchForecastStrip()])
      .then(([s, p, h, f]) => {
        setSummary(s); setPollutants(p); setHourly(h); setForecast(f); setLoading(false)
      })
  }, [])

  if (loading || !summary) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'60vh', color:T.text3, fontFamily:'DM Mono,monospace', fontSize:13 }}>
      Loading CPCB Dataset...
    </div>
  )

  const selectedWardData = WARDS.find(w => w.name === selectedWard) || WARDS[0]
  const displayAQI  = Math.round(selectedWard === 'Pune City' ? summary.city_aqi : selectedWardData.aqi)
  const aqiColor    = getAQIColor(displayAQI)
  const areaLabel   = selectedWard === 'Pune City' ? 'Pune City' : selectedWard
  const sorted      = [...WARDS].filter(w => w.name !== 'Pune City')
    .sort((a, b) => wardOrder === 'clean' ? a.aqi - b.aqi : b.aqi - a.aqi)

  const card = (extra = {}) => ({
    background:T.surface, border:`1px solid ${T.border}`, borderRadius:14,
    boxShadow:T.shadow, transition:'box-shadow 0.2s,transform 0.2s', ...extra,
  })

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:13 }}>

      {/* ── Snapshot bar ── */}
      <SnapshotBar summary={summary} selectedWard={selectedWard} displayAQI={displayAQI} aqiColor={aqiColor} T={T}/>

      {/* ── Top Row: Hero + Pollutant Cards ── */}
      <div style={{ display:'grid', gridTemplateColumns:'242px 1fr', gap:13, alignItems:'stretch' }}>

        {/* Hero AQI */}
        <div style={{ ...card(), padding:'14px 15px', borderLeft:`3px solid ${aqiColor}`, position:'relative', overflow:'hidden' }}>
          <div style={{ position:'absolute', top:-40, right:-40, width:130, height:130, borderRadius:'50%', background:`radial-gradient(circle,${aqiColor}12 0%,transparent 70%)`, pointerEvents:'none' }}/>
          <div style={{ fontSize:8, fontWeight:700, letterSpacing:'1.4px', textTransform:'uppercase', color:T.text3, fontFamily:'DM Mono,monospace', marginBottom:10 }}>
            AQI · {areaLabel} · 2024 Avg
          </div>
          <div style={{ display:'flex', justifyContent:'center', marginBottom:8 }}>
            <RadialRing value={displayAQI} max={400} size={108} color={aqiColor} T={T}/>
          </div>
          <div style={{ padding:'7px 10px', borderRadius:9, background:`${aqiColor}0d`, border:`1px solid ${aqiColor}25`, fontSize:11, color:aqiColor, fontWeight:500, marginBottom:8, fontFamily:'Montserrat,sans-serif', lineHeight:1.4 }}>
            {displayAQI > 200
              ? 'Avoid All Outdoor Activity. Keep Windows Closed.'
              : displayAQI > 100
                ? 'Limit Outdoor Exertion. Sensitive Groups Stay Indoors.'
                : 'Air Quality Acceptable. Outdoor Activity Is Fine.'}
          </div>
          <div style={{ display:'flex', flexDirection:'column' }}>
            {[
              ['Safest Hour',       `${summary.safe_hour} · ${summary.safe_hour_pm25} µg/m³`, '#22c55e'],
              ['Peak Hour',         `${summary.peak_hour} · ${summary.peak_hour_pm25} µg/m³`, '#ef4444'],
              ['Severe Hours 2024', summary.severe_hours_2024.toLocaleString(),                '#be123c'],
              ['WHO PM2.5 Ratio',   `${summary.who_ratio}x Guideline`,                        '#f59e0b'],
              ['Data Source',       `${summary.total_readings.toLocaleString()} · CPCB Kaggle`, T.text3],
            ].map(([l, v, c]) => (
              <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'4px 0', borderBottom:`1px solid ${T.border}`, fontSize:11 }}>
                <span style={{ color:T.text3, fontFamily:'Montserrat,sans-serif' }}>{l}</span>
                <span style={{ fontWeight:700, color:c, fontFamily:'DM Mono,monospace', fontSize:10 }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Pollutant Cards — 3×2 */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gridTemplateRows:'repeat(2,1fr)', gap:8 }}>
          {pollutants.map((p, i) => {
            const pct    = Math.min(100, p.pct_of_safe || 0)
            const pColor = pct > 80 ? '#ef4444' : pct > 50 ? '#f59e0b' : '#22c55e'
            return (
              <WhoTooltip key={p.key} p={p} T={T}>
                <div style={{
                  ...card({ borderTop:`2px solid ${pColor}`, padding:'10px 12px', cursor:'default' }),
                  animation:`fadeUp 0.3s ${0.04 + i * 0.04}s ease both`,
                  height:'100%',
                }}>
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:6 }}>
                    <div style={{ fontSize:12, fontWeight:700, color:pColor, fontFamily:'DM Mono,monospace' }}>{p.label}</div>
                    <div style={{ fontSize:9, color:T.text3, background:T.surface2, border:`1px solid ${T.border}`, borderRadius:4, padding:'1px 5px', fontFamily:'DM Mono,monospace', userSelect:'none' }}>
                      WHO ↑
                    </div>
                  </div>
                  <div style={{ fontSize:22, fontWeight:800, color:pColor, fontFamily:'DM Mono,monospace', lineHeight:1, marginBottom:2 }}>{p.value}</div>
                  <div style={{ fontSize:9, color:T.text3, marginBottom:5, fontFamily:'DM Mono,monospace' }}>{p.unit} · City Avg</div>
                  <div style={{ height:3, background:T.surface3, borderRadius:2, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${Math.min(pct,100)}%`, background:pColor, borderRadius:2, transition:'width 0.9s' }}/>
                  </div>
                  <div style={{ fontSize:9, color:T.text3, marginTop:3, fontFamily:'DM Mono,monospace' }}>
                    {pct}% Of Safe Limit · {p.who_ratio}x WHO
                  </div>
                </div>
              </WhoTooltip>
            )
          })}
        </div>
      </div>

      {/* ── Bottom Row: Chart + Ward Rankings ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 242px', gap:13, alignItems:'stretch' }}>

        {/* Chart */}
        <div style={{ ...card(), padding:'14px 16px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:14 }}>
            <div>
              <div style={{ fontWeight:700, fontSize:13, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>
                PM2.5 — Real Daily Pattern
              </div>
              <div style={{ fontSize:10, color:T.text2, marginTop:2, fontFamily:'DM Mono,monospace' }}>
                Computed From 8,010 Hourly CPCB Readings · 2024
              </div>
            </div>
            <div style={{ display:'flex', gap:10 }}>
              {[['#22c55e','Safe (< 60)'],['#f59e0b','Caution (60–90)'],['#ef4444','Unsafe (> 90)']].map(([c,l]) => (
                <div key={l} style={{ display:'flex', alignItems:'center', gap:3 }}>
                  <div style={{ width:7, height:7, borderRadius:2, background:c }}/>
                  <span style={{ fontSize:9, color:T.text3, fontFamily:'Montserrat,sans-serif' }}>{l}</span>
                </div>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={hourly} margin={{ top:5, right:42, left:-14, bottom:0 }}>
              <defs>
                <linearGradient id="pmG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.15}/>
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <ReferenceArea y1={0}   y2={60}  fill="#22c55e" fillOpacity={0.03}/>
              <ReferenceArea y1={60}  y2={90}  fill="#f59e0b" fillOpacity={0.04}/>
              <ReferenceArea y1={90}  y2={115} fill="#ef4444" fillOpacity={0.04}/>
              <XAxis dataKey="label" tick={{ fill:T.text3, fontSize:8, fontFamily:'DM Mono,monospace' }} axisLine={false} tickLine={false} interval={3}/>
              <YAxis tick={{ fill:T.text3, fontSize:8 }} axisLine={false} tickLine={false}/>
              <Tooltip content={p => <ChartTip {...p} T={T}/>} cursor={{ stroke:T.border2, strokeWidth:1, strokeDasharray:'4 3' }}/>
              <ReferenceLine y={60} stroke="#22c55e" strokeDasharray="5 4" strokeOpacity={0.5}
                label={{ value:'Safe', fill:'#22c55e', fontSize:8, position:'right', fontFamily:'DM Mono,monospace' }}/>
              <ReferenceLine y={90} stroke="#f59e0b" strokeDasharray="5 4" strokeOpacity={0.5}
                label={{ value:'Caution', fill:'#f59e0b', fontSize:8, position:'right', fontFamily:'DM Mono,monospace' }}/>
              <Area type="monotone" dataKey="pm25" stroke="#3b82f6" strokeWidth={2.5}
                fill="url(#pmG)" dot={false} activeDot={{ r:4, fill:'#3b82f6', strokeWidth:2, stroke:T.surface }}/>
            </AreaChart>
          </ResponsiveContainer>
          <div style={{ display:'flex', gap:6, marginTop:8, padding:'9px 12px', background:T.surface2, borderRadius:9, border:`1px solid ${T.border}` }}>
            {[
              ['Safest Window', summary.safe_hour,                    '#22c55e'],
              ['Peak Window',   summary.peak_hour,                    '#ef4444'],
              ['Daily Avg',     `${Math.round(summary.pm25_mean)} µg/m³`, '#3b82f6'],
              ['WHO Ratio',     `${summary.who_ratio}x Limit`,        '#f59e0b'],
            ].map(([l, v, c]) => (
              <div key={l} style={{ flex:1, textAlign:'center' }}>
                <div style={{ fontSize:8, color:T.text3, textTransform:'uppercase', letterSpacing:'0.4px', fontFamily:'Montserrat,sans-serif', marginBottom:2 }}>{l}</div>
                <div style={{ fontSize:11, fontWeight:700, color:c, fontFamily:'DM Mono,monospace' }}>{v}</div>
              </div>
            ))}
          </div>
          {forecast.length > 0 && <ForecastStrip data={forecast} T={T}/>}
        </div>

        {/* Ward Rankings */}
        <div style={{ ...card(), padding:'16px 13px', display:'flex', flexDirection:'column' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <div style={{ fontWeight:700, fontSize:13, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>
              Ward Rankings
            </div>
            <div style={{ display:'flex', gap:2, background:T.surface2, borderRadius:7, padding:2, border:`1px solid ${T.border}` }}>
              {[['clean','Clean First'],['polluted','Polluted First']].map(([v, l]) => (
                <button key={v} onClick={() => setWardOrder(v)} style={{
                  padding:'3px 7px', borderRadius:5, border:'none', fontSize:9,
                  fontWeight:wardOrder===v?700:400, cursor:'pointer',
                  fontFamily:'Montserrat,sans-serif',
                  background:wardOrder===v?T.surface:'transparent',
                  color:wardOrder===v?T.text1:T.text3,
                  boxShadow:wardOrder===v?T.shadow:'none',
                  transition:'all 0.15s',
                }}>{l}</button>
              ))}
            </div>
          </div>
          <div style={{ flex:1, overflowY:'auto', display:'flex', flexDirection:'column', gap:1 }}>
            {sorted.map((w, i) => {
              const color  = getAQIColor(w.aqi)
              const active = w.name === selectedWard
              const hov    = w.name === hovered
              return (
                <button key={w.name}
                  onClick={() => setSelectedWard(w.name)}
                  onMouseEnter={() => setHovered(w.name)}
                  onMouseLeave={() => setHovered(null)}
                  style={{
                    display:'flex', alignItems:'center', gap:6,
                    padding:'6px 8px', borderRadius:9, cursor:'pointer', width:'100%',
                    border: active ? `1px solid ${color}30` : '1px solid transparent',
                    background: active ? `${color}0d` : hov ? T.surface2 : 'transparent',
                    textAlign:'left', fontFamily:'Montserrat,sans-serif', transition:'all 0.13s',
                  }}>
                  <div style={{ width:16, height:16, borderRadius:4, flexShrink:0, background:active?`${color}20`:T.surface3, display:'flex', alignItems:'center', justifyContent:'center', fontSize:7, fontWeight:800, color:active?color:T.text3, fontFamily:'DM Mono,monospace' }}>
                    {i+1}
                  </div>
                  <div style={{ width:2.5, height:22, borderRadius:2, flexShrink:0, background:active||hov?color:T.border, transition:'background 0.13s' }}/>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:11, fontWeight:active?700:500, color:active?color:T.text1, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                      {w.name}
                    </div>
                    <div style={{ fontSize:9, color:T.text3, marginTop:0.5 }}>{getAQICategory(w.aqi)}</div>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:1 }}>
                    <div style={{ fontSize:12, fontWeight:800, color:active||hov?color:T.text2, fontFamily:'DM Mono,monospace' }}>{w.aqi}</div>
                    <div style={{ fontSize:8, color:w.trend==='up'?'#ef4444':w.trend==='down'?'#22c55e':T.text3 }}>
                      {w.trend==='up'?'↑':w.trend==='down'?'↓':'→'}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
