import { useRef, useEffect, useState } from 'react'

const NAV = [
  { id:'dashboard',     label:'City Overview',     sub:'AQI & Pollutants',   d:'M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 22V12h6v10' },
  { id:'map',           label:'Ward Map',           sub:'Pune Coordinates',   d:'M3 7l6-4 6 4 6-4v14l-6 4-6-4-6 4V7zM9 3v14M15 7v14' },
  { id:'historical',    label:'Historical Patterns',sub:'2017–2024 Data',     d:'M3 3v18h18M18 9l-5 5-4-4-3 3' },
  { id:'attribution',   label:'Source Analysis',    sub:'ML & XGBoost',       d:'M12 2a10 10 0 1 0 0 20A10 10 0 0 0 12 2zM12 8v4l3 3' },
  { id:'interventions', label:'Alerts And Actions', sub:'Recommendations',    d:'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0' },
  { id:'goout',         label:'Should I Go Out?',   sub:'Health Decision',    d:'M22 12h-4l-3 9L9 3l-3 9H2', isNew:true },
]

const TICKER = [
  { label:'City AQI 2024 Avg',   value:'144',               color:'#f59e0b' },
  { label:'PM2.5 Daily Mean',    value:'76 µg/m³',           color:'#f97316' },
  { label:'WHO Ratio',           value:'5.1x',               color:'#ef4444' },
  { label:'Safest Window',       value:'5–7 PM',             color:'#22c55e' },
  { label:'Nov Severe Hours',    value:'559 hrs',            color:'#be123c' },
  { label:'Total Readings',      value:'8,010 hrs',          color:'#3b82f6' },
  { label:'Most Polluted Month', value:'November',           color:'#ef4444' },
  { label:'Best Month',          value:'August',             color:'#22c55e' },
  { label:'COVID Lockdown Drop', value:'24% Apr–Jun 2020',   color:'#22c55e' },
  { label:'Data Source',         value:'CPCB Kaggle 2017–2024', color:'#94a3b8' },
]

