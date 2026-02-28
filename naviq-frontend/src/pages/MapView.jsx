import { useState, useEffect, useRef } from 'react'
import { getAQIColor, getAQICategory, fetchCommute } from '../data/api'

// ── All coordinates verified against OpenStreetMap / Google Maps ──────────
const WARDS = [
  { name:'Bhosari MIDC',  aqi:198, trend:'up',   lat:18.6486, lng:73.8470, source:'Industrial',   winterRisk:91 },
  { name:'Pimpri',        aqi:168, trend:'up',   lat:18.6230, lng:73.8006, source:'Industrial',   winterRisk:84 },
  { name:'Chinchwad',     aqi:145, trend:'same', lat:18.6160, lng:73.8050, source:'Industrial',   winterRisk:76 },
  { name:'Dhanori',       aqi:138, trend:'up',   lat:18.5947, lng:73.9042, source:'Crop Burning', winterRisk:71 },
  { name:'Wakad',         aqi:98,  trend:'down', lat:18.5939, lng:73.7608, source:'Vehicular',    winterRisk:47 },
  { name:'Viman Nagar',   aqi:115, trend:'down', lat:18.5674, lng:73.9134, source:'Vehicular',    winterRisk:58 },
  { name:'Baner',         aqi:88,  trend:'down', lat:18.5590, lng:73.7868, source:'Vehicular',    winterRisk:40 },
  { name:'Aundh',         aqi:82,  trend:'down', lat:18.5621, lng:73.8071, source:'Vehicular',    winterRisk:36 },
  { name:'Shivajinagar',  aqi:108, trend:'down', lat:18.5308, lng:73.8474, source:'Vehicular',    winterRisk:54 },
  { name:'Kothrud',       aqi:94,  trend:'down', lat:18.5074, lng:73.8077, source:'Vehicular',    winterRisk:44 },
  { name:'Hadapsar',      aqi:156, trend:'up',   lat:18.5089, lng:73.9260, source:'Vehicular',    winterRisk:79 },
  { name:'Kondhwa',       aqi:132, trend:'same', lat:18.4678, lng:73.8930, source:'Dust',         winterRisk:68 },
  { name:'Sinhagad Rd',   aqi:121, trend:'same', lat:18.4897, lng:73.8095, source:'Dust',         winterRisk:62 },
  { name:'Ambegaon',      aqi:102, trend:'same', lat:18.4662, lng:73.8418, source:'Dust',         winterRisk:50 },
  { name:'Katraj',        aqi:128, trend:'down', lat:18.4534, lng:73.8629, source:'Vehicular',    winterRisk:65 },
]

