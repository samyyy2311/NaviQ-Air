import { useState, useEffect } from 'react'
import { fetchPatternAlerts, getAQIColor, getAQICategory, getAQIBg, getAQIBorder } from '../data/api'

const CITY_BASE = 125

function getTimeSlot(hour) {
  if (hour>=6 && hour<11) return 'morning'
  if (hour>=11 && hour<15) return 'midday'
  if (hour>=15 && hour<20) return 'afternoon'
  return 'evening'
}

function formatHour(h) {
  if (h===0) return '12 AM'
  if (h<12)  return `${h} AM`
  if (h===12) return '12 PM'
  return `${h-12} PM`
}

const SLOT_WINDOWS = {
  morning:   { range:'6–10 AM',  desc:'Morning Rush' },
  midday:    { range:'11 AM–3 PM', desc:'Midday Operations' },
  afternoon: { range:'3–8 PM',   desc:'Afternoon Window' },
  evening:   { range:'8 PM–6 AM', desc:'Evening And Night' },
}

const RECOMMENDATIONS = {
  morning: [
    { action:'Restrict Heavy Vehicles On NH48 (6–10 AM)', impact_aqi:-18, ward:'Hadapsar, Kondhwa', type:'Traffic', urgency:'high',
      basis:'Morning CO avg 34.6 vs city mean 31.3 from 8,010 CPCB readings. Vehicular peak confirmed.',
      why:'Right Now: Morning rush. NO2 is 6% above daily mean. Peak traffic window.' },
    { action:'Reduce Industrial Shift Hours At Bhosari MIDC', impact_aqi:-24, ward:'Bhosari, Pimpri', type:'Industrial', urgency:'high',
      basis:'PM10 correlation 0.81 with PM2.5. Strongest measured source signal in dataset.',
      why:'Right Now: Industrial operations active. PM10 elevation detected.' },
    { action:'Issue School Advisory For PM2.5 Levels', impact_aqi:-5, ward:'Hadapsar, Viman Nagar', type:'Advisory', urgency:'medium',
      basis:'PM2.5 mean 88.1 µg/m³ during 6–10 AM window. 47% above 60 µg/m³ safe limit.',
      why:'Right Now: School hours starting. Morning PM2.5 is elevated.' },
    { action:'Deploy Water Sprinklers On Pune-Satara Road', impact_aqi:-9, ward:'Katraj, Sinhagad Rd', type:'Dust Control', urgency:'medium',
      basis:'PM10:PM2.5 ratio indicates significant dust fraction in southern corridors.',
      why:'Preventive: Dust settles in morning. Sprinklers most effective before 9 AM.' },
  ],
  midday: [
    { action:'Reduce Industrial Shift Hours At Bhosari MIDC', impact_aqi:-24, ward:'Bhosari, Pimpri', type:'Industrial', urgency:'high',
      basis:'PM10 correlation 0.81 with PM2.5. Daytime industrial ops are dominant source 10 AM–6 PM.',
      why:'Right Now: Peak industrial window. Bhosari MIDC operating at full capacity.' },
    { action:'Enforce Odd-Even Scheme In Shivajinagar', impact_aqi:-6, ward:'Shivajinagar, Aundh', type:'Traffic', urgency:'medium',
      basis:'Weekday vs Weekend PM2.5 diff: 74.9 vs 78.6 µg/m³. 5% reduction from fewer vehicles.',
      why:'Right Now: Midday traffic building. Central corridors congested.' },
    { action:'Deploy Water Sprinklers On Pune-Satara Road', impact_aqi:-9, ward:'Katraj, Sinhagad Rd', type:'Dust Control', urgency:'medium',
      basis:'PM10:PM2.5 ratio indicates dust contribution at southern wards.',
      why:'Right Now: Wind picks up midday. Dust resuspension peaks 11 AM–2 PM.' },
    { action:'Issue Construction Site Dust Advisory', impact_aqi:-7, ward:'Wakad, Baner', type:'Construction', urgency:'low',
      basis:'Daytime PM10 elevation in western wards during construction season.',
      why:'Preventive: Construction activity at maximum during midday hours.' },
  ],
  afternoon: [
    { action:'Open Green Corridors - Afternoon Is Safest Window', impact_aqi:0, ward:'All Wards', type:'Advisory', urgency:'low',
      basis:'Afternoon PM2.5 mean 58.7 µg/m³. Lowest of any 4-hour window in 2024 CPCB data.',
      why:'Right Now: 3–6 PM is the cleanest window of the day. Outdoor activity recommended.' },
    { action:'Begin Evening Vehicular Restriction Planning', impact_aqi:-11, ward:'Hadapsar, Kondhwa', type:'Traffic', urgency:'medium',
      basis:'Evening PM2.5 rises to 61.6 µg/m³ by 7 PM. Pre-restriction reduces evening spike.',
      why:'Prepare Now: PM2.5 starts rising from 6 PM. Act before the evening spike.' },
    { action:'Deploy Water Sprinklers On Pune-Satara Road', impact_aqi:-9, ward:'Katraj, Sinhagad Rd', type:'Dust Control', urgency:'medium',
      basis:'PM10:PM2.5 ratio indicates dust contribution at southern wards.',
      why:'Preventive: Last effective window before evening traffic increases pollution.' },
    { action:'Alert Hospitals Near Bhosari MIDC', impact_aqi:-3, ward:'Bhosari, Pimpri', type:'Health', urgency:'medium',
      basis:'Bhosari MIDC AQI 198. Highest in dataset. Respiratory patients at risk.',
      why:'Ongoing: Bhosari AQI 198 throughout day. Hospital advisory warranted.' },
  ],
  evening: [
    { action:'Issue Crop Burning Advisory To Kharadi-Dhanori Farmers', impact_aqi:-15, ward:'Dhanori, Viman Nagar', type:'Agriculture', urgency:'high',
      basis:'NH3 elevated in Oct–Dec evening hours. Nov 2024 PM2.5 avg 207 µg/m³, 131 above annual mean.',
      why:'Right Now: Evening crop burning peak. NH3 signal confirmed in CPCB evening data.' },
    { action:'Vehicular Restriction On FC Road And MG Road', impact_aqi:-11, ward:'Shivajinagar', type:'Traffic', urgency:'high',
      basis:'Evening CO avg 40.1. Highest of any slot. NO2 at 32.6 µg/m³ vs 25.6 daily mean.',
      why:'Right Now: Evening rush. CO and NO2 both well above daily mean this hour.' },
    { action:'Close Outdoor Dining Near NH48 Corridor', impact_aqi:-4, ward:'Hadapsar, Kondhwa', type:'Advisory', urgency:'medium',
      basis:'PM2.5 rising from 54 µg/m³ at 6 PM to 78 µg/m³ by 11 PM in CPCB data.',
      why:'Right Now: PM2.5 is rising. Outdoor exposure increasing.' },
    { action:'Reduce Industrial Shift Hours At Bhosari MIDC', impact_aqi:-24, ward:'Bhosari, Pimpri', type:'Industrial', urgency:'medium',
      basis:'PM10 correlation 0.81 with PM2.5. Night shift industrial ops extend pollution.',
      why:'Ongoing: Night shift begins. Industrial contribution resumes.' },
  ],
}