// Ward-specific static alerts (2nd alert shown when no time override)
const WARD_ALERTS = {
  'Pune City':    [{ color:'#ef4444', title:'November Most Severe',     msg:'559 severe hrs · Avg AQI 354', pulse:true  },
                   { color:'#f97316', title:'10 AM Daily Peak',          msg:'PM2.5 peaks at 95 µg/m³',     pulse:false }],
  'Bhosari MIDC': [{ color:'#ef4444', title:'Bhosari: Highest AQI',     msg:'AQI 198 · 91% winter days above 200', pulse:true  },
                   { color:'#f97316', title:'PM10 Dominant 10AM–3PM',    msg:'Industrial ops driving daytime spike', pulse:false }],
  'Pimpri':       [{ color:'#ef4444', title:'Pimpri: Industrial Risk',   msg:'AQI 168 · Auto-belt CO elevated',    pulse:true  },
                   { color:'#f97316', title:'Morning Rush 7–10 AM',      msg:'NH48 corridor drives morning spike',  pulse:false }],
  'Hadapsar':     [{ color:'#ef4444', title:'Hadapsar: NH65 Peak',       msg:'AQI 156 · Vehicular 8–11 AM',        pulse:true  },
                   { color:'#f59e0b', title:'Evening Rebound 7–9 PM',    msg:'PM2.5 rising after 6 PM',            pulse:false }],
  'Chinchwad':    [{ color:'#f97316', title:'Chinchwad: Mixed Zone',     msg:'AQI 145 · Industrial + vehicular',   pulse:true  },
                   { color:'#f59e0b', title:'PM10 Corr 0.81',            msg:'Strongest source signal in dataset', pulse:false }],
  'Dhanori':      [{ color:'#f59e0b', title:'Dhanori: Crop Burning',     msg:'NH3 spike Oct–Dec · AQI 138',        pulse:true  },
                   { color:'#f97316', title:'Evening Risk Oct–Dec',      msg:'Burning peaks 6–9 PM harvest season',pulse:false }],
  'Kondhwa':      [{ color:'#f59e0b', title:'Kondhwa: Dust Source',      msg:'AQI 132 · PM10:PM2.5 elevated',      pulse:false },
                   { color:'#22c55e', title:'Cleaner Than PCMC Avg',     msg:'Southern belt improving trend',       pulse:false }],
  'Katraj':       [{ color:'#f59e0b', title:'Katraj: NH48 Impact',       msg:'AQI 128 · Interchange area',         pulse:false },
                   { color:'#22c55e', title:'Improving Year-on-Year',    msg:'One of faster-improving wards',       pulse:false }],
  'Sinhagad Rd':  [{ color:'#f59e0b', title:'Sinhagad: Dust + Traffic', msg:'AQI 121 · Mixed source profile',     pulse:false },
                   { color:'#22c55e', title:'Afternoon Safe Window',     msg:'3–6 PM generally stays below 60',    pulse:false }],
  'Viman Nagar':  [{ color:'#f59e0b', title:'Viman Nagar: Airport Rd',  msg:'AQI 115 · Road congestion impact',   pulse:false },
                   { color:'#22c55e', title:'Improving Trend',           msg:'Down from 2022 peak · CPCB data',    pulse:false }],
  'Shivajinagar': [{ color:'#f59e0b', title:'Shivajinagar: Dense CBD',  msg:'AQI 108 · Traffic but dispersing',   pulse:false },
                   { color:'#22c55e', title:'Evening Clears',            msg:'PM2.5 drops below 60 by 5 PM',       pulse:false }],
  'Ambegaon':     [{ color:'#84cc16', title:'Ambegaon: Moderate',        msg:'AQI 102 · Dust source dominant',     pulse:false },
                   { color:'#22c55e', title:'Monsoon Clean',             msg:'Jun–Sep consistently below 60',       pulse:false }],
  'Wakad':        [{ color:'#22c55e', title:'Wakad: Suburban',           msg:'AQI 98 · Far from industrial belt',  pulse:false },
                   { color:'#22c55e', title:'Best Commute Window',       msg:'5–7 PM safest for cyclists',         pulse:false }],
  'Kothrud':      [{ color:'#22c55e', title:'Kothrud: Residential',      msg:'AQI 94 · Western corridor',          pulse:false },
                   { color:'#22c55e', title:'Safe For Morning Walk',     msg:'Below 60 µg/m³ most afternoons',     pulse:false }],
  'Baner':        [{ color:'#22c55e', title:'Baner: IT Suburb',          msg:'AQI 88 · Lower vehicular density',   pulse:false },
                   { color:'#22c55e', title:'Good Outdoor Window',       msg:'3–7 PM safe for most activities',    pulse:false }],
  'Aundh':        [{ color:'#22c55e', title:'Aundh: Cleanest Ward',      msg:'AQI 82 · Best in dataset 2024',      pulse:false },
                   { color:'#22c55e', title:'Best For Outdoor Sport',    msg:'Morning PM2.5 ~55 µg/m³ — OK',       pulse:false }],
}

function fmtHour(h) {
  if (h === 0) return '12 AM'
  if (h < 12)  return `${h} AM`
  if (h === 12) return '12 PM'
  return `${h-12} PM`
}

function getTimeAlert(ward, hour) {
  const label = ward === 'Pune City' ? 'City' : ward
  if (hour >= 8 && hour <= 11)
    return { color:'#ef4444', title:`${label}: Rush Hour Now`,    msg:`CO + NO₂ above daily avg · ${fmtHour(hour)} peak`, pulse:true  }
  if (hour >= 15 && hour <= 19)
    return { color:'#22c55e', title:'Cleanest Window Now',         msg:`${fmtHour(hour)} — best time out today`,           pulse:false }
  if (hour >= 20 || hour <= 5)
    return { color:'#f59e0b', title:'Night: Inversion Layer',      msg:'PM2.5 trapped near ground · Close windows',        pulse:false }
  return   { color:'#3b82f6', title:'Midday: Industrial Active',   msg:'Factory ops ongoing · Moderate caution',           pulse:false }
}

