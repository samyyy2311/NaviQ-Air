export const getAQIColor = (aqi) => {
  if (aqi <= 50)  return '#16a34a'
  if (aqi <= 100) return '#65a30d'
  if (aqi <= 200) return '#d97706'
  if (aqi <= 300) return '#ea580c'
  if (aqi <= 400) return '#dc2626'
  return '#9f1239'
}
export const getAQICategory = (aqi) => {
  if (aqi <= 50)  return 'Good'
  if (aqi <= 100) return 'Satisfactory'
  if (aqi <= 200) return 'Moderate'
  if (aqi <= 300) return 'Poor'
  if (aqi <= 400) return 'Very Poor'
  return 'Severe'
}
export const getAQIBg = (aqi) => {
  if (aqi <= 50)  return 'rgba(22,163,74,0.07)'
  if (aqi <= 100) return 'rgba(101,163,13,0.07)'
  if (aqi <= 200) return 'rgba(217,119,6,0.07)'
  if (aqi <= 300) return 'rgba(234,88,12,0.07)'
  if (aqi <= 400) return 'rgba(220,38,38,0.07)'
  return 'rgba(159,18,57,0.07)'
}
export const getAQIBorder = (aqi) => {
  if (aqi <= 50)  return 'rgba(22,163,74,0.3)'
  if (aqi <= 100) return 'rgba(101,163,13,0.3)'
  if (aqi <= 200) return 'rgba(217,119,6,0.3)'
  if (aqi <= 300) return 'rgba(234,88,12,0.3)'
  if (aqi <= 400) return 'rgba(220,38,38,0.3)'
  return 'rgba(159,18,57,0.3)'
}

export const monthlyAQI = [
  {month:'Jan',aqi:135},{month:'Feb',aqi:129},{month:'Mar',aqi:117},
  {month:'Apr',aqi:97},{month:'May',aqi:95},{month:'Jun',aqi:74},
  {month:'Jul',aqi:67},{month:'Aug',aqi:65},{month:'Sep',aqi:68},
  {month:'Oct',aqi:100},{month:'Nov',aqi:132},{month:'Dec',aqi:144},
]

export const hourlyPM25 = [
  {hour:'12am',pm25:78},{hour:'1am',pm25:82},{hour:'2am',pm25:83},
  {hour:'3am',pm25:85},{hour:'4am',pm25:84},{hour:'5am',pm25:83},
  {hour:'6am',pm25:82},{hour:'7am',pm25:83},{hour:'8am',pm25:88},
  {hour:'9am',pm25:93},{hour:'10am',pm25:95},{hour:'11am',pm25:92},
  {hour:'12pm',pm25:85},{hour:'1pm',pm25:79},{hour:'2pm',pm25:70},
  {hour:'3pm',pm25:65},{hour:'4pm',pm25:60},{hour:'5pm',pm25:56},
  {hour:'6pm',pm25:54},{hour:'7pm',pm25:55},{hour:'8pm',pm25:58},
  {hour:'9pm',pm25:64},{hour:'10pm',pm25:69},{hour:'11pm',pm25:75},
]

export const sourceAttribution = {
  morning:[
    {name:'Vehicular',value:45,color:'#ea580c'},
    {name:'Industrial',value:25,color:'#2563eb'},
    {name:'Dust',value:15,color:'#d97706'},
    {name:'Crop Burning',value:10,color:'#16a34a'},
    {name:'Other',value:5,color:'#9ca3af'},
  ],
  daytime:[
    {name:'Industrial',value:40,color:'#2563eb'},
    {name:'Vehicular',value:25,color:'#ea580c'},
    {name:'Dust',value:20,color:'#d97706'},
    {name:'Crop Burning',value:8,color:'#16a34a'},
    {name:'Other',value:7,color:'#9ca3af'},
  ],
  evening:[
    {name:'Vehicular',value:35,color:'#ea580c'},
    {name:'Crop Burning',value:30,color:'#16a34a'},
    {name:'Industrial',value:20,color:'#2563eb'},
    {name:'Dust',value:10,color:'#d97706'},
    {name:'Other',value:5,color:'#9ca3af'},
  ],
}

export const puneWards = [
  {name:'Bhosari MIDC',aqi:198,trend:'up'},
  {name:'Pimpri',aqi:168,trend:'up'},
  {name:'Hadapsar',aqi:156,trend:'up'},
  {name:'Chinchwad',aqi:145,trend:'same'},
  {name:'Dhanori',aqi:138,trend:'up'},
  {name:'Kondhwa',aqi:132,trend:'same'},
  {name:'Katraj',aqi:128,trend:'down'},
  {name:'Sinhagad Rd',aqi:121,trend:'same'},
  {name:'Viman Nagar',aqi:115,trend:'down'},
  {name:'Shivajinagar',aqi:108,trend:'down'},
  {name:'Ambegaon',aqi:102,trend:'same'},
  {name:'Wakad',aqi:98,trend:'down'},
  {name:'Kothrud',aqi:94,trend:'down'},
  {name:'Baner',aqi:88,trend:'down'},
  {name:'Aundh',aqi:82,trend:'down'},
]

export const interventions = [
  {action:'Restrict heavy vehicles on NH48 (6–10am)',impact:-18,ward:'Hadapsar, Kondhwa',confidence:'87%',type:'Traffic',color:'#dc2626'},
  {action:'Reduce industrial shift hours at Bhosari MIDC',impact:-24,ward:'Bhosari, Pimpri',confidence:'82%',type:'Industrial',color:'#dc2626'},
  {action:'Deploy water sprinklers on Pune-Satara Road',impact:-9,ward:'Katraj, Sinhagad Rd',confidence:'91%',type:'Dust Control',color:'#2563eb'},
  {action:'Enforce odd-even scheme in Shivajinagar',impact:-12,ward:'Shivajinagar, Aundh',confidence:'78%',type:'Traffic',color:'#d97706'},
  {action:'Issue crop burning advisory to Kharadi farmers',impact:-15,ward:'Dhanori, Viman Nagar',confidence:'85%',type:'Agriculture',color:'#d97706'},
]

export const forecast72h = Array.from({length:72},(_,i)=>{
  const diurnal = 1+0.2*Math.sin(((i%24)-10)*Math.PI/12)
  const base = 118
  const noise = (Math.random()-0.5)*10
  const pm25 = Math.max(20,base*diurnal+noise)
  const aqi = Math.min(500,Math.round(pm25*1.6))
  return {time:`+${i}h`,hour:i,aqi,upper:Math.round(aqi*1.15),lower:Math.round(aqi*0.85)}
})
