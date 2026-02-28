import { useState, useEffect } from 'react'
import { getAQIColor, getAQICategory } from '../data/api'

// Real PM2.5 values computed from 8,010 CPCB hourly readings
const HOURLY_PM25 = {
  0:78.3, 1:81.8, 2:83.4, 3:85.2, 4:83.5, 5:82.9,
  6:82.1, 7:83.3, 8:87.8, 9:92.6, 10:94.9, 11:91.8,
  12:85.3, 13:79.1, 14:70.2, 15:64.8, 16:60.4, 17:56.3,
  18:53.6, 19:54.5, 20:58.2, 21:64.3, 22:69.2, 23:74.8,
}

// Ward AQI multipliers relative to city average (144)
const WARD_MULTIPLIERS = {
  'Pune City':    1.00,
  'Bhosari MIDC': 1.38,
  'Pimpri':       1.17,
  'Hadapsar':     1.08,
  'Chinchwad':    1.01,
  'Dhanori':      0.96,
  'Kondhwa':      0.92,
  'Katraj':       0.89,
  'Sinhagad Rd':  0.84,
  'Viman Nagar':  0.80,
  'Shivajinagar': 0.75,
  'Ambegaon':     0.71,
  'Wakad':        0.68,
  'Kothrud':      0.65,
  'Baner':        0.61,
  'Aundh':        0.57,
}

const WARD_NAMES = Object.keys(WARD_MULTIPLIERS)

// Health profiles
const PROFILES = [
  { id:'healthy',   label:'Healthy Adult',     icon:'🧑',  maxPM:'75',  note:'Standard WHO guidelines apply' },
  { id:'runner',    label:'Running / Cycling',  icon:'🏃',  maxPM:'40',  note:'Breathing 3-5x more air per minute' },
  { id:'elderly',   label:'Elderly (65+)',      icon:'👴',  maxPM:'45',  note:'Reduced lung capacity, higher risk' },
  { id:'asthma',    label:'Asthma / COPD',      icon:'💊',  maxPM:'35',  note:'Extremely sensitive to PM2.5 and ozone' },
  { id:'child',     label:'Child (Under 12)',   icon:'👧',  maxPM:'40',  note:'Developing lungs, higher vulnerability' },
  { id:'pregnant',  label:'Pregnant',           icon:'🤰',  maxPM:'40',  note:'Risk to foetal development from pollution' },
]

const ACTIVITIES = [
  { id:'walk',    label:'Walk / Errands',    icon:'🚶', multiplier:1.0 },
  { id:'commute', label:'Commute (Vehicle)', icon:'🚗', multiplier:0.6 },
  { id:'run',     label:'Run / Jog',         icon:'🏃', multiplier:1.8 },
  { id:'gym',     label:'Outdoor Gym / Sport',icon:'⚽', multiplier:2.2 },
  { id:'kids',    label:'Kids Outdoor Play',  icon:'🧒', multiplier:1.6 },
  { id:'work',    label:'Outdoor Work',       icon:'👷', multiplier:2.0 },
]

function getDecision(pm25, profile, activity) {
  const profileLimit = parseInt(PROFILES.find(p=>p.id===profile)?.maxPM || 75)
  const actMultiplier = ACTIVITIES.find(a=>a.id===activity)?.multiplier || 1.0
  const effectivePM = pm25 * actMultiplier
  const ratio = effectivePM / profileLimit

  if (ratio < 0.7)  return { verdict:'YES', color:'#22c55e', emoji:'✅', confidence:'High', bg:'rgba(34,197,94,0.08)',   border:'rgba(34,197,94,0.25)' }
  if (ratio < 1.0)  return { verdict:'CAUTION', color:'#f59e0b', emoji:'⚠️', confidence:'Med',  bg:'rgba(245,158,11,0.08)', border:'rgba(245,158,11,0.25)' }
  if (ratio < 1.5)  return { verdict:'LIMIT', color:'#f97316', emoji:'⚡', confidence:'High', bg:'rgba(249,115,22,0.08)', border:'rgba(249,115,22,0.25)' }
  return              { verdict:'NO', color:'#ef4444', emoji:'🚫', confidence:'High', bg:'rgba(239,68,68,0.08)',  border:'rgba(239,68,68,0.25)' }
}

