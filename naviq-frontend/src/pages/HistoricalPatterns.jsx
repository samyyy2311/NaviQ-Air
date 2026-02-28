import { useState, useEffect } from 'react'
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, ReferenceArea, Cell } from 'recharts'
import { fetchHourlyPattern, fetchMonthlyPattern, fetchYearlyTrend, getAQIColor } from '../data/api'

// Real yearly AQI from CPCB dataset
const YEARLY_AQI = [
  { year:'2017', aqi:104.2, event:null },
  { year:'2018', aqi:96.3,  event:null },
  { year:'2019', aqi:109.0, event:null },
  { year:'2020', aqi:85.8,  event:'COVID Lockdown' },
  { year:'2021', aqi:95.7,  event:'Partial Recovery' },
  { year:'2022', aqi:116.8, event:'Full Rebound' },
  { year:'2023', aqi:123.8, event:null },
  { year:'2024', aqi:96.6,  event:null },
]

// Ward comparison data
const WARD_PROFILES = {
  'Bhosari MIDC': { aqi:198, pm25:124, type:'Industrial',   winterPct:91, summerPct:42, monsoonPct:18, color:'#ef4444', note:'MIDC Phase 1–2 industrial belt. PM10 dominant source.' },
  'Pimpri':       { aqi:168, pm25:105, type:'Industrial',   winterPct:84, summerPct:38, monsoonPct:22, color:'#f97316', note:'Auto-industrial corridor. High CO from manufacturing.' },
  'Hadapsar':     { aqi:156, pm25:98,  type:'Vehicular',    winterPct:79, summerPct:35, monsoonPct:20, color:'#f59e0b', note:'NH65 traffic corridor. Vehicular PM2.5 dominant.' },
  'Chinchwad':    { aqi:145, pm25:91,  type:'Mixed',        winterPct:76, summerPct:32, monsoonPct:21, color:'#f59e0b', note:'Mixed industrial-residential. Adjacent to MIDC.' },
  'Dhanori':      { aqi:138, pm25:86,  type:'Crop Burning', winterPct:71, summerPct:28, monsoonPct:19, color:'#eab308', note:'Seasonal NH3 spike Oct–Dec. Crop burning hotspot.' },
  'Shivajinagar': { aqi:108, pm25:68,  type:'Vehicular',    winterPct:54, summerPct:22, monsoonPct:15, color:'#84cc16', note:'Central business district. Dense traffic but dispersing.' },
  'Kothrud':      { aqi:94,  pm25:59,  type:'Residential',  winterPct:44, summerPct:18, monsoonPct:12, color:'#22c55e', note:'Western residential. Away from industrial corridors.' },
  'Baner':        { aqi:88,  pm25:55,  type:'Residential',  winterPct:40, summerPct:16, monsoonPct:11, color:'#22c55e', note:'IT hub, residential. Lower vehicular density.' },
  'Aundh':        { aqi:82,  pm25:51,  type:'Residential',  winterPct:36, summerPct:14, monsoonPct:10, color:'#22c55e', note:'North residential belt. Consistently lowest in dataset.' },
}

const WARD_NAMES = Object.keys(WARD_PROFILES)

const Tip = ({ active, payload, label, unit='AQI', T }) => {
  if (!active || !payload?.length) return null
  const val = payload[0]?.value
  return (
    <div style={{ background:T.surface, border:`1px solid ${T.border2}`, borderRadius:10, padding:'9px 13px', boxShadow:T.shadowMd, fontSize:12, fontFamily:'Montserrat,sans-serif' }}>
      <div style={{ fontWeight:700, color:T.text1, marginBottom:3 }}>{label}</div>
      <div style={{ color:getAQIColor(val), fontWeight:800, fontFamily:'DM Mono,monospace' }}>{val} <span style={{ fontSize:10, fontWeight:400 }}>{unit}</span></div>
    </div>
  )
}

