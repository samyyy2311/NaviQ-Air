import { useState, useEffect } from 'react'

const PAGE_META = {
  dashboard:    ['City Overview',        'ML-Powered AQI Patterns · CPCB Kaggle 2017–2024 · 8,010 Hourly Readings'],
  map:          ['Ward Air Quality Map', 'Real Pune Ward Coordinates · Bubble Size = AQI Severity'],
  historical:   ['Historical Patterns',  '7-Year CPCB Dataset · 2,922 Daily + 8,010 Hourly Readings'],
  attribution:  ['Source Analysis',      'ML Feature Importance · XGBoost Trained On Real CPCB Data'],
  interventions:['Alerts And Actions',   'Time-Aware Recommendations · Data Insights'],
  goout:        ['Should I Go Out?',     'Live PM2.5 Decision · Health Profiles · 24h Safety Timeline · CPCB Data'],
}

const WARDS = [
  'Pune City', 'Bhosari MIDC','Pimpri','Hadapsar','Chinchwad','Dhanori','Kondhwa',
  'Katraj','Sinhagad Rd','Viman Nagar','Shivajinagar','Ambegaon','Wakad','Kothrud','Baner','Aundh',
]

export default function Header({ selectedWard, setSelectedWard, activePage, T, dark, setDark }) {
  const [time, setTime] = useState(new Date())
  const [wardOpen, setWardOpen] = useState(false)

  useEffect(() => {
    const iv = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(iv)
  }, [])

  useEffect(() => {
    const h = (e) => { if (!e.target.closest('[data-ward-dd]')) setWardOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const [title, sub] = PAGE_META[activePage] || PAGE_META.dashboard
  const timeStr = time.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:false })
  const dateStr = time.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' })

  return (
    <header style={{
      height:52, minHeight:52, flexShrink:0,
      background:T.surface, borderBottom:`1px solid ${T.navBorder}`,
      display:'flex', alignItems:'center', justifyContent:'space-between',
      padding:'0 22px', transition:'background 0.3s', position:'relative', zIndex:200,
    }}>
      <div>
        <div style={{ fontWeight:700, fontSize:13, color:T.text1, letterSpacing:'-0.2px', fontFamily:'Montserrat,sans-serif' }}>{title}</div>
        <div style={{ fontSize:9, color:T.text2, marginTop:1, fontFamily:'DM Mono,monospace' }}>{sub}</div>
      </div>

      <div style={{ display:'flex', alignItems:'center', gap:8 }}>

        {/* Ward Dropdown */}
        <div data-ward-dd style={{ position:'relative' }}>
          <button onClick={() => setWardOpen(p=>!p)} style={{
            display:'flex', alignItems:'center', gap:5,
            background:T.surface2, border:`1px solid ${T.border}`,
            borderRadius:7, padding:'5px 10px', cursor:'pointer', transition:'all 0.15s',
          }}
            onMouseEnter={e => e.currentTarget.style.borderColor=T.border2}
            onMouseLeave={e => e.currentTarget.style.borderColor=T.border}
          >
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke={T.text3} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
            </svg>
            <span style={{ fontSize:11, color:T.text1, fontWeight:600, fontFamily:'Montserrat,sans-serif' }}>{selectedWard}</span>
            <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke={T.text3} strokeWidth="2.5" strokeLinecap="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>

          {wardOpen && (
            <div style={{
              position:'absolute', top:'calc(100% + 6px)', right:0,
              background:T.surface, border:`1px solid ${T.border2}`,
              borderRadius:10, boxShadow:T.shadowLg, minWidth:185,
              zIndex:9999, overflow:'hidden', animation:'fadeUp 0.12s ease both',
            }}>
              <div style={{ padding:'7px 10px 5px', fontSize:8, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase', color:T.text3, fontFamily:'DM Mono,monospace', borderBottom:`1px solid ${T.border}` }}>
                Select Location
              </div>
              <div style={{ maxHeight:230, overflowY:'auto' }}>
                {WARDS.map(w => (
                  <button key={w} onClick={() => { setSelectedWard(w); setWardOpen(false) }}
                    style={{
                      width:'100%', textAlign:'left', padding:'7px 12px',
                      background: w===selectedWard ? T.navActive : 'transparent',
                      border:'none', cursor:'pointer', fontSize:12,
                      color: w===selectedWard ? T.navText : T.text1,
                      fontWeight: w===selectedWard ? 700 : 400,
                      fontFamily:'Montserrat,sans-serif', transition:'background 0.1s',
                    }}
                    onMouseEnter={e => { if (w!==selectedWard) e.currentTarget.style.background=T.surface2 }}
                    onMouseLeave={e => { if (w!==selectedWard) e.currentTarget.style.background='transparent' }}
                  >
                    {w==='Pune City' ? '🏙 Pune City (All Wards)' : w}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* CPCB Dataset Badge */}
        <div style={{ display:'flex', alignItems:'center', gap:5, padding:'4px 10px', borderRadius:7, background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.2)' }}>
          <div style={{ width:5, height:5, borderRadius:'50%', background:'#3b82f6' }} />
          <span style={{ fontSize:10, fontWeight:700, color:'#3b82f6', fontFamily:'DM Mono,monospace' }}>CPCB Dataset</span>
        </div>

        {/* Time */}
        <div style={{ textAlign:'right' }}>
          <div style={{ fontSize:12, color:T.text1, fontWeight:600, fontFamily:'DM Mono,monospace' }}>{timeStr}</div>
          <div style={{ fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace' }}>{dateStr}</div>
        </div>

        {/* Dark Toggle */}
        <button onClick={() => setDark(!dark)} title="Toggle Dark Mode (D)" style={{
          width:30, height:30, borderRadius:8, background:T.surface2,
          border:`1px solid ${T.border}`, cursor:'pointer',
          display:'flex', alignItems:'center', justifyContent:'center',
          color:T.text2, transition:'all 0.2s',
        }}
          onMouseEnter={e => e.currentTarget.style.background=T.surface3}
          onMouseLeave={e => e.currentTarget.style.background=T.surface2}
        >
          {dark
            ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="5"/>
                <line x1="12" y1="1"     x2="12" y2="3"/>
                <line x1="12" y1="21"    x2="12" y2="23"/>
                <line x1="4.22" y1="4.22"   x2="5.64" y2="5.64"/>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                <line x1="1"  y1="12"    x2="3"  y2="12"/>
                <line x1="21" y1="12"    x2="23" y2="12"/>
                <line x1="4.22" y1="19.78"  x2="5.64" y2="18.36"/>
                <line x1="18.36" y1="5.64"  x2="19.78" y2="4.22"/>
              </svg>
            : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
              </svg>
          }
        </button>

        {/* Hackathon Badge */}
        <div style={{ display:'flex', flexDirection:'column', alignItems:'flex-end', gap:1 }}>
          <div style={{
            background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.2)',
            borderRadius:6, padding:'3px 9px',
            fontSize:9, fontWeight:800, color:'#ef4444',
            fontFamily:'Montserrat,sans-serif', letterSpacing:'0.4px',
          }}>AMD Slingshot 2026</div>
          <div style={{ fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace', letterSpacing:'0.3px' }}>
            Hackathon Entry
          </div>
        </div>
      </div>
    </header>
  )
}
