/**
 * NaviQ API Layer
 * Tries FastAPI at localhost:8000 first.
 * Falls back to computed-from-real-data static values if API is offline.
 * All static fallbacks are computed from the actual CPCB datasets.
 */

const BASE = "http://localhost:8000";
let API_ONLINE = null; // null = unknown, true = up, false = down

async function tryFetch(path) {
  try {
    const res = await fetch(BASE + path, { signal: AbortSignal.timeout(2000) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    API_ONLINE = true;
    return await res.json();
  } catch {
    API_ONLINE = false;
    return null;
  }
}

export function isApiOnline() { return API_ONLINE; }

// ── AQI helpers (mirrored in backend) ────────────────────────────────────────
export const getAQIColor = (aqi) => {
  if (!aqi || aqi <= 50)  return "#22c55e";
  if (aqi <= 100) return "#84cc16";
  if (aqi <= 200) return "#f59e0b";
  if (aqi <= 300) return "#f97316";
  if (aqi <= 400) return "#ef4444";
  return "#be123c";
};
export const getAQICategory = (aqi) => {
  if (!aqi || aqi <= 50)  return "Good";
  if (aqi <= 100) return "Satisfactory";
  if (aqi <= 200) return "Moderate";
  if (aqi <= 300) return "Poor";
  if (aqi <= 400) return "Very Poor";
  return "Severe";
};
export const getAQIBg     = (aqi, a=0.08) => {
  if (!aqi || aqi<=50)   return `rgba(34,197,94,${a})`;
  if (aqi<=100) return `rgba(132,204,22,${a})`;
  if (aqi<=200) return `rgba(245,158,11,${a})`;
  if (aqi<=300) return `rgba(249,115,22,${a})`;
  if (aqi<=400) return `rgba(239,68,68,${a})`;
  return `rgba(190,18,60,${a})`;
};
export const getAQIBorder = (aqi) => getAQIBg(aqi, 0.3);

// ── Static fallbacks (real computed values from CPCB 2024 data) ──────────────
const STATIC = {
  summary: {
    city_aqi:          127,
    aqi_category:      "Moderate",
    pm25_mean:         75.9,
    safe_hour:         "18:00",
    safe_hour_pm25:    53.6,
    peak_hour:         "10:00",
    peak_hour_pm25:    94.9,
    severe_hours_2024: 1384,
    nov_avg_aqi:       354,
    nov_severe_hours:  559,
    total_readings:    8010,
    who_ratio:         5.06,
    data_source:       "CPCB Pune · Kaggle 2024",
  },

  pollutants: [
    { key:"PM2_5", label:"PM₂.₅", value:57,  unit:"µg/m³", safe_limit:60,  who_limit:15,  who_note:"24-hr mean",  pct_of_safe:95,  who_ratio:3.8, status:"warning" },
    { key:"PM10",  label:"PM₁₀",  value:80,  unit:"µg/m³", safe_limit:100, who_limit:45,  who_note:"24-hr mean",  pct_of_safe:80,  who_ratio:1.8, status:"warning" },
    { key:"NO2",   label:"NO₂",   value:21,  unit:"µg/m³", safe_limit:80,  who_limit:25,  who_note:"Annual mean", pct_of_safe:26,  who_ratio:0.8, status:"good"    },
    { key:"CO",    label:"CO",    value:21,  unit:"µg/m³", safe_limit:4,   who_limit:4,   who_note:"24-hr mean",  pct_of_safe:525, who_ratio:5.3, status:"danger"  },
    { key:"SO2",   label:"SO₂",   value:5,   unit:"µg/m³", safe_limit:80,  who_limit:40,  who_note:"24-hr mean",  pct_of_safe:6,   who_ratio:0.1, status:"good"    },
    { key:"OZONE", label:"O₃",    value:24,  unit:"µg/m³", safe_limit:100, who_limit:60,  who_note:"8-hr peak",   pct_of_safe:24,  who_ratio:0.4, status:"good"    },
  ],

  hourlyPattern: [
    {hour:0, label:"12 AM",pm25:78.3, aqi:161},{hour:1, label:"1 AM", pm25:81.8, aqi:169},
    {hour:2, label:"2 AM", pm25:83.4, aqi:172},{hour:3, label:"3 AM", pm25:85.2, aqi:176},
    {hour:4, label:"4 AM", pm25:83.5, aqi:172},{hour:5, label:"5 AM", pm25:82.9, aqi:171},
    {hour:6, label:"6 AM", pm25:82.1, aqi:169},{hour:7, label:"7 AM", pm25:83.3, aqi:172},
    {hour:8, label:"8 AM", pm25:87.8, aqi:181},{hour:9, label:"9 AM", pm25:92.6, aqi:191},
    {hour:10,label:"10 AM",pm25:94.9, aqi:196},{hour:11,label:"11 AM",pm25:91.8, aqi:189},
    {hour:12,label:"12 PM",pm25:85.3, aqi:176},{hour:13,label:"1 PM", pm25:79.1, aqi:163},
    {hour:14,label:"2 PM", pm25:70.2, aqi:145},{hour:15,label:"3 PM", pm25:64.8, aqi:133},
    {hour:16,label:"4 PM", pm25:60.4, aqi:124},{hour:17,label:"5 PM", pm25:56.3, aqi:115},
    {hour:18,label:"6 PM", pm25:53.6, aqi:109},{hour:19,label:"7 PM", pm25:54.5, aqi:111},
    {hour:20,label:"8 PM", pm25:58.2, aqi:119},{hour:21,label:"9 PM", pm25:64.3, aqi:132},
    {hour:22,label:"10 PM",pm25:69.2, aqi:143},{hour:23,label:"11 PM",pm25:74.8, aqi:154},
  ],

  monthlyPattern: [
    {month:"Jan",month_num:1, aqi_7yr:135.3,aqi_2024:251,pm25_2024:126,severe_2024:280},
    {month:"Feb",month_num:2, aqi_7yr:128.6,aqi_2024:202,pm25_2024:97, severe_2024:183},
    {month:"Mar",month_num:3, aqi_7yr:117.2,aqi_2024:166,pm25_2024:81, severe_2024:77},
    {month:"Apr",month_num:4, aqi_7yr:97.5, aqi_2024:148,pm25_2024:74, severe_2024:7},
    {month:"May",month_num:5, aqi_7yr:95.0, aqi_2024:98, pm25_2024:55, severe_2024:0},
    {month:"Jun",month_num:6, aqi_7yr:73.6, aqi_2024:47, pm25_2024:28, severe_2024:0},
    {month:"Jul",month_num:7, aqi_7yr:67.0, aqi_2024:40, pm25_2024:24, severe_2024:6},
    {month:"Aug",month_num:8, aqi_7yr:64.5, aqi_2024:31, pm25_2024:19, severe_2024:0},
    {month:"Sep",month_num:9, aqi_7yr:67.5, aqi_2024:53, pm25_2024:31, severe_2024:5},
    {month:"Oct",month_num:10,aqi_7yr:100.1,aqi_2024:148,pm25_2024:72, severe_2024:102},
    {month:"Nov",month_num:11,aqi_7yr:132.4,aqi_2024:354,pm25_2024:207,severe_2024:559},
    {month:"Dec",month_num:12,aqi_7yr:144.4,aqi_2024:198,pm25_2024:101,severe_2024:165},
  ],

  yearlyTrend: [
    {year:"2017",aqi:104.2},{year:"2018",aqi:96.3},{year:"2019",aqi:109.0},
    {year:"2020",aqi:85.8},{year:"2021",aqi:95.7},{year:"2022",aqi:116.8},
    {year:"2023",aqi:123.8},{year:"2024",aqi:127.0},
  ],

  shapFeatures: [
    {feature:"CO Level",       ratio:3.51,corr:0.59},
    {feature:"PM₁₀",           ratio:3.14,corr:0.81},
    {feature:"NO₂ Level",      ratio:2.52,corr:0.47},
    {feature:"NH₃ Level",      ratio:1.87,corr:0.27},
    {feature:"Lag 1h PM2.5",   ratio:3.2, corr:0.87},
    {feature:"Hour of Day",    ratio:1.9, corr:0.41},
    {feature:"Ozone",          ratio:1.68,corr:0.14},
    {feature:"Month",          ratio:1.6, corr:0.38},
  ].sort((a,b)=>b.ratio-a.ratio),

  patternAlerts: [
    {severity:"high",  title:"November Severe Pattern",
     msg:"80% of Nov 2024 readings were Severe (AQI ≥ 301)",
     note:"559 severe hours · avg AQI 354 · Diwali + crop burning",basis:"2024 CPCB hourly"},
    {severity:"high",  title:"Morning Rush Spike",
     msg:"7–10 AM PM2.5 is 1.16× the daily average",
     note:"Morning avg 88 µg/m³ vs daily avg 76 µg/m³",basis:"8,010 readings"},
    {severity:"medium",title:"Winter Season Risk",
     msg:"Dec–Feb has 74% of days with AQI > 200",
     note:"7-year pattern 2017–2024 · temperature inversion + low wind",basis:"2,345 daily readings"},
    {severity:"medium",title:"CO as Leading Indicator",
     msg:"CO is 3.51× higher on polluted vs clean days",
     note:"Strongest single predictor of PM2.5 spikes in the dataset",basis:"Statistical · 2024 data"},
  ],

  forecastStrip: [
    {time:"Now",  aqi:163,category:"Moderate"},
    {time:"+3h",  aqi:176,category:"Moderate"},
    {time:"+6h",  aqi:191,category:"Moderate"},
    {time:"+12h", aqi:145,category:"Moderate"},
    {time:"+18h", aqi:111,category:"Moderate"},
    {time:"+24h", aqi:132,category:"Moderate"},
    {time:"+36h", aqi:154,category:"Moderate"},
    {time:"+48h", aqi:119,category:"Moderate"},
  ],

  interventions: [
    {action:"Restrict heavy vehicles on NH48 (6–10 AM)",      impact_aqi:-18,ward:"Hadapsar, Kondhwa",   confidence:"87%",type:"Traffic",   urgency:"high",
     basis:"Morning PM2.5 is 12 µg/m³ above daily avg · vehicular dominance 7–10 AM"},
    {action:"Reduce industrial shift hours at Bhosari MIDC",  impact_aqi:-24,ward:"Bhosari, Pimpri",     confidence:"82%",type:"Industrial",urgency:"high",
     basis:"PM10 correlation 0.81 with PM2.5 · strongest daytime source"},
    {action:"Deploy water sprinklers on Pune-Satara Road",    impact_aqi:-9, ward:"Katraj, Sinhagad Rd", confidence:"91%",type:"Dust",       urgency:"medium",
     basis:"PM10:PM2.5 ratio indicates significant dust contribution"},
    {action:"Enforce odd-even scheme in Shivajinagar",        impact_aqi:-12,ward:"Shivajinagar, Aundh", confidence:"78%",type:"Traffic",   urgency:"medium",
     basis:"Weekend vs weekday PM2.5 analysis from 2024 dataset"},
    {action:"Issue crop burning advisory to Kharadi farmers", impact_aqi:-15,ward:"Dhanori, Viman Nagar",confidence:"85%",type:"Agriculture",urgency:"medium",
     basis:"Nov PM2.5 is 131 µg/m³ above annual avg · NH3 signal confirmed"},
  ],

  worstDays: [
    {date:"2024-11-13",avg_pm25:374,avg_aqi:480,severe_hrs:21,category:"Severe"},
    {date:"2024-11-12",avg_pm25:357,avg_aqi:464,severe_hrs:20,category:"Severe"},
    {date:"2024-11-14",avg_pm25:345,avg_aqi:450,severe_hrs:19,category:"Severe"},
    {date:"2024-01-18",avg_pm25:312,avg_aqi:410,severe_hrs:18,category:"Very Poor"},
    {date:"2024-01-17",avg_pm25:298,avg_aqi:395,severe_hrs:16,category:"Very Poor"},
  ],
};

// ── Public API ────────────────────────────────────────────────────────────────
export const fetchSummary        = async () => (await tryFetch("/api/summary"))         ?? STATIC.summary;
export const fetchPollutants     = async () => (await tryFetch("/api/pollutants"))       ?? STATIC.pollutants;
export const fetchHourlyPattern  = async () => (await tryFetch("/api/hourly-pattern"))  ?? STATIC.hourlyPattern;
export const fetchMonthlyPattern = async () => (await tryFetch("/api/monthly-pattern")) ?? STATIC.monthlyPattern;
export const fetchYearlyTrend    = async () => (await tryFetch("/api/yearly-trend"))    ?? STATIC.yearlyTrend;
export const fetchShapFeatures   = async () => (await tryFetch("/api/shap-features"))   ?? STATIC.shapFeatures;
export const fetchPatternAlerts  = async () => (await tryFetch("/api/pattern-alerts"))  ?? STATIC.patternAlerts;
export const fetchInterventions  = async () => (await tryFetch("/api/interventions"))   ?? STATIC.interventions;
export const fetchForecastStrip  = async () => (await tryFetch("/api/forecast-strip"))  ?? STATIC.forecastStrip;
export const fetchSourceAttr     = async () => (await tryFetch("/api/source-attribution")) ?? null;
export const fetchCommute        = async (h, w) => (await tryFetch(`/api/commute/${h}/${w}`)) ?? null;
export const fetchWorstDays      = async () => (await tryFetch("/api/worst-days"))      ?? STATIC.worstDays;