function DotGridLogo({ size=34 }) {
  const dots = [
    { x:0, y:0, color:'#22c55e' },
    { x:1, y:0, color:'#f59e0b', ring:true },
    { x:0, y:1, color:'#f97316' },
    { x:1, y:1, color:'#ef4444' },
  ]
  const d   = Math.round(size * 0.38)
  const gap = Math.round(size * 0.12)
  const r   = Math.round(d / 2)
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {dots.map((dot, i) => {
        const cx = dot.x * (d + gap) + r
        const cy = dot.y * (d + gap) + r
        return (
          <g key={i}>
            <circle cx={cx} cy={cy} r={r} fill={dot.color} opacity={0.9}/>
            {dot.ring && <circle cx={cx} cy={cy} r={r-3} fill="#fff" opacity={0.5}/>}
            {dot.ring && <circle cx={cx} cy={cy} r={r-6} fill={dot.color} opacity={0.9}/>}
          </g>
        )
      })}
    </svg>
  )
}

export default function Sidebar({ activePage, setActivePage, T, selectedWard }) {
  const trackRef = useRef(null)
  const rafRef   = useRef(null)
  const [offset, setOffset] = useState(0)
  const [hour,   setHour]   = useState(new Date().getHours())

  useEffect(() => {
    const iv = setInterval(() => setHour(new Date().getHours()), 60000)
    return () => clearInterval(iv)
  }, [])

  useEffect(() => {
    const tick = () => {
      setOffset(p => {
        if (!trackRef.current) return p
        const half = trackRef.current.scrollWidth / 2
        return p >= half ? 0 : p + 0.38
      })
      rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafRef.current)
  }, [])

  const items    = [...TICKER, ...TICKER]
  const wardKey  = WARD_ALERTS[selectedWard] ? selectedWard : 'Pune City'
  const baseAlerts = WARD_ALERTS[wardKey]
  const timeAlert  = getTimeAlert(wardKey, hour)
  // Rush hour (8–11) or clean window (15–19): show time alert as first
  const showTimeFirst = (hour >= 8 && hour <= 11) || (hour >= 15 && hour <= 19)
  const alerts = showTimeFirst ? [timeAlert, baseAlerts[0]] : baseAlerts

  return (
    <aside style={{ width:220, minWidth:220, background:T.nav, borderRight:`1px solid ${T.navBorder}`, display:'flex', flexDirection:'column', transition:'background 0.3s' }}>

      {/* Logo */}
      <div style={{ padding:'14px 14px 12px', borderBottom:`1px solid ${T.navBorder}` }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <div style={{ flexShrink:0, filter:'drop-shadow(0 2px 6px rgba(0,0,0,0.12))' }}>
            <DotGridLogo size={34}/>
          </div>
          <div>
            <div style={{ fontWeight:800, fontSize:16, color:T.text1, letterSpacing:'-0.5px', fontFamily:'Montserrat,sans-serif', lineHeight:1 }}>
              NaviQ <span style={{ color:'#3b82f6' }}>Air</span>
            </div>
            <div style={{ fontSize:9, color:T.text3, fontWeight:500, letterSpacing:'0.3px', marginTop:2, fontFamily:'Montserrat,sans-serif' }}>
              Navigate Your Air
            </div>
          </div>
        </div>
      </div>

      {/* Scrolling ticker */}
      <div style={{ height:24, background:T.ticker, borderBottom:`1px solid ${T.tickerBorder}`, overflow:'hidden', display:'flex', alignItems:'center', position:'relative', flexShrink:0 }}>
        <div style={{ position:'absolute',left:0,top:0,bottom:0,width:14,zIndex:2,background:`linear-gradient(to right,${T.ticker},transparent)`,pointerEvents:'none' }}/>
        <div style={{ position:'absolute',right:0,top:0,bottom:0,width:14,zIndex:2,background:`linear-gradient(to left,${T.ticker},transparent)`,pointerEvents:'none' }}/>
        <div ref={trackRef} style={{ display:'flex', alignItems:'center', transform:`translateX(-${offset}px)`, whiteSpace:'nowrap', willChange:'transform' }}>
          {items.map((item, i) => (
            <span key={i} style={{ display:'inline-flex', alignItems:'center', gap:4, padding:'0 11px' }}>
              <span style={{ fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace' }}>{item.label}</span>
              <span style={{ fontSize:10, fontWeight:700, color:item.color, fontFamily:'DM Mono,monospace' }}>{item.value}</span>
              <span style={{ width:2, height:2, borderRadius:'50%', background:T.border2, display:'inline-block', marginLeft:4 }}/>
            </span>
          ))}
        </div>
      </div>

      {/* Nav */}
      <nav style={{ padding:'10px 8px', flex:1, overflowY:'auto' }}>
        <div style={{ fontSize:8, fontWeight:700, letterSpacing:'1.2px', textTransform:'uppercase', color:T.text3, padding:'0 8px', marginBottom:5, fontFamily:'DM Mono,monospace' }}>
          Menu
        </div>
        {NAV.map((item, idx) => {
          const active = activePage === item.id
          return (
            <button key={item.id} onClick={() => setActivePage(item.id)}
              style={{
                width:'100%', display:'flex', alignItems:'center', gap:8,
                padding:'8px 10px', borderRadius:9, marginBottom:1,
                background: active ? T.navActive : 'transparent',
                color: active ? T.navText : T.text2,
                fontWeight: active ? 700 : 500,
                fontSize:12, cursor:'pointer', border:'none', textAlign:'left',
                fontFamily:'Montserrat,sans-serif', transition:'all 0.15s',
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.background = T.surface2 }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent' }}
            >
              <span style={{ opacity:active?1:0.5, flexShrink:0 }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  {item.d.split('M').filter(Boolean).map((seg, i) => <path key={i} d={'M'+seg}/>)}
                </svg>
              </span>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ lineHeight:1.2, fontSize:12, display:'flex', alignItems:'center', gap:5 }}>
                  {item.label}
                  {item.isNew && (
                    <span style={{ fontSize:7, fontWeight:800, color:'#22c55e', background:'rgba(34,197,94,0.12)', border:'1px solid rgba(34,197,94,0.25)', borderRadius:3, padding:'1px 4px', fontFamily:'DM Mono,monospace' }}>
                      NEW
                    </span>
                  )}
                </div>
                <div style={{ fontSize:9, color:T.text3, marginTop:1, fontFamily:'DM Mono,monospace', fontWeight:400 }}>
                  {item.sub}
                </div>
              </div>
              <div style={{ fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace', opacity:0.35 }}>
                {idx+1}
              </div>
            </button>
          )
        })}
      </nav>

      {/* Data Insights — dynamic by ward + time */}
      <div style={{ padding:'0 8px 10px', flexShrink:0 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'0 8px', marginBottom:7 }}>
          <div style={{ fontSize:8, fontWeight:700, letterSpacing:'1.2px', textTransform:'uppercase', color:T.text3, fontFamily:'DM Mono,monospace' }}>
            Data Insights
          </div>
          <div style={{ fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace' }}>
            {fmtHour(hour)}
          </div>
        </div>
        {alerts.map((a, i) => (
          <div key={i} style={{ background:`${a.color}09`, border:`1px solid ${a.color}22`, borderRadius:8, padding:'8px 10px', marginBottom:5 }}>
            <div style={{ display:'flex', alignItems:'center', gap:5, marginBottom:2 }}>
              <div className={a.pulse?'blink':''} style={{ width:5, height:5, borderRadius:'50%', background:a.color, flexShrink:0 }}/>
              <span style={{ fontSize:10, fontWeight:700, color:a.color, fontFamily:'Montserrat,sans-serif' }}>{a.title}</span>
            </div>
            <div style={{ fontSize:10, color:T.text2, fontFamily:'Montserrat,sans-serif' }}>{a.msg}</div>
            <div style={{ fontSize:8, color:T.text3, marginTop:2, fontFamily:'DM Mono,monospace' }}>Source: CPCB 2024</div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{ padding:'9px 14px', borderTop:`1px solid ${T.navBorder}`, display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
        <div>
          <div style={{ fontSize:8, color:T.text3, fontWeight:600, letterSpacing:'0.8px', fontFamily:'DM Mono,monospace' }}>BUILT FOR</div>
          <div style={{ fontSize:10, fontWeight:700, color:'#ef4444', letterSpacing:'0.2px', marginTop:1, fontFamily:'Montserrat,sans-serif' }}>AMD Slingshot 2026</div>
        </div>
        <div style={{ fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace', textAlign:'right', opacity:0.35 }}>D=dark<br/>1–6=nav</div>
      </div>
    </aside>
  )
}