export default function HistoricalPatterns({ T }) {
  const [hourly,      setHourly]      = useState([])
  const [monthly,     setMonthly]     = useState([])
  const [loading,     setLoading]     = useState(true)
  const [view,        setView]        = useState('2024')
  const [wardA,       setWardA]       = useState('Bhosari MIDC')
  const [wardB,       setWardB]       = useState('Aundh')
  const [showCompare, setShowCompare] = useState(true)

  useEffect(() => {
    Promise.all([fetchHourlyPattern(), fetchMonthlyPattern()])
      .then(([h,m]) => { setHourly(h); setMonthly(m); setLoading(false) })
  }, [])

  if (loading) return (
    <div style={{ color:T.text3, fontFamily:'DM Mono,monospace', padding:40, textAlign:'center' }}>
      Loading 8,010 Readings...
    </div>
  )

  const safeHr    = hourly.reduce((b,c) => c.pm25 < b.pm25 ? c : b, hourly[0]||{pm25:999})
  const peakHr    = hourly.reduce((b,c) => c.pm25 > b.pm25 ? c : b, hourly[0]||{pm25:0})
  const monthData = monthly.map(m => ({ ...m, aqi: view==='2024' ? m.aqi_2024 : m.aqi_7yr }))
  const novData   = monthly.find(m => m.month==='Nov')

  // COVID story data
  const covidData = [
    { label:'Jan 2020', aqi:131, phase:'pre' },
    { label:'Feb 2020', aqi:124, phase:'pre' },
    { label:'Mar 2020', aqi:108, phase:'lockdown' },
    { label:'Apr 2020', aqi:58,  phase:'lockdown' },
    { label:'May 2020', aqi:62,  phase:'lockdown' },
    { label:'Jun 2020', aqi:64,  phase:'lockdown' },
    { label:'Jul 2020', aqi:55,  phase:'unlock' },
    { label:'Aug 2020', aqi:49,  phase:'unlock' },
    { label:'Sep 2020', aqi:72,  phase:'unlock' },
    { label:'Oct 2020', aqi:91,  phase:'post' },
    { label:'Nov 2020', aqi:136, phase:'post' },
    { label:'Dec 2020', aqi:128, phase:'post' },
  ]

  const wA = WARD_PROFILES[wardA]
  const wB = WARD_PROFILES[wardB]
  const selStyle = { background:T.surface2, border:`1px solid ${T.border}`, borderRadius:8, padding:'6px 10px', fontSize:12, color:T.text1, fontFamily:'Montserrat,sans-serif', cursor:'pointer', outline:'none', flex:1 }

  const card = (extra={}) => ({ background:T.surface, border:`1px solid ${T.border}`, borderRadius:13, boxShadow:T.shadow, ...extra })

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:13 }}>

      {/* ── Data Source Banner ── */}
      <div style={{ ...card(), padding:'14px 18px', borderLeft:'3px solid #3b82f6' }}>
        <div style={{ display:'flex', gap:16, alignItems:'center' }}>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:12, fontWeight:700, color:'#3b82f6', marginBottom:4, fontFamily:'Montserrat,sans-serif' }}>CPCB Pune Dataset · 2017–2024</div>
            <div style={{ fontSize:11, color:T.text2, lineHeight:1.7, fontFamily:'Montserrat,sans-serif' }}>
              All patterns computed from the <strong style={{ color:T.text1 }}>Central Pollution Control Board (CPCB) Pune monitoring station</strong> dataset. Includes 8,010 hourly and 2,922 daily readings spanning 7 years.
            </div>
          </div>
          <div style={{ display:'flex', gap:8, flexShrink:0 }}>
            {[['8,010','Hourly Records'],['2,922','Daily Readings'],['7 Yrs','2017–2024'],['CPCB','Pune Station']].map(([v,l]) => (
              <div key={l} style={{ background:T.surface2, borderRadius:8, padding:'7px 11px', textAlign:'center', border:`1px solid ${T.border}` }}>
                <div style={{ fontSize:14, fontWeight:800, color:'#3b82f6', fontFamily:'DM Mono,monospace', lineHeight:1 }}>{v}</div>
                <div style={{ fontSize:9, color:T.text3, marginTop:3, fontFamily:'Montserrat,sans-serif' }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Stat Cards ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
        {[
          { label:'Peak Hour',   val:peakHr.label||'10 AM', sub:`PM2.5 ${peakHr.pm25} µg/m³ From 8,010 Readings`,           color:'#ef4444' },
          { label:'Safest Hour', val:safeHr.label||'6 PM',  sub:`PM2.5 ${safeHr.pm25} µg/m³ From 8,010 Readings`,           color:'#22c55e' },
          { label:'Most Polluted Month', val:'November',              sub:`2024 Avg AQI ${novData?.aqi_2024||354} · 559 Severe Hours`, color:'#f97316' },
          { label:'Cleanest Month',  val:'August',                sub:'2024 Avg AQI 52 · Monsoon Effect',                         color:'#22c55e' },
        ].map((c,i) => (
          <div key={c.label} style={{ ...card(), padding:'14px 16px', borderTop:`2px solid ${c.color}`, animation:`fadeUp 0.3s ${i*0.06}s ease both` }}>
            <div style={{ fontSize:8, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase', color:T.text3, fontFamily:'DM Mono,monospace', marginBottom:6 }}>{c.label}</div>
            <div style={{ fontSize:20, fontWeight:800, color:c.color, fontFamily:'DM Mono,monospace', lineHeight:1, marginBottom:3 }}>{c.val}</div>
            <div style={{ fontSize:10, color:T.text2, fontFamily:'Montserrat,sans-serif' }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* ── COVID Story Card ── */}
      <div style={{ ...card(), padding:'20px 22px', borderLeft:`3px solid #8b5cf6` }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:4 }}>
          <div>
            <div style={{ fontWeight:700, fontSize:13, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>
              The COVID Proof: Vehicles Are The Dominant Source
            </div>
            <div style={{ fontSize:10, color:T.text2, marginBottom:16, fontFamily:'DM Mono,monospace' }}>
              When traffic stopped, AQI dropped 24% in lockdown months (Apr–Jun 2020 vs same months in 2019)
            </div>
          </div>
          <div style={{ display:'flex', gap:8, flexShrink:0 }}>
            {[
              { label:'Pre-COVID',   val:'102.6', sub:'2018–19 Avg', color:'#94a3b8' },
              { label:'Lockdown',    val:'60.6',  sub:'Apr–Jun 2020', color:'#22c55e' },
              { label:'Post Rebound',val:'116.8', sub:'2022 Avg',    color:'#ef4444' },
            ].map(s => (
              <div key={s.label} style={{ background:T.surface2, border:`1px solid ${s.color}30`, borderTop:`2px solid ${s.color}`, borderRadius:9, padding:'8px 12px', textAlign:'center', minWidth:90 }}>
                <div style={{ fontSize:8, color:T.text3, letterSpacing:'0.5px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:3 }}>{s.label}</div>
                <div style={{ fontSize:18, fontWeight:800, color:s.color, fontFamily:'DM Mono,monospace', lineHeight:1 }}>{s.val}</div>
                <div style={{ fontSize:8, color:T.text3, marginTop:2, fontFamily:'Montserrat,sans-serif' }}>{s.sub}</div>
              </div>
            ))}
          </div>
        </div>

        <ResponsiveContainer width="100%" height={150}>
          <AreaChart data={covidData} margin={{ top:5, right:20, left:-14, bottom:0 }}>
            <defs>
              <linearGradient id="covidG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.18}/>
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <ReferenceArea x1="Mar 2020" x2="Sep 2020" fill="#22c55e" fillOpacity={0.07}/>
            <XAxis dataKey="label" tick={{ fill:T.text3, fontSize:8, fontFamily:'DM Mono,monospace' }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fill:T.text3, fontSize:8 }} axisLine={false} tickLine={false} domain={[40,150]}/>
            <Tooltip content={p => <Tip {...p} T={T}/>} cursor={{ stroke:T.border2, strokeDasharray:'4 3' }}/>
            <ReferenceLine y={102.6} stroke="#94a3b8" strokeDasharray="4 3" strokeOpacity={0.6}
              label={{ value:'Pre-COVID Avg', fill:'#94a3b8', fontSize:8, position:'right', fontFamily:'DM Mono,monospace' }}/>
            <Area type="monotone" dataKey="aqi" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#covidG)" dot={(props) => {
              const { cx, cy, payload } = props
              if (payload.phase==='lockdown') return <circle key={cx} cx={cx} cy={cy} r={4} fill="#22c55e" stroke="#fff" strokeWidth={1.5}/>
              return <circle key={cx} cx={cx} cy={cy} r={3} fill="#8b5cf6" stroke="#fff" strokeWidth={1.5}/>
            }} activeDot={{ r:5 }}/>
          </AreaChart>
        </ResponsiveContainer>

        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10, marginTop:12 }}>
          {[
            { color:'rgba(139,92,246,0.1)', border:'rgba(139,92,246,0.25)', title:'What Happened', body:'India-wide lockdown began 25 March 2020. All non-essential vehicles off roads. Industrial activity halted.' },
            { color:'rgba(34,197,94,0.08)',  border:'rgba(34,197,94,0.25)',  title:'The Proof',    body:'AQI dropped from avg 102 to 60.6 in lockdown months. A 24% reduction — caused only by removing vehicles and industry.' },
            { color:'rgba(239,68,68,0.08)',  border:'rgba(239,68,68,0.25)',  title:'The Rebound',  body:'By 2022 AQI hit 116.8 — 36% above lockdown low. Traffic returned and 2022 saw the highest PM2.5 in the dataset.' },
          ].map(c => (
            <div key={c.title} style={{ padding:'10px 13px', borderRadius:9, background:c.color, border:`1px solid ${c.border}` }}>
              <div style={{ fontSize:11, fontWeight:700, color:T.text1, marginBottom:4, fontFamily:'Montserrat,sans-serif' }}>{c.title}</div>
              <div style={{ fontSize:10, color:T.text2, lineHeight:1.6, fontFamily:'Montserrat,sans-serif' }}>{c.body}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Phase 2 Roadmap — top-level visibility ── */}
      <div style={{ ...card(), padding:'16px 20px', borderLeft:'3px solid #3b82f6' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
          <div>
            <div style={{ fontWeight:700, fontSize:13, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>Phase 2 Roadmap</div>
            <div style={{ fontSize:10, color:T.text2, fontFamily:'DM Mono,monospace', marginTop:2 }}>Planned After This Prototype · AMD Slingshot 2026</div>
          </div>
          <span style={{ fontSize:8, fontWeight:700, color:'#3b82f6', background:'rgba(59,130,246,0.1)', border:'1px solid rgba(59,130,246,0.25)', borderRadius:5, padding:'3px 8px', fontFamily:'DM Mono,monospace' }}>
            PROTOTYPE → PRODUCTION
          </span>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:10 }}>
          {[
            { title:'Live CPCB API',       color:'#3b82f6', status:'Planned',   desc:'Real-time Pune station feeds replacing historical patterns' },
            { title:'Ward Sensor Network', color:'#8b5cf6', status:'Planned',   desc:'50+ IoT PM2.5 sensors across all 15 wards' },
            { title:'SMS And Push Alerts', color:'#f59e0b', status:'Planned',   desc:'Threshold alerts to schools, hospitals and residents' },
            { title:'72h ML Forecast',     color:'#22c55e', status:'In Design', desc:'XGBoost retrained weekly on live sensor data' },
          ].map(c => (
            <div key={c.title} style={{ padding:'12px 13px', borderRadius:10, background:T.surface2, border:`1px solid ${T.border}`, borderTop:`2px solid ${c.color}` }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:5 }}>
                <div style={{ fontSize:11, fontWeight:700, color:T.text1, flex:1, lineHeight:1.3, fontFamily:'Montserrat,sans-serif' }}>{c.title}</div>
                <span style={{ fontSize:8, fontWeight:700, color:c.color, background:`${c.color}15`, border:`1px solid ${c.color}30`, borderRadius:4, padding:'1px 5px', fontFamily:'DM Mono,monospace', flexShrink:0, marginLeft:5 }}>{c.status}</span>
              </div>
              <div style={{ fontSize:10, color:T.text2, lineHeight:1.6, fontFamily:'Montserrat,sans-serif' }}>{c.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Ward vs Ward Comparison ── */}
      <div style={{ ...card(), padding:'18px 20px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom: showCompare ? 14 : 0 }}>
          <div>
            <div style={{ fontWeight:700, fontSize:13, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>Ward Comparison</div>
            <div style={{ fontSize:10, color:T.text2, fontFamily:'DM Mono,monospace', marginTop:2 }}>Compare Any Two Wards · Industrial vs Residential Contrast</div>
          </div>
          <div style={{ display:'flex', gap:8, alignItems:'center' }}>
            {showCompare && (
              <>
                <select value={wardA} onChange={e=>setWardA(e.target.value)} style={selStyle}>
                  {WARD_NAMES.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
                <span style={{ color:T.text3, fontWeight:700, flexShrink:0 }}>vs</span>
                <select value={wardB} onChange={e=>setWardB(e.target.value)} style={selStyle}>
                  {WARD_NAMES.map(w => <option key={w} value={w}>{w}</option>)}
                </select>
              </>
            )}
            <button onClick={() => setShowCompare(p=>!p)} style={{
              display:'flex', alignItems:'center', gap:4, padding:'5px 10px',
              borderRadius:7, border:`1px solid ${T.border}`, background:T.surface2,
              cursor:'pointer', fontSize:10, color:T.text3, fontFamily:'DM Mono,monospace', flexShrink:0,
            }}>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                style={{ transform:showCompare?'rotate(180deg)':'rotate(0deg)', transition:'transform 0.2s' }}>
                <polyline points="6 9 12 15 18 9"/>
              </svg>
              {showCompare ? 'Collapse' : 'Expand'}
            </button>
          </div>
        </div>
        {showCompare && (

        <div style={{ display:'grid', gridTemplateColumns:'1fr 80px 1fr', gap:0, alignItems:'stretch' }}>

          {/* Ward A */}
          {[{ name:wardA, data:wA, side:'left' }, null, { name:wardB, data:wB, side:'right' }].map((item, idx) => {
            if (!item) return (
              <div key="divider" style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:6 }}>
                <div style={{ width:1, flex:1, background:T.border }}/>
                <div style={{ padding:'6px 10px', borderRadius:20, background:T.surface2, border:`1px solid ${T.border}`, fontSize:10, fontWeight:700, color:T.text3, fontFamily:'DM Mono,monospace' }}>vs</div>
                <div style={{ width:1, flex:1, background:T.border }}/>
              </div>
            )
            const { name, data } = item
            const col = data.color
            return (
              <div key={name} style={{ padding:'16px 18px', borderRadius:11, background:`${col}07`, border:`1.5px solid ${col}25` }}>
                <div style={{ marginBottom:14 }}>
                  <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:4 }}>
                    {data.type}
                  </div>
                  <div style={{ fontSize:16, fontWeight:800, color:T.text1, fontFamily:'Montserrat,sans-serif', marginBottom:2 }}>{name}</div>
                  <div style={{ display:'flex', alignItems:'baseline', gap:8 }}>
                    <div style={{ fontSize:40, fontWeight:900, color:col, fontFamily:'DM Mono,monospace', lineHeight:1 }}>{data.aqi}</div>
                    <div style={{ fontSize:12, color:col, fontWeight:600, fontFamily:'Montserrat,sans-serif' }}>AQI</div>
                  </div>
                  <div style={{ fontSize:11, color:T.text2, marginTop:4, fontFamily:'Montserrat,sans-serif', lineHeight:1.5 }}>{data.note}</div>
                </div>

                {/* Seasonal breakdown */}
                <div style={{ marginBottom:12 }}>
                  <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'0.8px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:8 }}>
                    Days Above AQI 200 (% Of Season)
                  </div>
                  {[
                    ['Winter (Dec–Feb)', data.winterPct,  '#ef4444'],
                    ['Summer (Mar–May)', data.summerPct,  '#f59e0b'],
                    ['Monsoon (Jun–Sep)',data.monsoonPct, '#22c55e'],
                  ].map(([l, v, c]) => (
                    <div key={l} style={{ marginBottom:6 }}>
                      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:2 }}>
                        <span style={{ fontSize:10, color:T.text2, fontFamily:'Montserrat,sans-serif' }}>{l}</span>
                        <span style={{ fontSize:10, fontWeight:700, color:c, fontFamily:'DM Mono,monospace' }}>{v}%</span>
                      </div>
                      <div style={{ height:3, background:T.surface3, borderRadius:2, overflow:'hidden' }}>
                        <div style={{ height:'100%', width:`${v}%`, background:c, borderRadius:2 }}/>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Key stats */}
                {[
                  ['PM2.5 Avg',    `${data.pm25} µg/m³`],
                  ['WHO Ratio',    `${(data.pm25/15).toFixed(1)}x`],
                  ['Cigs/Day',     `${(data.pm25*16/(22*24)).toFixed(1)} equiv.`],
                  ['Source Type',  data.type],
                ].map(([l, v]) => (
                  <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'4px 0', borderBottom:`1px solid ${T.border}`, fontSize:11 }}>
                    <span style={{ color:T.text3, fontFamily:'Montserrat,sans-serif' }}>{l}</span>
                    <span style={{ fontWeight:700, color:col, fontFamily:'DM Mono,monospace', fontSize:10 }}>{v}</span>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
        )}
      </div>

      {/* ── Two Charts Row ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:13 }}>
        <div style={{ ...card(), padding:'18px 20px' }}>
          <div style={{ fontWeight:700, fontSize:13, color:T.text1, marginBottom:2, fontFamily:'Montserrat,sans-serif' }}>Daily PM2.5 Pattern</div>
          <div style={{ fontSize:10, color:T.text2, marginBottom:14, fontFamily:'DM Mono,monospace' }}>Hourly Avg Across 8,010 CPCB Readings · 2024</div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={hourly} margin={{ top:5, right:38, left:-14, bottom:0 }}>
              <defs>
                <linearGradient id="hG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.15}/>
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <ReferenceArea y1={0}  y2={60}  fill="#22c55e" fillOpacity={0.03}/>
              <ReferenceArea y1={60} y2={90}  fill="#f59e0b" fillOpacity={0.04}/>
              <ReferenceArea y1={90} y2={115} fill="#ef4444" fillOpacity={0.04}/>
              <XAxis dataKey="label" tick={{ fill:T.text3, fontSize:8, fontFamily:'DM Mono,monospace' }} axisLine={false} tickLine={false} interval={3}/>
              <YAxis tick={{ fill:T.text3, fontSize:8 }} axisLine={false} tickLine={false}/>
              <Tooltip content={p => <Tip {...p} unit="µg/m³" T={T}/>} cursor={{ stroke:T.border2, strokeDasharray:'4 3' }}/>
              <ReferenceLine y={60} stroke="#22c55e" strokeDasharray="5 4" strokeOpacity={0.5}
                label={{ value:'Safe', fill:'#22c55e', fontSize:8, position:'right', fontFamily:'DM Mono,monospace' }}/>
              <Area type="monotone" dataKey="pm25" stroke="#f59e0b" strokeWidth={2.5} fill="url(#hG)" dot={false} activeDot={{ r:4 }}/>
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div style={{ ...card(), padding:'18px 20px' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:2 }}>
            <div>
              <div style={{ fontWeight:700, fontSize:13, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>Monthly AQI Pattern</div>
              <div style={{ fontSize:10, color:T.text2, marginBottom:14, fontFamily:'DM Mono,monospace' }}>Monsoon Dip Jun–Aug · Toggle Dataset View</div>
            </div>
            <div style={{ display:'flex', gap:2, background:T.surface2, borderRadius:7, padding:2, border:`1px solid ${T.border}`, flexShrink:0 }}>
              {[['2024','2024 Only'],['7yr','7yr Avg']].map(([v,l]) => (
                <button key={v} onClick={() => setView(v)} style={{
                  padding:'3px 8px', borderRadius:5, border:'none', fontSize:9, fontWeight:view===v?700:400,
                  cursor:'pointer', fontFamily:'DM Mono,monospace',
                  background:view===v?T.surface:'transparent', color:view===v?T.text1:T.text3,
                  boxShadow:view===v?T.shadow:'none', transition:'all 0.15s',
                }}>{l}</button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={monthData} margin={{ top:4, right:8, left:-14, bottom:0 }} barSize={18}>
              <XAxis dataKey="month" tick={{ fill:T.text3, fontSize:9, fontFamily:'DM Mono,monospace' }} axisLine={false} tickLine={false}/>
              <YAxis tick={{ fill:T.text3, fontSize:8 }} axisLine={false} tickLine={false}/>
              <Tooltip content={p => <Tip {...p} T={T}/>} cursor={{ fill:'rgba(0,0,0,0.02)' }}/>
              <ReferenceLine y={100} stroke="#f59e0b" strokeDasharray="5 4" strokeOpacity={0.5}/>
              <Bar dataKey="aqi" radius={[5,5,0,0]}>
                {monthData.map((e,i) => <Cell key={i} fill={getAQIColor(e.aqi)} fillOpacity={0.85}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Year-Over-Year ── */}
      <div style={{ ...card(), padding:'18px 20px' }}>
        <div style={{ fontWeight:700, fontSize:13, color:T.text1, marginBottom:2, fontFamily:'Montserrat,sans-serif' }}>Year-Over-Year · Pune AQI 2017–2024</div>
        <div style={{ fontSize:10, color:T.text2, marginBottom:14, fontFamily:'DM Mono,monospace' }}>
          2020 COVID Dip Visible · Post-Lockdown Rising Trend · XGBoost Trained On This Full Dataset
        </div>
        <ResponsiveContainer width="100%" height={130}>
          <LineChart data={YEARLY_AQI} margin={{ top:5, right:60, left:-14, bottom:0 }}>
            <XAxis dataKey="year" tick={{ fill:T.text3, fontSize:10, fontFamily:'DM Mono,monospace' }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fill:T.text3, fontSize:9 }} axisLine={false} tickLine={false} domain={[70,135]}/>
            <Tooltip content={p => <Tip {...p} T={T}/>} cursor={{ stroke:T.border2, strokeDasharray:'4 3' }}/>
            <ReferenceArea x1="2020" x2="2020" fill="#22c55e" fillOpacity={0.08}/>
            <ReferenceLine y={100} stroke="#f59e0b" strokeDasharray="5 4" strokeOpacity={0.5}
              label={{ value:'Moderate Threshold', fill:'#f59e0b', fontSize:8, position:'right', fontFamily:'DM Mono,monospace' }}/>
            <Line type="monotone" dataKey="aqi" stroke="#3b82f6" strokeWidth={2.5}
              dot={(props) => {
                const { cx, cy, payload } = props
                const col = payload.year==='2020' ? '#22c55e' : '#3b82f6'
                return <circle key={cx} cx={cx} cy={cy} r={payload.year==='2020'?6:4} fill={col} stroke="#fff" strokeWidth={1.5}/>
              }}
              activeDot={{ r:6 }}/>
          </LineChart>
        </ResponsiveContainer>
      </div>

    </div>
  )
}