export default function Interventions({ T }) {
  const [alerts,    setAlerts]   = useState([])
  const [done,      setDone]     = useState({})
  const [loading,   setLoading]  = useState(true)
  const [timeSlot,  setTimeSlot] = useState(getTimeSlot(new Date().getHours()))
  const [currentHr, setCurrentHr] = useState(new Date().getHours())

  useEffect(() => {
    fetchPatternAlerts().then(al => { setAlerts(al); setLoading(false) })
    const iv = setInterval(() => {
      const h = new Date().getHours()
      setCurrentHr(h)
      setTimeSlot(getTimeSlot(h))
    }, 60000)
    return () => clearInterval(iv)
  }, [])

  useEffect(() => { setDone({}) }, [timeSlot])

  const interventions  = RECOMMENDATIONS[timeSlot]
  const totalReduction = interventions.reduce((sum,rec,i) => sum + (done[i] ? rec.impact_aqi : 0), 0)
  const projectedAQI   = Math.max(50, CITY_BASE + totalReduction)
  const doneCount      = Object.values(done).filter(Boolean).length
  const slotWindow     = SLOT_WINDOWS[timeSlot]

  const urgencyColor = (u) => u==='high' ? '#ef4444' : u==='medium' ? '#f59e0b' : '#3b82f6'

  if (loading) return (
    <div style={{ color:T.text3, fontFamily:'DM Mono,monospace', padding:40, textAlign:'center' }}>
      Loading Data Insights...
    </div>
  )

  const card = { background:T.surface, border:`1px solid ${T.border}`, borderRadius:13, boxShadow:T.shadow }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:13 }}>

      {/* Pune City Note */}
      <div style={{ ...card, padding:'11px 16px', borderLeft:'3px solid #3b82f6', display:'flex', alignItems:'center', gap:10 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <div style={{ fontSize:11, color:T.text2, fontFamily:'Montserrat,sans-serif' }}>
          Recommendations are based on <strong style={{ color:T.text1 }}>Pune City-wide patterns</strong> from 8,010 CPCB readings. Ward selection applies to the map and overview pages.
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 290px', gap:13 }}>

        {/* Left: Projection + Interventions */}
        <div style={{ display:'flex', flexDirection:'column', gap:13 }}>

          {/* AQI Projection */}
          <div style={{
            ...card, padding:'16px 18px',
            background: doneCount>0 ? getAQIBg(projectedAQI) : T.surface,
            border:`1px solid ${doneCount>0 ? getAQIBorder(projectedAQI) : T.border}`,
            transition:'background 0.4s, border-color 0.4s',
          }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
              <div>
                <div style={{ fontSize:9, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase', color:T.text3, fontFamily:'DM Mono,monospace', marginBottom:5 }}>
                  {doneCount>0 ? 'Projected City AQI After Interventions' : 'Current City AQI Baseline'}
                </div>
                <div style={{ display:'flex', alignItems:'flex-end', gap:14 }}>
                  <div style={{ fontSize:44, fontWeight:800, color:getAQIColor(doneCount>0?projectedAQI:CITY_BASE), fontFamily:'DM Mono,monospace', lineHeight:1, transition:'color 0.4s' }}>
                    {doneCount>0 ? projectedAQI : CITY_BASE}
                  </div>
                  {doneCount>0 && (
                    <div style={{ marginBottom:8 }}>
                      <div style={{ fontSize:14, fontWeight:700, color:'#22c55e', fontFamily:'DM Mono,monospace' }}>{totalReduction} AQI Points</div>
                      <div style={{ fontSize:11, color:T.text2, fontFamily:'Montserrat,sans-serif' }}>{getAQICategory(projectedAQI)} · {doneCount} Action{doneCount>1?'s':''} Implemented</div>
                    </div>
                  )}
                </div>
                {doneCount===0 && <div style={{ fontSize:11, color:T.text2, marginTop:4, fontFamily:'Montserrat,sans-serif' }}>Mark Actions As Done To See Projected AQI Improvement</div>}
              </div>
              {doneCount>0 && (
                <div style={{ textAlign:'right', display:'flex', flexDirection:'column', alignItems:'flex-end', gap:6 }}>
                  <div style={{ fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace' }}>Before</div>
                  <div style={{ fontSize:20, fontWeight:800, color:T.text3, fontFamily:'DM Mono,monospace', textDecoration:'line-through', opacity:0.5 }}>{CITY_BASE}</div>
                  <button onClick={() => setDone({})} style={{ fontSize:10, color:T.text3, background:'transparent', border:`1px solid ${T.border}`, borderRadius:5, padding:'3px 8px', cursor:'pointer', fontFamily:'Montserrat,sans-serif' }}>Reset</button>
                </div>
              )}
            </div>
            {doneCount>0 && (
              <div style={{ marginTop:10, height:4, background:T.surface3, borderRadius:2, overflow:'hidden' }}>
                <div style={{ height:'100%', width:`${Math.min(100, Math.abs(totalReduction)/CITY_BASE*200)}%`, background:'#22c55e', borderRadius:2, transition:'width 0.5s' }}/>
              </div>
            )}
          </div>

          {/* Time-Aware Interventions */}
          <div style={{ ...card, padding:'18px 20px' }}>
            <div style={{ fontWeight:700, fontSize:13, color:T.text1, marginBottom:2, fontFamily:'Montserrat,sans-serif' }}>Recommended City Actions</div>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
              <div style={{ fontSize:10, color:T.text2, fontFamily:'DM Mono,monospace' }}>
                {slotWindow.desc} · {formatHour(currentHr)} · Window: {slotWindow.range}
              </div>
              <div style={{ display:'flex', gap:2, background:T.surface2, borderRadius:7, padding:2, border:`1px solid ${T.border}` }}>
                {Object.keys(RECOMMENDATIONS).map(slot => (
                  <button key={slot} onClick={() => { setTimeSlot(slot); setDone({}) }} style={{
                    padding:'3px 7px', borderRadius:5, border:'none', fontSize:9,
                    fontWeight:timeSlot===slot?700:400, cursor:'pointer',
                    fontFamily:'DM Mono,monospace',
                    background:timeSlot===slot?T.surface:'transparent',
                    color:timeSlot===slot?T.text1:T.text3,
                    boxShadow:timeSlot===slot?T.shadow:'none', transition:'all 0.15s',
                    textTransform:'capitalize',
                  }}>{slot}</button>
                ))}
              </div>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:9 }}>
              {interventions.map((rec,i) => {
                const isDone  = done[i]
                const impact  = Math.abs(rec.impact_aqi)
                const uc      = urgencyColor(rec.urgency)
                return (
                  <div key={i} style={{
                    padding:'12px 14px', borderRadius:11,
                    background: isDone ? 'rgba(34,197,94,0.06)' : T.surface2,
                    border:`1px solid ${isDone?'rgba(34,197,94,0.3)':T.border}`,
                    borderLeft:`3px solid ${isDone?'#22c55e':uc}`,
                    transition:'all 0.25s', animation:`fadeUp 0.3s ${i*0.05}s ease both`,
                  }}>
                    <div style={{ fontSize:9, color:uc, fontWeight:600, fontFamily:'DM Mono,monospace', marginBottom:5, padding:'2px 6px', background:`${uc}10`, borderRadius:4, display:'inline-block' }}>
                      {rec.why}
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', gap:10 }}>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:13, fontWeight:500, color:T.text1, lineHeight:1.5, marginBottom:5, fontFamily:'Montserrat,sans-serif', textDecoration:isDone?'line-through':'none', opacity:isDone?0.55:1 }}>
                          {rec.action}
                        </div>
                        <div style={{ display:'flex', gap:5, flexWrap:'wrap', marginBottom:6 }}>
                          {[rec.ward, rec.type].map(tag => (
                            <span key={tag} style={{ fontSize:10, color:T.text2, background:T.surface3, border:`1px solid ${T.border}`, borderRadius:4, padding:'2px 7px', fontFamily:'Montserrat,sans-serif' }}>{tag}</span>
                          ))}
                        </div>
                        <div style={{ fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace', marginBottom:7 }}>
                          Basis: {rec.basis}
                        </div>
                        {impact>0 && (
                          <div>
                            <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}>
                              <span style={{ fontSize:9, color:T.text3, fontWeight:700, letterSpacing:'0.5px', textTransform:'uppercase', fontFamily:'DM Mono,monospace' }}>Estimated AQI Reduction</span>
                              <span style={{ fontSize:11, fontWeight:800, color:isDone?'#22c55e':uc, fontFamily:'DM Mono,monospace' }}>{isDone?'-':''}{impact} Pts</span>
                            </div>
                            <div style={{ height:3, background:T.surface3, borderRadius:2, overflow:'hidden' }}>
                              <div style={{ height:'100%', width:`${impact/30*100}%`, background:isDone?'#22c55e':uc, borderRadius:2, transition:'all 0.4s' }}/>
                            </div>
                          </div>
                        )}
                      </div>
                      <button onClick={() => setDone(p=>({...p,[i]:!p[i]}))} style={{
                        padding:'6px 12px', borderRadius:8, fontSize:11, fontWeight:700,
                        cursor:'pointer', border:'none', fontFamily:'Montserrat,sans-serif', flexShrink:0,
                        background: isDone?'rgba(34,197,94,0.12)':'rgba(59,130,246,0.10)',
                        color: isDone?'#22c55e':'#3b82f6', transition:'all 0.15s',
                      }}>{isDone ? '✓ Done' : 'Mark Done'}</button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        {/* Right: Data Insights */}
        <div style={{ display:'flex', flexDirection:'column', gap:13 }}>
          <div style={{ ...card, padding:'16px' }}>
            <div style={{ fontWeight:700, fontSize:13, color:T.text1, marginBottom:2, fontFamily:'Montserrat,sans-serif' }}>Data Insights</div>
            <div style={{ fontSize:9, color:T.text3, marginBottom:11, fontFamily:'DM Mono,monospace' }}>Statistical Patterns From 8,010 CPCB Readings</div>
            <div style={{ display:'flex', flexDirection:'column', gap:7 }}>
              {alerts.map((a,i) => (
                <div key={i} style={{
                  padding:'10px 12px', borderRadius:9,
                  background: a.severity==='high' ? 'rgba(239,68,68,0.07)' : 'rgba(249,115,22,0.07)',
                  border:`1px solid ${a.severity==='high'?'rgba(239,68,68,0.2)':'rgba(249,115,22,0.2)'}`,
                }}>
                  <div style={{ display:'flex', alignItems:'flex-start', gap:5, marginBottom:3 }}>
                    <div className={a.severity==='high'?'blink':''} style={{ width:5,height:5,borderRadius:'50%',flexShrink:0,marginTop:3,background:a.severity==='high'?'#ef4444':'#f97316' }}/>
                    <div style={{ fontSize:11, fontWeight:700, color:a.severity==='high'?'#ef4444':'#f97316', fontFamily:'Montserrat,sans-serif', lineHeight:1.3 }}>{a.title}</div>
                  </div>
                  <div style={{ fontSize:11, color:T.text1, marginBottom:2, paddingLeft:10, fontFamily:'Montserrat,sans-serif' }}>{a.msg}</div>
                  {a.note && <div style={{ fontSize:9, color:T.text3, paddingLeft:10, fontFamily:'Montserrat,sans-serif' }}>{a.note}</div>}
                  <div style={{ marginTop:4, marginLeft:10, fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace' }}>Source: {a.basis}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stats */}
          <div style={{ ...card, padding:'16px' }}>
            <div style={{ fontWeight:700, fontSize:13, color:T.text1, marginBottom:11, fontFamily:'Montserrat,sans-serif' }}>Key Stats · CPCB 2024</div>
            {[
              { label:'Morning Rush PM2.5',  val:'88.1 µg/m³', color:'#ef4444', note:'Highest slot avg' },
              { label:'Afternoon PM2.5',     val:'58.7 µg/m³', color:'#22c55e', note:'Cleanest slot' },
              { label:'Evening CO Avg',      val:'40.1 units',  color:'#f97316', note:'2nd highest slot' },
              { label:'Nov Severe Hours',    val:'559 hrs',     color:'#be123c', note:'80% of Nov readings' },
              { label:'Weekend vs Weekday',  val:'78.6 / 74.9', color:'#3b82f6', note:'Weekends slightly worse' },
            ].map(s => (
              <div key={s.label} style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', padding:'7px 0', borderBottom:`1px solid ${T.border}`, gap:8 }}>
                <div>
                  <div style={{ fontSize:11, color:T.text1, fontWeight:500, fontFamily:'Montserrat,sans-serif' }}>{s.label}</div>
                  <div style={{ fontSize:9, color:T.text3, marginTop:1, fontFamily:'Montserrat,sans-serif' }}>{s.note}</div>
                </div>
                <div style={{ fontSize:11, fontWeight:800, color:s.color, fontFamily:'DM Mono,monospace', flexShrink:0 }}>{s.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
