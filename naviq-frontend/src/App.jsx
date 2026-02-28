import { useState, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import Dashboard from './pages/Dashboard'
import HistoricalPatterns from './pages/HistoricalPatterns'
import SourceAttribution from './pages/SourceAttribution'
import Interventions from './pages/Interventions'
import MapView from './pages/MapView'
import GoOut from './pages/GoOut'

// ── Theme tokens — defined BEFORE default export (Vite Fast Refresh requirement) ──
export const LIGHT = {
  bg:'#eff1f5', surface:'#ffffff', surface2:'#f5f6f9', surface3:'#eceef2',
  border:'rgba(0,0,0,0.07)', border2:'rgba(0,0,0,0.13)',
  text1:'#0d0d12', text2:'#52526a', text3:'#9898b0',
  nav:'#ffffff', navBorder:'rgba(0,0,0,0.07)', navActive:'#eef3ff', navText:'#1d4ed8',
  shadow:'0 1px 3px rgba(0,0,0,0.05),0 4px 12px rgba(0,0,0,0.07)',
  shadowMd:'0 4px 10px rgba(0,0,0,0.08),0 12px 28px rgba(0,0,0,0.10)',
  shadowLg:'0 8px 20px rgba(0,0,0,0.10),0 24px 48px rgba(0,0,0,0.12)',
  ticker:'#f8f9fc', tickerBorder:'rgba(0,0,0,0.07)',
  glass:'rgba(255,255,255,0.95)', isDark:false,
}
export const DARK = {
  bg:'#0c0c0e', surface:'#161618', surface2:'#1e1e22', surface3:'#26262c',
  border:'rgba(255,255,255,0.06)', border2:'rgba(255,255,255,0.11)',
  text1:'#ededf0', text2:'#88889a', text3:'#505062',
  nav:'#111114', navBorder:'rgba(255,255,255,0.05)', navActive:'rgba(255,255,255,0.07)', navText:'#c8c8e0',
  shadow:'0 1px 3px rgba(0,0,0,0.6),0 4px 12px rgba(0,0,0,0.7)',
  shadowMd:'0 4px 10px rgba(0,0,0,0.7),0 12px 28px rgba(0,0,0,0.8)',
  shadowLg:'0 8px 20px rgba(0,0,0,0.8),0 24px 48px rgba(0,0,0,0.9)',
  ticker:'#111114', tickerBorder:'rgba(255,255,255,0.05)',
  glass:'rgba(14,14,16,0.95)', isDark:true,
}

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [ward, setWard] = useState('Pune City')
  const [dark, setDark] = useState(true)

  useEffect(() => {
    const map = {
      '1':'dashboard','2':'map','3':'historical',
      '4':'attribution','5':'interventions','6':'goout',
    }
    const h = (e) => {
      if (e.target.tagName==='INPUT' || e.target.tagName==='SELECT') return
      if (map[e.key]) setPage(map[e.key])
      if (e.key==='d' || e.key==='D') setDark(p=>!p)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  const T = dark ? DARK : LIGHT

  const pages = {
    dashboard:     <Dashboard selectedWard={ward} setSelectedWard={setWard} T={T}/>,
    map:           <MapView selectedWard={ward} setSelectedWard={setWard} T={T} dark={dark}/>,
    historical:    <HistoricalPatterns T={T}/>,
    attribution:   <SourceAttribution T={T}/>,
    interventions: <Interventions T={T}/>,
    goout:         <GoOut selectedWard={ward} T={T}/>,
  }

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', background:T.bg, transition:'background 0.3s' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Montserrat:wght@300;400;500;600;700;800;900&family=DM+Mono:wght@400;500;600&display=swap');
        *,*::before,*::after { box-sizing:border-box; margin:0; padding:0 }
        html,body,#root { height:100% }
        body { -webkit-font-smoothing:antialiased; font-family:'Montserrat',sans-serif; font-size:14px }
        ::-webkit-scrollbar { width:3px }
        ::-webkit-scrollbar-track { background:transparent }
        ::-webkit-scrollbar-thumb { background:${T.border2}; border-radius:3px }
        @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0.15} }
        .blink { animation:blink 2s ease-in-out infinite }
        select option { background:${T.surface}; color:${T.text1} }
      `}</style>
      <Sidebar activePage={page} setActivePage={setPage} T={T} selectedWard={ward}/>
      <div style={{ display:'flex', flexDirection:'column', flex:1, minWidth:0, overflow:'hidden' }}>
        <Header selectedWard={ward} setSelectedWard={setWard} activePage={page} T={T} dark={dark} setDark={setDark}/>
        <main key={page} style={{ flex:1, overflowY:'auto', padding:'18px 22px', background:T.bg, animation:'fadeUp 0.25s ease both' }}>
          {pages[page]}
        </main>
      </div>
      {/* Ghost credit — 18% opacity, barely visible, always present */}
      <div style={{
        position:'fixed', bottom:8, right:12, zIndex:9999,
        fontSize:8, fontFamily:'DM Mono,monospace', letterSpacing:'0.4px',
        color: dark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.18)',
        pointerEvents:'none', userSelect:'none',
      }}>
        Wild Impala · Samarth Lad · 2026
      </div>
    </div>
  )
}