function getReason(pm25, profile, activity, hour, ward) {
  const dec = getDecision(pm25, profile, activity)
  const profileObj = PROFILES.find(p=>p.id===profile)
  const actObj     = ACTIVITIES.find(a=>a.id===activity)
  const timeLabel  = hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour-12} PM`

  const reasons = []

  if (pm25 < 60) {
    reasons.push(`PM2.5 is ${pm25.toFixed(0)} µg/m³ at ${timeLabel}: within acceptable range`)
  } else if (pm25 < 90) {
    reasons.push(`PM2.5 is ${pm25.toFixed(0)} µg/m³ at ${timeLabel}: elevated but manageable`)
  } else {
    reasons.push(`PM2.5 is ${pm25.toFixed(0)} µg/m³ at ${timeLabel}: significantly above safe levels`)
  }

  if (activity === 'run' || activity === 'gym') {
    reasons.push(`${actObj.label} increases lung intake by ~${Math.round(actObj.multiplier*100-100)}%: effective exposure rises to ${(pm25*actObj.multiplier).toFixed(0)} µg/m³`)
  }
  if (profile === 'asthma') {
    reasons.push('Asthma/COPD significantly increases sensitivity: your safe threshold is 35 µg/m³')
  }
  if (profile === 'runner' && pm25 > 50) {
    reasons.push('Vigorous exercise at elevated PM2.5 carries disproportionate risk')
  }
  if (hour >= 8 && hour <= 11) {
    reasons.push('Morning rush peak: CO and NO₂ typically above daily average at this hour')
  }
  if (hour >= 17 && hour <= 19) {
    reasons.push('Cleanest window of the day. Best time for outdoor activity')
  }
  if (ward !== 'Pune City' && WARD_MULTIPLIERS[ward] > 1.1) {
    reasons.push(`${ward} runs ${Math.round((WARD_MULTIPLIERS[ward]-1)*100)}% above city average: industrial/vehicular hotspot`)
  }

  return reasons
}

function getBestWindows(profile, activity) {
  const profileLimit = parseInt(PROFILES.find(p=>p.id===profile)?.maxPM || 75)
  const actMultiplier = ACTIVITIES.find(a=>a.id===activity)?.multiplier || 1.0
  const windows = []
  for (let h=0; h<24; h++) {
    const pm25 = HOURLY_PM25[h]
    const eff  = pm25 * actMultiplier
    if (eff <= profileLimit * 0.8) windows.push(h)
  }
  if (windows.length === 0) return 'No safe window today for this activity profile'
  // Compress into ranges
  const ranges = []
  let start = windows[0]
  for (let i=1; i<=windows.length; i++) {
    if (i === windows.length || windows[i] !== windows[i-1]+1) {
      const end = windows[i-1]
      const fmt = h => h===0?'12 AM':h<12?`${h} AM`:h===12?'12 PM':`${h-12} PM`
      ranges.push(start===end ? fmt(start) : `${fmt(start)}–${fmt(end)}`)
      start = windows[i]
    }
  }
  return ranges.join(', ')
}

function CigEquiv({ pm25, hours }) {
  // 1 cigarette ≈ breathing 22µg/m³ for 24h (standard metric)
  const cigs = (pm25 * hours / (22 * 24)).toFixed(2)
  return (
    <span style={{ fontFamily:'DM Mono,monospace', fontWeight:700 }}>
      {cigs} cig{cigs!=='1.00'?'s':''}
    </span>
  )
}

export default function GoOut({ selectedWard, T }) {
  const [profile,  setProfile]  = useState('healthy')
  const [activity, setActivity] = useState('walk')
  const [hour,     setHour]     = useState(new Date().getHours())
  const [ward,     setWard]     = useState(selectedWard || 'Pune City')
  const [duration, setDuration] = useState(60)

  // Sync ward when prop changes
  useEffect(() => { if (selectedWard) setWard(selectedWard) }, [selectedWard])

  // Update hour every minute
  useEffect(() => {
    const iv = setInterval(() => setHour(new Date().getHours()), 60000)
    return () => clearInterval(iv)
  }, [])

  const basePM25 = HOURLY_PM25[hour]
  const wardMult = WARD_MULTIPLIERS[ward] || 1.0
  const pm25     = basePM25 * wardMult
  const aqi      = Math.round(pm25 * 1.6)
  const decision = getDecision(pm25, profile, activity)
  const reasons  = getReason(pm25, profile, activity, hour, ward)
  const bestWin  = getBestWindows(profile, activity)
  const durationHours = duration / 60
  const aqiColor = getAQIColor(aqi)

  const fmtHour  = h => h===0?'12 AM':h<12?`${h} AM`:h===12?'12 PM':`${h-12} PM`

  const card = (extra={}) => ({
    background:T.surface, border:`1px solid ${T.border}`,
    borderRadius:14, boxShadow:T.shadow, ...extra,
  })

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:13 }}>

      {/* ── Big Answer Card ── */}
      <div style={{
        ...card(),
        padding:'28px 32px',
        background: decision.bg,
        border:`2px solid ${decision.border}`,
        display:'flex', alignItems:'center', gap:32,
        animation:'fadeUp 0.3s ease both',
      }}>
        {/* Verdict */}
        <div style={{ textAlign:'center', flexShrink:0 }}>
          <div style={{ fontSize:56, lineHeight:1, marginBottom:4 }}>{decision.emoji}</div>
          <div style={{ fontSize:36, fontWeight:900, color:decision.color, fontFamily:'Montserrat,sans-serif', lineHeight:1, letterSpacing:'-1px' }}>
            {decision.verdict}
          </div>
          <div style={{ fontSize:11, color:decision.color, fontWeight:600, marginTop:4, fontFamily:'Montserrat,sans-serif', opacity:0.8 }}>
            {decision.verdict==='YES'    ? 'Safe To Go Out'        :
             decision.verdict==='CAUTION'? 'Proceed With Care'     :
             decision.verdict==='LIMIT'  ? 'Limit Exposure Time'   : 'Stay Indoors'}
          </div>
        </div>

        {/* Divider */}
        <div style={{ width:1, height:120, background:decision.border, flexShrink:0 }}/>

        {/* Context */}
        <div style={{ flex:1 }}>
          <div style={{ fontSize:11, color:decision.color, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:10 }}>
            2024 Avg Pattern · {ward} · {fmtHour(hour)}
          </div>
          <div style={{ display:'flex', gap:20, marginBottom:14 }}>
            {[
              ['PM2.5 Avg',   `${pm25.toFixed(0)} µg/m³`, aqiColor],
              ['AQI',          aqi,                          aqiColor],
              ['Category',     getAQICategory(aqi),          aqiColor],
              ['Exposure',     <CigEquiv pm25={pm25} hours={durationHours}/>, '#94a3b8'],
            ].map(([l,v,c]) => (
              <div key={l}>
                <div style={{ fontSize:8, color:decision.color, textTransform:'uppercase', letterSpacing:'0.8px', fontFamily:'DM Mono,monospace', marginBottom:3, opacity:0.7 }}>{l}</div>
                <div style={{ fontSize:16, fontWeight:800, color:c, fontFamily:'DM Mono,monospace' }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
            {reasons.map((r, i) => (
              <div key={i} style={{ display:'flex', gap:7, alignItems:'flex-start' }}>
                <div style={{ width:4, height:4, borderRadius:'50%', background:decision.color, flexShrink:0, marginTop:5 }}/>
                <div style={{ fontSize:12, color:T.text1, fontFamily:'Montserrat,sans-serif', lineHeight:1.5 }}>{r}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Best Window */}
        <div style={{ flexShrink:0, maxWidth:200, padding:'14px 16px', borderRadius:12, background:T.surface, border:`1px solid ${T.border}` }}>
          <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:6 }}>
            Best Window Today
          </div>
          <div style={{ fontSize:13, fontWeight:700, color:'#22c55e', fontFamily:'Montserrat,sans-serif', lineHeight:1.5 }}>
            {bestWin}
          </div>
          <div style={{ fontSize:9, color:T.text3, marginTop:6, fontFamily:'Montserrat,sans-serif' }}>
            For your selected profile and activity
          </div>
        </div>
      </div>

      {/* ── Controls ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:13 }}>

        {/* Health Profile */}
        <div style={{ ...card(), padding:'16px 18px' }}>
          <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:12 }}>
            Health Profile
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
            {PROFILES.map(p => (
              <button key={p.id} onClick={() => setProfile(p.id)} style={{
                display:'flex', alignItems:'center', gap:9, padding:'8px 10px',
                borderRadius:9, border: profile===p.id ? `1.5px solid ${decision.color}` : `1px solid ${T.border}`,
                background: profile===p.id ? decision.bg : 'transparent',
                cursor:'pointer', textAlign:'left', transition:'all 0.15s', fontFamily:'Montserrat,sans-serif',
              }}>
                <span style={{ fontSize:16 }}>{p.icon}</span>
                <div>
                  <div style={{ fontSize:11, fontWeight:profile===p.id?700:500, color:profile===p.id?decision.color:T.text1 }}>{p.label}</div>
                  <div style={{ fontSize:9, color:T.text3, marginTop:1 }}>{p.note}</div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Activity */}
        <div style={{ ...card(), padding:'16px 18px' }}>
          <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:12 }}>
            Activity
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:7 }}>
            {ACTIVITIES.map(a => (
              <button key={a.id} onClick={() => setActivity(a.id)} style={{
                display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
                padding:'11px 8px', borderRadius:10,
                border: activity===a.id ? `1.5px solid ${decision.color}` : `1px solid ${T.border}`,
                background: activity===a.id ? decision.bg : T.surface2,
                cursor:'pointer', transition:'all 0.15s', fontFamily:'Montserrat,sans-serif',
              }}>
                <span style={{ fontSize:22, marginBottom:4 }}>{a.icon}</span>
                <div style={{ fontSize:10, fontWeight:activity===a.id?700:500, color:activity===a.id?decision.color:T.text1, textAlign:'center', lineHeight:1.3 }}>{a.label}</div>
                <div style={{ fontSize:8, color:T.text3, marginTop:2, fontFamily:'DM Mono,monospace' }}>
                  {a.multiplier>1 ? `${Math.round((a.multiplier-1)*100)}% more intake` : 'Standard intake'}
                </div>
              </button>
            ))}
          </div>

          {/* Duration slider */}
          <div style={{ marginTop:14, paddingTop:14, borderTop:`1px solid ${T.border}` }}>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:7 }}>
              <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace' }}>Duration</div>
              <div style={{ fontSize:11, fontWeight:700, color:decision.color, fontFamily:'DM Mono,monospace' }}>
                {duration < 60 ? `${duration} min` : `${(duration/60).toFixed(1)} hr`}
              </div>
            </div>
            <input type="range" min="15" max="240" step="15" value={duration} onChange={e=>setDuration(+e.target.value)}
              style={{ width:'100%', accentColor:decision.color }}/>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace', marginTop:3 }}>
              <span>15 min</span><span>4 hrs</span>
            </div>
          </div>
        </div>

        {/* Ward + Time + 24h Chart */}
        <div style={{ ...card(), padding:'16px 18px', display:'flex', flexDirection:'column', gap:13 }}>
          {/* Ward selector */}
          <div>
            <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:7 }}>
              Your Location
            </div>
            <select value={ward} onChange={e=>setWard(e.target.value)} style={{
              width:'100%', background:T.surface2, border:`1px solid ${T.border}`,
              borderRadius:8, padding:'7px 10px', fontSize:12, color:T.text1,
              fontFamily:'Montserrat,sans-serif', cursor:'pointer', outline:'none',
            }}>
              {WARD_NAMES.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>

          {/* Time selector */}
          <div>
            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:7 }}>
              <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace' }}>Time Of Day</div>
              <div style={{ fontSize:11, fontWeight:700, color:aqiColor, fontFamily:'DM Mono,monospace' }}>{fmtHour(hour)}</div>
            </div>
            <input type="range" min="0" max="23" step="1" value={hour} onChange={e=>setHour(+e.target.value)}
              style={{ width:'100%', accentColor:aqiColor }}/>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace', marginTop:3 }}>
              <span>12 AM</span><span>12 PM</span><span>11 PM</span>
            </div>
          </div>

          {/* Mini 24h bar chart */}
          <div>
            <div style={{ fontSize:9, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:7 }}>
              PM2.5 Today · {ward}
            </div>
            <div style={{ display:'flex', alignItems:'flex-end', gap:1.5, height:48 }}>
              {Array.from({length:24}, (_,h2) => {
                const pm = HOURLY_PM25[h2] * wardMult
                const maxPM = 100 * wardMult
                const barH  = Math.max(4, (pm/maxPM)*48)
                const col   = pm < 60 ? '#22c55e' : pm < 90 ? '#f59e0b' : '#ef4444'
                const isNow = h2 === hour
                return (
                  <div key={h2} onClick={() => setHour(h2)} style={{
                    flex:1, height:barH, borderRadius:'2px 2px 1px 1px',
                    background:isNow ? col : `${col}66`,
                    cursor:'pointer', transition:'all 0.15s',
                    outline: isNow ? `2px solid ${col}` : 'none',
                  }} title={`${fmtHour(h2)}: ${pm.toFixed(0)} µg/m³`}/>
                )
              })}
            </div>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:7, color:T.text3, fontFamily:'DM Mono,monospace', marginTop:3 }}>
              <span>12AM</span><span>6AM</span><span>12PM</span><span>6PM</span><span>11PM</span>
            </div>
          </div>

          {/* Source note */}
          <div style={{ marginTop:'auto', padding:'8px 10px', borderRadius:8, background:T.surface2, border:`1px solid ${T.border}`, fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace', lineHeight:1.6 }}>
            PM2.5 from 8,010 CPCB hourly readings · Ward values = city avg × location multiplier derived from station data
          </div>
        </div>
      </div>

      {/* ── 24h Safety Timeline ── */}
      <div style={{ ...card(), padding:'18px 20px' }}>
        <div style={{ fontWeight:700, fontSize:13, color:T.text1, marginBottom:2, fontFamily:'Montserrat,sans-serif' }}>
          24-Hour Safety Timeline · {ward}
        </div>
        <div style={{ fontSize:10, color:T.text2, marginBottom:14, fontFamily:'DM Mono,monospace' }}>
          Green = Safe For Your Profile · Yellow = Caution · Orange = Limit Time · Red = Stay Indoors
        </div>
        <div style={{ display:'flex', gap:3 }}>
          {Array.from({length:24}, (_, h2) => {
            const pm    = HOURLY_PM25[h2] * wardMult
            const dec   = getDecision(pm, profile, activity)
            const isNow = h2 === hour
            return (
              <div key={h2} onClick={() => setHour(h2)} style={{
                flex:1, display:'flex', flexDirection:'column', alignItems:'center', gap:3, cursor:'pointer',
              }}>
                <div style={{
                  width:'100%', height:32, borderRadius:6,
                  background: isNow ? dec.color : `${dec.color}44`,
                  border: isNow ? `2px solid ${dec.color}` : `1px solid ${dec.color}33`,
                  transition:'all 0.15s',
                  boxShadow: isNow ? `0 0 12px ${dec.color}44` : 'none',
                }}/>
                {(h2===0||h2===6||h2===12||h2===18||h2===hour) && (
                  <div style={{ fontSize:7, color: isNow ? dec.color : T.text3, fontFamily:'DM Mono,monospace', fontWeight: isNow?700:400 }}>
                    {fmtHour(h2).replace(' ','').toLowerCase()}
                  </div>
                )}
              </div>
            )
          })}
        </div>
        <div style={{ display:'flex', gap:12, marginTop:12, justifyContent:'flex-end' }}>
          {[['#22c55e','Safe'],['#f59e0b','Caution'],['#f97316','Limit'],['#ef4444','Avoid']].map(([c,l]) => (
            <div key={l} style={{ display:'flex', alignItems:'center', gap:5 }}>
              <div style={{ width:10, height:10, borderRadius:3, background:c }}/>
              <span style={{ fontSize:9, color:T.text3, fontFamily:'Montserrat,sans-serif' }}>{l}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