export default function MapView({ selectedWard, setSelectedWard, T, dark }) {
  const mapRef       = useRef(null)
  const leafletRef   = useRef(null)
  const tileRef      = useRef(null)
  const markersRef   = useRef([])
  const [mapReady,    setMapReady]    = useState(false)
  const [home,        setHome]        = useState('Kothrud')
  const [work,        setWork]        = useState('Hadapsar')
  const [commute,     setCommute]     = useState(null)
  const [compareA,    setCompareA]    = useState('Bhosari MIDC')
  const [compareB,    setCompareB]    = useState('Aundh')
  const [showCompare, setShowCompare] = useState(false)

  const maxAQI = Math.max(...WARDS.map(w => w.aqi))
  const minAQI = Math.min(...WARDS.map(w => w.aqi))
  const getR   = aqi => 11 + ((aqi - minAQI) / (maxAQI - minAQI)) * 19

  // ── Update commute when wards change ──
  useEffect(() => {
    const hAQI = WARDS.find(w => w.name === home)?.aqi || 100
    const wAQI = WARDS.find(w => w.name === work)?.aqi || 100
    fetchCommute(hAQI, wAQI).then(r => { if (r) setCommute(r) })
  }, [home, work])

  // ── Init Leaflet ───────────────────────────────────────────────────────
  useEffect(() => {
    if (leafletRef.current) return
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link')
      link.id   = 'leaflet-css'
      link.rel  = 'stylesheet'
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'
      document.head.appendChild(link)
    }
    import('leaflet').then(L => {
      delete L.Icon.Default.prototype._getIconUrl
      const map = L.map(mapRef.current, {
        center: [18.5360, 73.8567],
        zoom: 11,
        minZoom: 9,
        maxZoom: 17,
        zoomControl: true,
        attributionControl: true,
        maxBounds: [[17.8, 73.2], [19.2, 74.6]],
        maxBoundsViscosity: 0.85,
      })

      // India-localised OSM — shows Indian place names, districts, Pune wards correctly
      const tileUrl = dark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
      const tile = L.tileLayer(tileUrl, {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        subdomains: 'abcd',
        maxZoom: 19,
      })
      tile.addTo(map)
      tileRef.current = tile

      const markers = WARDS.map(ward => {
        const color = getAQIColor(ward.aqi)
        const r     = getR(ward.aqi)
        const circle = L.circleMarker([ward.lat, ward.lng], {
          radius: r,
          fillColor: color,
          color: color,
          weight: ward.aqi > 150 ? 2.5 : 1.5,
          opacity: 0.95,
          fillOpacity: 0.55,
        })

        // Tooltip styled inline — no className needed
        const tooltipHtml = `
          <div style="
            background:${dark ? '#1e1e22' : '#ffffff'};
            border:1.5px solid ${dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'};
            border-radius:11px;
            padding:10px 13px;
            font-family:'Montserrat',sans-serif;
            box-shadow:0 8px 24px rgba(0,0,0,${dark?'0.6':'0.15'});
            min-width:150px;
          ">
            <div style="font-weight:700;font-size:12px;color:${dark?'#ededf0':'#0d0d12'};margin-bottom:6px">${ward.name}</div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
              <span style="font-size:22px;font-weight:800;color:${color};font-family:'DM Mono',monospace;line-height:1">${ward.aqi}</span>
              <span style="font-size:10px;color:${color};font-weight:700;background:${color}20;padding:2px 8px;border-radius:5px">${getAQICategory(ward.aqi)}</span>
            </div>
            <div style="font-size:10px;color:${dark?'#88889a':'#52526a'};margin-top:2px">
              ${ward.source} &nbsp;·&nbsp; ${ward.trend==='up'?'↑ Worsening':ward.trend==='down'?'↓ Improving':'→ Stable'}
            </div>
          </div>`

        circle.bindTooltip(tooltipHtml, {
          permanent: false,
          direction: 'top',
          offset: L.point(0, -(r + 6)),
          opacity: 1,
          className: 'leaflet-tooltip-clean',
        })

        circle.on('click', () => {
          setSelectedWard(ward.name)
          map.flyTo([ward.lat, ward.lng], 13, { duration: 0.7 })
        })

        circle.addTo(map)
        return { circle, ward }
      })

      markersRef.current = markers
      leafletRef.current = map
      setMapReady(true)
    })

    return () => {
      if (leafletRef.current) {
        leafletRef.current.remove()
        leafletRef.current = null
        tileRef.current = null
      }
    }
  }, [])

  // ── Reactively swap tile layer when dark prop changes ──────────────────
  useEffect(() => {
    if (!leafletRef.current || !tileRef.current) return
    import('leaflet').then(L => {
      tileRef.current.remove()
      const url = dark
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
      const newTile = L.tileLayer(url, {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        subdomains: 'abcd',
        maxZoom: 19,
      })
      newTile.addTo(leafletRef.current)
      tileRef.current = newTile
    })
  }, [dark])

  // ── Highlight selected marker ──────────────────────────────────────────
  useEffect(() => {
    if (!mapReady) return
    markersRef.current.forEach(({ circle, ward }) => {
      const color  = getAQIColor(ward.aqi)
      const r      = getR(ward.aqi)
      const active = ward.name === selectedWard
      circle.setStyle({
        radius:      active ? r + 5 : r,
        fillOpacity: active ? 0.88 : 0.55,
        weight:      active ? 3.5  : ward.aqi > 150 ? 2.5 : 1.5,
      })
    })
  }, [selectedWard, mapReady])

  const sel      = WARDS.find(w => w.name === selectedWard)
  const card     = { background:T.surface, border:`1px solid ${T.border}`, borderRadius:13, boxShadow:T.shadow }
  const selStyle = {
    background:T.surface2, border:`1px solid ${T.border}`,
    borderRadius:8, padding:'6px 10px', fontSize:12, color:T.text1,
    width:'100%', fontFamily:'Montserrat,sans-serif', cursor:'pointer', outline:'none',
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:13 }}>

      {/* Inject tooltip CSS once */}
      <style>{`
        .leaflet-tooltip-clean {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .leaflet-tooltip-clean::before { display: none !important; }
      `}</style>

      {/* ── Stat Cards ── */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:12 }}>
        {[
          { label:'Wards Monitored', val:WARDS.length,     sub:'Historical Patterns',          color:'#3b82f6' },
          { label:'Most Polluted',   val:'Bhosari MIDC',   sub:'AQI 198 · Industrial Zone',    color:'#ef4444' },
          { label:'Cleanest Ward',   val:'Aundh',          sub:'AQI 82 · Improving',           color:'#22c55e' },
          { label:'City Average',    val:Math.round(WARDS.reduce((s,w)=>s+w.aqi,0)/WARDS.length),
                                                            sub:'Moderate · CPCB 2024',         color:'#f59e0b' },
        ].map(c => (
          <div key={c.label} style={{ ...card, padding:'13px 15px', borderTop:`2px solid ${c.color}` }}>
            <div style={{ fontSize:8, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase', color:T.text3, fontFamily:'DM Mono,monospace', marginBottom:5 }}>
              {c.label}
            </div>
            <div style={{ fontSize:18, fontWeight:800, color:c.color, fontFamily:'DM Mono,monospace', lineHeight:1, marginBottom:2 }}>{c.val}</div>
            <div style={{ fontSize:10, color:T.text2, fontFamily:'Montserrat,sans-serif' }}>{c.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Ward vs Ward Comparison ── */}
      <div style={{ ...card, padding:0, overflow:'hidden' }}>
        <button onClick={() => setShowCompare(p=>!p)} style={{
          width:'100%', display:'flex', justifyContent:'space-between', alignItems:'center',
          padding:'11px 16px', background:'transparent', border:'none', cursor:'pointer',
        }}>
          <div style={{ display:'flex', alignItems:'center', gap:9 }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={T.text2} strokeWidth="2" strokeLinecap="round">
              <rect x="3" y="3" width="7" height="18"/><rect x="14" y="3" width="7" height="18"/>
            </svg>
            <span style={{ fontSize:12, fontWeight:700, color:T.text1, fontFamily:'Montserrat,sans-serif' }}>Ward vs Ward Comparison</span>
            <span style={{ fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace' }}>Industrial vs Residential · Side-by-side AQI</span>
          </div>
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={T.text3} strokeWidth="2.5" strokeLinecap="round"
            style={{ transform:showCompare?'rotate(180deg)':'rotate(0deg)', transition:'transform 0.2s', flexShrink:0 }}>
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        </button>

        {showCompare && (() => {
          const wA = WARDS.find(w => w.name === compareA)
          const wB = WARDS.find(w => w.name === compareB)
          if (!wA || !wB) return null
          const diff   = wA.aqi - wB.aqi
          const maxVal = Math.max(wA.aqi, wB.aqi, 1)
          const ss = { background:T.surface2, border:`1px solid ${T.border}`, borderRadius:7, padding:'6px 9px', fontSize:11, color:T.text1, fontFamily:'Montserrat,sans-serif', cursor:'pointer', outline:'none' }
          const rows = [
            { label:'AQI',        aVal:wA.aqi,        bVal:wB.aqi,        fmt:v=>`${v}`,  col:v=>getAQIColor(v),                                     bar:true  },
            { label:'Source',     aVal:wA.source,      bVal:wB.source,     fmt:v=>v,       col:()=>T.text1,                                            bar:false },
            { label:'WinterRisk', aVal:wA.winterRisk,  bVal:wB.winterRisk, fmt:v=>`${v}%`, col:v=>v>75?'#ef4444':v>50?'#f59e0b':'#22c55e',           bar:true  },
            { label:'Trend',      aVal:wA.trend,       bVal:wB.trend,      fmt:v=>v==='up'?'↑ Worse':v==='down'?'↓ Better':'→ Stable',
              col:v=>v==='up'?'#ef4444':v==='down'?'#22c55e':T.text3,                                                                                  bar:false },
          ]
          return (
            <div style={{ padding:'0 16px 16px', borderTop:`1px solid ${T.border}` }}>
              {/* Selectors */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 40px 1fr', gap:8, alignItems:'center', margin:'12px 0' }}>
                <select value={compareA} onChange={e=>setCompareA(e.target.value)} style={{...ss, width:'100%'}}>
                  {WARDS.filter(w=>w.name!==compareB).map(w=><option key={w.name} value={w.name}>{w.name}</option>)}
                </select>
                <div style={{ textAlign:'center', fontSize:11, fontWeight:700, color:T.text3, fontFamily:'DM Mono,monospace' }}>VS</div>
                <select value={compareB} onChange={e=>setCompareB(e.target.value)} style={{...ss, width:'100%'}}>
                  {WARDS.filter(w=>w.name!==compareA).map(w=><option key={w.name} value={w.name}>{w.name}</option>)}
                </select>
              </div>
              {/* Hero numbers */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 56px 1fr', gap:8, padding:'12px 14px', borderRadius:10, background:T.surface2, border:`1px solid ${T.border}`, marginBottom:10 }}>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontSize:34, fontWeight:900, color:getAQIColor(wA.aqi), fontFamily:'DM Mono,monospace', lineHeight:1 }}>{wA.aqi}</div>
                  <div style={{ fontSize:10, color:getAQIColor(wA.aqi), fontWeight:700, fontFamily:'DM Mono,monospace' }}>{getAQICategory(wA.aqi)}</div>
                  <div style={{ fontSize:11, fontWeight:600, color:T.text1, marginTop:4, fontFamily:'Montserrat,sans-serif' }}>{wA.name}</div>
                </div>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center' }}>
                  <div style={{ fontSize:14, fontWeight:800, fontFamily:'DM Mono,monospace', color:diff>0?'#ef4444':diff<0?'#22c55e':T.text3 }}>
                    {diff>0?`+${diff}`:diff}
                  </div>
                  <div style={{ fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace' }}>pts</div>
                </div>
                <div style={{ textAlign:'center' }}>
                  <div style={{ fontSize:34, fontWeight:900, color:getAQIColor(wB.aqi), fontFamily:'DM Mono,monospace', lineHeight:1 }}>{wB.aqi}</div>
                  <div style={{ fontSize:10, color:getAQIColor(wB.aqi), fontWeight:700, fontFamily:'DM Mono,monospace' }}>{getAQICategory(wB.aqi)}</div>
                  <div style={{ fontSize:11, fontWeight:600, color:T.text1, marginTop:4, fontFamily:'Montserrat,sans-serif' }}>{wB.name}</div>
                </div>
              </div>
              {/* Metric rows */}
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {rows.map(m => (
                  <div key={m.label}>
                    <div style={{ display:'grid', gridTemplateColumns:'1fr 70px 1fr', marginBottom: m.bar ? 4 : 0 }}>
                      <span style={{ fontSize:11, fontWeight:700, color:m.col(m.aVal), fontFamily:'DM Mono,monospace' }}>{m.fmt(m.aVal)}</span>
                      <span style={{ fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace', textAlign:'center' }}>{m.label}</span>
                      <span style={{ fontSize:11, fontWeight:700, color:m.col(m.bVal), fontFamily:'DM Mono,monospace', textAlign:'right' }}>{m.fmt(m.bVal)}</span>
                    </div>
                    {m.bar && (
                      <div style={{ display:'grid', gridTemplateColumns:'1fr 70px 1fr', gap:4 }}>
                        <div style={{ height:3, background:T.surface3, borderRadius:2, overflow:'hidden', transform:'scaleX(-1)' }}>
                          <div style={{ height:'100%', width:`${(m.aVal/maxVal)*100}%`, background:m.col(m.aVal), borderRadius:2 }}/>
                        </div>
                        <div/>
                        <div style={{ height:3, background:T.surface3, borderRadius:2, overflow:'hidden' }}>
                          <div style={{ height:'100%', width:`${(m.bVal/maxVal)*100}%`, background:m.col(m.bVal), borderRadius:2 }}/>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {/* Verdict */}
              <div style={{ marginTop:10, padding:'8px 12px', borderRadius:8, background:'rgba(59,130,246,0.07)', border:'1px solid rgba(59,130,246,0.18)', fontSize:11, color:T.text2, fontFamily:'Montserrat,sans-serif', lineHeight:1.6 }}>
                {diff > 0
                  ? <><strong style={{color:'#3b82f6'}}>{wB.name}</strong> is {diff} AQI pts cleaner — {wB.source} vs {wA.source} source dominance.</>
                  : diff < 0
                  ? <><strong style={{color:'#3b82f6'}}>{wA.name}</strong> is {Math.abs(diff)} AQI pts cleaner — {wA.source} vs {wB.source} source dominance.</>
                  : <>Both wards at equal AQI levels.</>}
              </div>
            </div>
          )
        })()}
      </div>

      {/* ── Map + Side Panel ── */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 215px', gap:13 }}>

        {/* Map */}
        <div style={{ ...card, overflow:'hidden', position:'relative' }}>
          {/* AQI Scale Legend */}
          <div style={{
            position:'absolute', top:12, right:12, zIndex:1000,
            background:T.glass, backdropFilter:'blur(12px)',
            borderRadius:10, padding:'9px 12px',
            border:`1px solid ${T.border}`, boxShadow:T.shadowMd,
          }}>
            <div style={{ fontSize:8, fontWeight:700, color:T.text3, letterSpacing:'0.8px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:7 }}>
              AQI Scale
            </div>
            {[
              ['Good',       '#22c55e', '≤ 50'],
              ['Satisfactory','#84cc16', '≤ 100'],
              ['Moderate',   '#f59e0b', '≤ 200'],
              ['Poor',       '#f97316', '≤ 300'],
              ['Very Poor',  '#ef4444', '≤ 400'],
            ].map(([l, c, r]) => (
              <div key={l} style={{ display:'flex', alignItems:'center', gap:6, marginBottom:4 }}>
                <div style={{ width:8, height:8, borderRadius:'50%', background:c, flexShrink:0 }}/>
                <span style={{ fontSize:10, color:T.text2, flex:1, fontFamily:'Montserrat,sans-serif' }}>{l}</span>
                <span style={{ fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace' }}>{r}</span>
              </div>
            ))}
            <div style={{ marginTop:6, paddingTop:6, borderTop:`1px solid ${T.border}`, fontSize:9, color:T.text3, fontFamily:'Montserrat,sans-serif' }}>
              Bubble Size = AQI Severity
            </div>
          </div>

          {/* Wind Direction — top-left, bold and clearly visible */}
          <div style={{
            position:'absolute', top:12, left:12, zIndex:1000,
            background:T.glass, backdropFilter:'blur(14px)',
            borderRadius:12, padding:'11px 14px',
            border:`1.5px solid ${T.border2}`, boxShadow:T.shadowMd,
            minWidth:178,
          }}>
            <div style={{ fontSize:8, fontWeight:700, color:T.text3, letterSpacing:'1px', textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:9 }}>
              Prevailing Wind
            </div>

            {/* Winter — NW→SE */}
            <div style={{ display:'flex', alignItems:'center', gap:11, marginBottom:9 }}>
              <svg width="48" height="48" viewBox="0 0 48 48" style={{ flexShrink:0 }}>
                <circle cx="24" cy="24" r="22" fill="none" stroke={T.border2} strokeWidth="1.5"/>
                {[['N',24,5],['S',24,44],['W',4,25],['E',44,25]].map(([l,x,y])=>(
                  <text key={l} x={x} y={y} textAnchor="middle" dominantBaseline="middle"
                    style={{fontSize:'8px', fill:T.text2, fontFamily:'DM Mono,monospace', fontWeight:700}}>{l}</text>
                ))}
                {/* origin dot */}
                <circle cx="13" cy="13" r="3.5" fill="#3b82f6" opacity="0.7"/>
                {/* shaft */}
                <line x1="13" y1="13" x2="34" y2="34" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round"/>
                {/* arrowhead */}
                <polygon points="34,34 25,30 30,25" fill="#3b82f6"/>
              </svg>
              <div>
                <div style={{fontSize:12, fontWeight:800, color:'#3b82f6', fontFamily:'DM Mono,monospace', lineHeight:1}}>NW → SE</div>
                <div style={{fontSize:10, color:T.text2, fontFamily:'Montserrat,sans-serif', marginTop:3}}>Winter · Oct–Feb</div>
              </div>
            </div>

            <div style={{fontSize:9, color:T.text2, fontFamily:'Montserrat,sans-serif', lineHeight:1.55, marginBottom:8}}>
              Bhosari MIDC smog drifts SE toward Shivajinagar &amp; Hadapsar
            </div>

            {/* Monsoon — SW→NE */}
            <div style={{ display:'flex', alignItems:'center', gap:11, paddingTop:8, borderTop:`1px solid ${T.border}` }}>
              <svg width="38" height="38" viewBox="0 0 38 38" style={{ flexShrink:0 }}>
                <circle cx="19" cy="19" r="17" fill="none" stroke={T.border2} strokeWidth="1.5"/>
                {[['N',19,4],['S',19,35],['W',3,20],['E',35,20]].map(([l,x,y])=>(
                  <text key={l} x={x} y={y} textAnchor="middle" dominantBaseline="middle"
                    style={{fontSize:'6px', fill:T.text2, fontFamily:'DM Mono,monospace', fontWeight:700}}>{l}</text>
                ))}
                <circle cx="11" cy="28" r="3" fill="#22c55e" opacity="0.7"/>
                <line x1="11" y1="28" x2="27" y2="11" stroke="#22c55e" strokeWidth="3" strokeLinecap="round"/>
                <polygon points="27,11 18,15 23,21" fill="#22c55e"/>
              </svg>
              <div>
                <div style={{fontSize:11, fontWeight:700, color:'#22c55e', fontFamily:'DM Mono,monospace', lineHeight:1}}>SW → NE</div>
                <div style={{fontSize:9, color:T.text2, fontFamily:'Montserrat,sans-serif', marginTop:3}}>Monsoon · Jun–Sep · Cleaner</div>
              </div>
            </div>
          </div>

          {/* Hint — bottom right, away from wind panel */}
          <div style={{ position:'absolute', bottom:10, right:12, zIndex:1000, background:T.glass, backdropFilter:'blur(10px)', borderRadius:7, padding:'4px 9px', border:`1px solid ${T.border}`, fontSize:8, color:T.text3, fontFamily:'DM Mono,monospace' }}>
            Click Any Bubble To Select Ward
          </div>

          <div ref={mapRef} style={{ width:'100%', height:460 }}/>
        </div>

        {/* Right Panel */}
        <div style={{ display:'flex', flexDirection:'column', gap:10, overflowY:'auto' }}>

          {/* Selected Ward */}
          {sel && (() => {
            const color = getAQIColor(sel.aqi)
            return (
              <div style={{ ...card, padding:'13px', borderLeft:`3px solid ${color}` }}>
                <div style={{ fontSize:8, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase', color:T.text3, fontFamily:'DM Mono,monospace', marginBottom:6 }}>
                  Selected Ward
                </div>
                <div style={{ fontWeight:800, fontSize:12, color:T.text1, marginBottom:1, fontFamily:'Montserrat,sans-serif' }}>
                  {sel.name}
                </div>
                <div style={{ fontSize:28, fontWeight:800, color, fontFamily:'DM Mono,monospace', lineHeight:1, marginBottom:1 }}>
                  {sel.aqi}
                </div>
                <div style={{ fontSize:11, color, fontWeight:600, marginBottom:8, fontFamily:'Montserrat,sans-serif' }}>
                  {getAQICategory(sel.aqi)}
                </div>
                {[
                  ['Trend',       sel.trend==='up' ? '↑ Worsening' : sel.trend==='down' ? '↓ Improving' : '→ Stable',
                                  sel.trend==='up' ? '#ef4444' : sel.trend==='down' ? '#22c55e' : T.text3],
                  ['Source',      sel.source,   T.text1],
                  ['Winter Risk', `${sel.winterRisk}% Days > 200`, sel.winterRisk>75 ? '#ef4444' : '#f59e0b'],
                ].map(([l, v, c]) => (
                  <div key={l} style={{ display:'flex', justifyContent:'space-between', padding:'4px 0', borderBottom:`1px solid ${T.border}`, fontSize:11 }}>
                    <span style={{ color:T.text3, fontFamily:'Montserrat,sans-serif' }}>{l}</span>
                    <span style={{ fontWeight:600, color:c, fontFamily:'DM Mono,monospace', fontSize:10 }}>{v}</span>
                  </div>
                ))}
              </div>
            )
          })()}

          {/* Commute Safety */}
          <div style={{ ...card, padding:'13px' }}>
            <div style={{ fontWeight:700, fontSize:12, color:T.text1, marginBottom:9, fontFamily:'Montserrat,sans-serif' }}>
              Commute Safety
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:6, marginBottom:9 }}>
              {[['Home Ward', home, setHome], ['Work Ward', work, setWork]].map(([l, v, fn]) => (
                <div key={l}>
                  <div style={{ fontSize:8, fontWeight:700, letterSpacing:'0.8px', textTransform:'uppercase', color:T.text3, marginBottom:3, fontFamily:'DM Mono,monospace' }}>
                    {l}
                  </div>
                  <select value={v} onChange={e => fn(e.target.value)} style={selStyle}>
                    {WARDS.map(w => (
                      <option key={w.name} value={w.name}>{w.name} · {w.aqi}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            {commute && (
              <div style={{ background:T.surface2, borderRadius:9, padding:'10px', border:`1px solid ${T.border}` }}>
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-end', marginBottom:6 }}>
                  <div>
                    <div style={{ fontSize:8, color:T.text3, textTransform:'uppercase', fontFamily:'DM Mono,monospace', marginBottom:2 }}>Safety Score</div>
                    <div style={{ fontSize:30, fontWeight:800, fontFamily:'DM Mono,monospace', lineHeight:1,
                      color: commute.score>70 ? '#22c55e' : commute.score>40 ? '#f59e0b' : '#ef4444' }}>
                      {commute.score}
                    </div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <div style={{ fontSize:9, color:T.text3, fontFamily:'DM Mono,monospace' }}>≈ {commute.cig_equivalent} cigs/day</div>
                    <div style={{ fontSize:8, color:T.text3, marginTop:2, fontFamily:'Montserrat,sans-serif' }}>Best At {commute.best_hour}</div>
                  </div>
                </div>
                <div style={{ fontSize:10, color:T.text2, fontFamily:'Montserrat,sans-serif', lineHeight:1.5 }}>
                  {commute.label}
                </div>
              </div>
            )}
          </div>

          {/* All Wards List */}
          <div style={{ ...card, padding:'13px', flex:1 }}>
            <div style={{ fontSize:8, fontWeight:700, letterSpacing:'1px', textTransform:'uppercase', color:T.text3, fontFamily:'DM Mono,monospace', marginBottom:8 }}>
              All Wards
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
              {[...WARDS].sort((a, b) => b.aqi - a.aqi).map(w => {
                const color  = getAQIColor(w.aqi)
                const active = w.name === selectedWard
                return (
                  <button key={w.name}
                    onClick={() => {
                      setSelectedWard(w.name)
                      if (leafletRef.current) leafletRef.current.flyTo([w.lat, w.lng], 13, { duration:0.7 })
                    }}
                    style={{
                      display:'flex', justifyContent:'space-between', alignItems:'center',
                      padding:'5px 7px', borderRadius:6, border:'none', cursor:'pointer',
                      background: active ? `${color}10` : 'transparent',
                      transition:'all 0.13s', fontFamily:'Montserrat,sans-serif',
                    }}
                    onMouseEnter={e => { if (!active) e.currentTarget.style.background=T.surface2 }}
                    onMouseLeave={e => { if (!active) e.currentTarget.style.background='transparent' }}>
                    <span style={{ fontSize:11, color:active?color:T.text2, fontWeight:active?700:500 }}>
                      {w.name}
                    </span>
                    <span style={{ fontSize:11, fontWeight:800, color, fontFamily:'DM Mono,monospace' }}>
                      {w.aqi}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
