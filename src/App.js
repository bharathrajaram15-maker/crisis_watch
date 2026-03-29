import { useState, useEffect, useRef, useCallback, createContext, useContext } from "react";

/* ═══════════════════ TOAST SYSTEM ═══════════════════ */
const ToastContext = createContext(null);
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const add = useCallback((msg, type = "info", duration = 5000) => {
    const id = Date.now() + Math.random();
    setToasts(p => [...p, { id, msg, type }]);
    setTimeout(() => setToasts(p => p.filter(t => t.id !== id)), duration);
  }, []);
  const remove = useCallback(id => setToasts(p => p.filter(t => t.id !== id)), []);
  const ICONS = { critical:"🚨", error:"⚠️", success:"✅", info:"📡", warning:"🔔" };
  const COLORS = {
    critical:{ bg:"#FEF2F2", border:"#FECACA", text:"#DC2626", bar:"#DC2626" },
    error:   { bg:"#FFF7ED", border:"#FED7AA", text:"#EA580C", bar:"#EA580C" },
    success: { bg:"#F0FDF4", border:"#BBF7D0", text:"#16A34A", bar:"#16A34A" },
    info:    { bg:"#EFF6FF", border:"#BFDBFE", text:"#2563EB", bar:"#2563EB" },
    warning: { bg:"#FFFBEB", border:"#FDE68A", text:"#D97706", bar:"#D97706" },
  };
  return (
    <ToastContext.Provider value={{ toast: add }}>
      {children}
      <div style={{position:"fixed",top:16,right:16,zIndex:9999,display:"flex",flexDirection:"column",gap:8,maxWidth:340,pointerEvents:"none"}}>
        {toasts.map(t => {
          const cl = COLORS[t.type] || COLORS.info;
          return (
            <div key={t.id} style={{background:cl.bg,border:`1px solid ${cl.border}`,borderRadius:10,padding:"12px 14px",display:"flex",alignItems:"flex-start",gap:10,boxShadow:"0 4px 16px rgba(0,0,0,0.10)",pointerEvents:"all",animation:"fadeUp 0.22s ease",overflow:"hidden",position:"relative"}}>
              <div style={{position:"absolute",left:0,top:0,bottom:0,width:3,background:cl.bar,borderRadius:"10px 0 0 10px"}}/>
              <span style={{fontSize:16,flexShrink:0,marginLeft:4}}>{ICONS[t.type]||ICONS.info}</span>
              <div style={{flex:1,fontSize:12.5,color:cl.text,fontWeight:500,lineHeight:1.5}}>{t.msg}</div>
              <button onClick={()=>remove(t.id)} style={{background:"none",border:"none",color:cl.text,cursor:"pointer",fontSize:16,lineHeight:1,padding:0,opacity:0.6,flexShrink:0}}>×</button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
const useToast = () => useContext(ToastContext);

/* ═══════════════════ AUTH CONTEXT ═══════════════════ */
const AuthContext = createContext(null);
const USERS = [
  { id:"u1", username:"admin",     password:"admin123",     role:"admin",     name:"Arjun Sharma",     avatar:"AS", dept:"National Crisis HQ" },
  { id:"u2", username:"responder", password:"resp123",      role:"responder", name:"Priya Nair",       avatar:"PN", dept:"Field Response Team" },
  { id:"u3", username:"viewer",    password:"view123",      role:"viewer",    name:"Kavitha Rajan",    avatar:"KR", dept:"Media & Comms" },
];
const ROLE_PERMS = {
  admin:     { canAddCrisis:true,  canVerify:true,  canRemove:true,  canAdmin:true,  canSMS:true,  label:"Admin",     color:"#DC2626", bg:"#FEF2F2", border:"#FECACA" },
  responder: { canAddCrisis:true,  canVerify:false, canRemove:false, canAdmin:false, canSMS:true,  label:"Responder", color:"#2563EB", bg:"#EFF6FF", border:"#BFDBFE" },
  viewer:    { canAddCrisis:false, canVerify:false, canRemove:false, canAdmin:false, canSMS:false, label:"Viewer",    color:"#7C3AED", bg:"#F5F3FF", border:"#DDD6FE" },
};
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const login = (username, password) => {
    const found = USERS.find(u => u.username === username && u.password === password);
    if (found) { setUser(found); return true; }
    return false;
  };
  const logout = () => setUser(null);
  return <AuthContext.Provider value={{ user, login, logout, perms: user ? ROLE_PERMS[user.role] : null }}>{children}</AuthContext.Provider>;
}
const useAuth = () => useContext(AuthContext);

/* ═══════════════════ WEBSOCKET HOOK ═══════════════════ */
function useLiveCrises(onNewCrisis) {
  const wsRef = useRef(null);
  const reconnectRef = useRef(null);
  const [wsStatus, setWsStatus] = useState("demo");
  useEffect(() => {
    const DEMO_INCIDENTS = [
      { id:"ws1", type:"NATURAL_DISASTER", title:"Earthquake Alert — Gujarat Border", location:"Bhuj, Gujarat", lat:23.25, lng:69.67, severity:"HIGH", affectedPop:420000, description:"Magnitude 5.8 earthquake. Structural damage reported.", metrics:{magnitude:5.8,aftershocks:12,buildingsDamaged:340,rescued:0}, verified:false, reports:1, trend:[0,0,0,1,1,1] },
      { id:"ws2", type:"PANDEMIC", title:"Dengue Surge — Monsoon Season", location:"Delhi NCR Region", lat:28.61, lng:77.20, severity:"MEDIUM", affectedPop:180000, description:"Dengue cases tripling week-on-week.", metrics:{weeklyCases:4200,hotspotsActive:23,hospitalCapacity:82,foggingZones:47}, verified:true, reports:1, trend:[400,800,1600,2800,3600,4200] },
    ];
    let idx = 0;
    const fire = () => { if(idx<DEMO_INCIDENTS.length){onNewCrisis({...DEMO_INCIDENTS[idx],id:DEMO_INCIDENTS[idx].id+Date.now(),timestamp:Date.now()});idx++;} };
    const t1=setTimeout(fire,28000),t2=setTimeout(fire,55000);
    return ()=>{clearTimeout(t1);clearTimeout(t2);clearTimeout(reconnectRef.current);wsRef.current?.close();};
  }, []); // eslint-disable-line
  return wsStatus;
}

/* ─── Inject styles once ─── */
if (!document.getElementById("cw-styles-v3")) {
  const s = document.createElement("style");
  s.id = "cw-styles-v3";
  s.textContent = `
    @import url('https://fonts.googleapis.com/css2?family=Geist:wght@300;400;500;600;700;800;900&family=Geist+Mono:wght@400;500;600&display=swap');
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; }
    body { font-family: 'Geist', system-ui, sans-serif; background: #F5F5F4; color: #1C1917; -webkit-font-smoothing: antialiased; }
    ::-webkit-scrollbar { width: 4px; height: 4px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: #D6D3D1; border-radius: 99px; }
    select option { background: #fff; color: #1C1917; }
    input::placeholder, textarea::placeholder { color: #A8A29E; font-size: 13px; }
    button { font-family: 'Geist', system-ui, sans-serif; }
    @keyframes pulse-ring { 0% { transform: scale(.7); opacity: 1; } 100% { transform: scale(2.2); opacity: 0; } }
    @keyframes fadeUp { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes slideRight { from { opacity: 0; transform: translateX(-6px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.2; } }
    @keyframes msgPop { from { opacity: 0; transform: scale(0.96) translateY(4px); } to { opacity: 1; transform: scale(1) translateY(0); } }
    @keyframes loginSlide { from { opacity: 0; transform: translateY(24px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
    .nav-btn:hover { background: #F5F5F4 !important; }
    .nav-btn.active { background: #FFFFFF !important; color: #DC2626 !important; }
    .crisis-card:hover { border-color: #D6D3D1 !important; background: #FAFAF9 !important; }
    .crisis-card.selected { border-left-color: #DC2626 !important; background: #FFF8F8 !important; border-color: #FECACA !important; }
    .chip-btn:hover { background: #F5F5F4 !important; }
    .chip-btn.active { background: #1C1917 !important; color: #fff !important; border-color: #1C1917 !important; }
    .quick-q:hover { background: #F5F5F4 !important; }
    .trow:hover { background: #FAFAF9 !important; }
    .trow.sel { background: #FFF8F8 !important; }
    .act-btn:hover { opacity: 0.75; }
    .metric-tile:hover { border-color: #D6D3D1 !important; }
    .shelter-card:hover { border-color: #2563EB !important; background: #F8FAFF !important; }
    .login-input:focus { border-color: #2563EB !important; outline: none; }
    .role-card:hover { border-color: #D6D3D1 !important; transform: translateY(-1px); box-shadow: 0 4px 16px rgba(0,0,0,0.06) !important; }
  `;
  document.head.appendChild(s);
}

/* ─── Design tokens ─── */
const C = {
  bg: "#F5F5F4", surface: "#FFFFFF", border: "#E7E5E4", borderMid: "#D6D3D1",
  text: "#1C1917", textMid: "#57534E", textSub: "#A8A29E",
  red: "#DC2626", redBg: "#FEF2F2", redBorder: "#FECACA",
  blue: "#2563EB", blueBg: "#EFF6FF", blueBorder: "#BFDBFE",
  green: "#16A34A", greenBg: "#F0FDF4", greenBorder: "#BBF7D0",
  amber: "#D97706", amberBg: "#FFFBEB", amberBorder: "#FDE68A",
  purple: "#7C3AED", purpleBg: "#F5F3FF", purpleBorder: "#DDD6FE",
};
const CT = {
  NATURAL_DISASTER: { label:"Natural Disaster", tag:"Natural",   color:"#DC2626", bg:"#FEF2F2", border:"#FECACA", icon:"🌪️" },
  PANDEMIC:         { label:"Pandemic/Health",  tag:"Health",    color:"#D97706", bg:"#FFFBEB", border:"#FDE68A", icon:"🦠" },
  CONFLICT:         { label:"Armed Conflict",   tag:"Conflict",  color:"#EA580C", bg:"#FFF7ED", border:"#FED7AA", icon:"⚔️" },
  RESOURCE:         { label:"Resource Shortage",tag:"Resource",  color:"#2563EB", bg:"#EFF6FF", border:"#BFDBFE", icon:"🚰" },
  INFRASTRUCTURE:   { label:"Infrastructure",   tag:"Infra",     color:"#7C3AED", bg:"#F5F3FF", border:"#DDD6FE", icon:"🏗️" },
  ENVIRONMENTAL:    { label:"Environmental",    tag:"Environ.",  color:"#16A34A", bg:"#F0FDF4", border:"#BBF7D0", icon:"☢️" },
};
const SC = {
  CRITICAL:{ color:"#DC2626", bg:"#FEF2F2", border:"#FECACA", dot:"#DC2626" },
  HIGH:    { color:"#D97706", bg:"#FFFBEB", border:"#FDE68A", dot:"#D97706" },
  MEDIUM:  { color:"#CA8A04", bg:"#FEFCE8", border:"#FEF08A", dot:"#CA8A04" },
  LOW:     { color:"#16A34A", bg:"#F0FDF4", border:"#BBF7D0", dot:"#16A34A" },
};

/* ─── Data ─── */
const INITIAL = [
  { id:"c1", type:"NATURAL_DISASTER", title:"Cyclone Warning — Bay of Bengal",  location:"Chennai Coast, Tamil Nadu",  lat:13.08, lng:80.27, severity:"CRITICAL", affectedPop:2400000, timestamp:Date.now()-3*60000,   description:"Category 4 cyclone approaching with 185 km/h winds. Landfall expected in 18 hours. Mass evacuation ordered.", metrics:{windSpeed:185,rainfallMM:320,stormSurge:4.2,evacuated:124000}, verified:true,  reports:847,  trend:[120,145,160,172,180,185] },
  { id:"c2", type:"PANDEMIC",         title:"Respiratory Illness Outbreak",      location:"Mumbai Metropolitan Area",   lat:19.07, lng:72.87, severity:"HIGH",     affectedPop:340000,  timestamp:Date.now()-3600000,    description:"Rapid spread of novel respiratory pathogen. Hospitals at 78% capacity. Contact tracing underway across 6 districts.", metrics:{activeCases:12400,growthRate:34,hospitalized:2100,recovered:8900}, verified:true,  reports:312,  trend:[4200,6100,8300,9800,11200,12400] },
  { id:"c3", type:"ENVIRONMENTAL",    title:"Chemical Spill — Industrial Zone",  location:"Vapi, Gujarat",              lat:20.37, lng:72.91, severity:"HIGH",     affectedPop:95000,   timestamp:Date.now()-2*3600000,  description:"Toxic chemical leak from industrial plant. Groundwater contaminated. 3km exclusion zone established.", metrics:{radiusKm:12,aqiLevel:342,affectedWells:47,deployed:380}, verified:true,  reports:156,  trend:[1,2,4,6,9,12] },
  { id:"c4", type:"RESOURCE",         title:"Acute Water Shortage",              location:"Rajasthan Desert Districts", lat:26.91, lng:70.91, severity:"MEDIUM",   affectedPop:1800000, timestamp:Date.now()-24*3600000, description:"12 districts facing critical water shortage. Reservoir levels at 12%. Emergency supply chain activated.", metrics:{reservoirPct:12,daysLeft:8,tankersDeploy:340,demandGap:45}, verified:true,  reports:234,  trend:[65,55,45,35,22,12] },
  { id:"c5", type:"INFRASTRUCTURE",   title:"Power Grid Cascade Failure",        location:"Uttar Pradesh North",        lat:27.18, lng:78.01, severity:"MEDIUM",   affectedPop:5600000, timestamp:Date.now()-6*3600000,  description:"Cascading grid failure across 23 districts. Critical facilities on backup.", metrics:{zonesAffected:23,hoursDown:18,critFacilities:47,restorePct:32}, verified:false, reports:1203, trend:[0,0,0,23,23,23] },
  { id:"c6", type:"NATURAL_DISASTER", title:"Flash Flood Alert — Hill Stations", location:"Wayanad, Kerala",            lat:11.60, lng:76.08, severity:"HIGH",     affectedPop:680000,  timestamp:Date.now()-15*60000,   description:"IMD red alert issued. Rivers at danger mark. Landslide risk elevated. 3 bridges closed.", metrics:{rainfallMM:280,riverLevel:8.7,landslideRisk:87,roadsBlocked:12}, verified:true,  reports:421,  trend:[40,80,130,190,240,280] },
];

/* Shelters with real coordinates for map routing */
const SHELTERS = [
  { name:"Chennai Central Relief Camp", type:"Primary",   capacity:5000, occupied:2700, contact:"044-2345678", open:true,  lat:13.0827, lng:80.2707, address:"Egmore, Chennai, Tamil Nadu 600008" },
  { name:"Marine Drive Emergency Hub",  type:"Medical",   capacity:2000, occupied:1200, contact:"044-7654321", open:true,  lat:13.0569, lng:80.2791, address:"Marina Beach Rd, Chennai, Tamil Nadu 600005" },
  { name:"Egmore Community Shelter",    type:"Secondary", capacity:1500, occupied:480,  contact:"044-9876543", open:true,  lat:13.0781, lng:80.2621, address:"Egmore, Chennai, Tamil Nadu 600008" },
  { name:"T.Nagar Relief Center",       type:"Primary",   capacity:3000, occupied:2900, contact:"044-1122334", open:false, lat:13.0408, lng:80.2337, address:"T. Nagar, Chennai, Tamil Nadu 600017" },
];

/* ─── Helpers ─── */
const fmtPop = n => n>=1e6?`${(n/1e6).toFixed(1)}M`:`${(n/1e3).toFixed(0)}K`;
const fmtTime = ts => { const d=Date.now()-ts; if(d<60000)return"Just now"; if(d<3600000)return`${Math.floor(d/60000)}m ago`; if(d<86400000)return`${Math.floor(d/3600000)}h ago`; return`${Math.floor(d/86400000)}d ago`; };

/* ─── Claude API ─── */
async function callClaude(messages, system) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000, system, messages })
  });
  const d = await r.json();
  if (d.error) throw new Error(d.error.message);
  return d.content?.[0]?.text || "";
}

/* ─── Build valid API messages (fixes chatbox bug: must start with user, strict alternation) ─── */
function buildApiMessages(history) {
  const turns = history.filter(m => m.role === "user" || m.role === "assistant");
  const firstUser = turns.findIndex(m => m.role === "user");
  if (firstUser === -1) return null;
  const trimmed = turns.slice(firstUser);
  const alternating = [];
  for (const m of trimmed) {
    if (alternating.length > 0 && alternating[alternating.length-1].role === m.role) {
      alternating[alternating.length-1].content += "\n" + (m.text || m.content || "");
    } else {
      alternating.push({ role: m.role, content: m.text || m.content || "" });
    }
  }
  if (alternating.length > 0 && alternating[alternating.length-1].role !== "user") alternating.pop();
  return alternating.length > 0 ? alternating : null;
}

/* ─── Sparkline ─── */
function Sparkline({ data, color }) {
  if (!data||data.length<2) return null;
  const max=Math.max(...data),min=Math.min(...data),range=max-min||1,W=80,H=24;
  const pts=data.map((v,i)=>`${(i/(data.length-1))*W},${H-((v-min)/range)*(H-4)-2}`).join(" ");
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{display:"block"}}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx={(data.length-1)/(data.length-1)*W} cy={H-((data[data.length-1]-min)/range)*(H-4)-2} r="2.5" fill={color}/>
    </svg>
  );
}

/* ─── Badge ─── */
function Badge({ severity }) {
  const s=SC[severity];
  return <span style={{display:"inline-flex",alignItems:"center",gap:5,background:s.bg,color:s.color,border:`1px solid ${s.border}`,borderRadius:6,padding:"2px 8px",fontSize:11,fontWeight:600,whiteSpace:"nowrap"}}><span style={{width:5,height:5,borderRadius:"50%",background:s.dot,display:"inline-block",...(severity==="CRITICAL"?{animation:"blink 1s infinite"}:{})}}/>  {severity.charAt(0)+severity.slice(1).toLowerCase()}</span>;
}

/* ─── Section Header ─── */
function SectionHeader({ title, sub, action }) {
  return (
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12}}>
      <div><div style={{fontSize:13,fontWeight:700,color:C.text}}>{title}</div>{sub&&<div style={{fontSize:11,color:C.textSub,marginTop:1}}>{sub}</div>}</div>
      {action}
    </div>
  );
}

/* ─── Crisis List Item ─── */
function CrisisItem({ crisis, selected, onClick }) {
  const ct=CT[crisis.type], isSel=selected?.id===crisis.id;
  return (
    <div className={`crisis-card${isSel?" selected":""}`} onClick={()=>onClick(crisis)}
      style={{background:C.surface,border:`1px solid ${C.border}`,borderLeft:`3px solid ${isSel?SC[crisis.severity].dot:"transparent"}`,borderRadius:8,padding:"10px 12px",cursor:"pointer",transition:"all 0.12s",marginBottom:4}}>
      <div style={{display:"flex",gap:8,alignItems:"flex-start"}}>
        <div style={{width:28,height:28,borderRadius:6,background:ct.bg,border:`1px solid ${ct.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:14,flexShrink:0}}>{ct.icon}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontSize:12.5,fontWeight:600,color:C.text,lineHeight:1.3,marginBottom:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{crisis.title}</div>
          <div style={{fontSize:11,color:C.textSub,marginBottom:5}}>📍 {crisis.location.split(",")[0]}</div>
          <div style={{display:"flex",alignItems:"center",gap:6}}><Badge severity={crisis.severity}/><span style={{fontSize:10,color:C.textSub,marginLeft:"auto"}}>{fmtTime(crisis.timestamp)}</span></div>
        </div>
      </div>
      <div style={{display:"flex",gap:10,marginTop:8,paddingTop:7,borderTop:`1px solid ${C.border}`}}>
        <span style={{fontSize:11,color:C.textMid}}>👥 <b>{fmtPop(crisis.affectedPop)}</b></span>
        <span style={{fontSize:11,color:C.textMid}}>📋 <b>{crisis.reports.toLocaleString()}</b></span>
        {crisis.verified&&<span style={{fontSize:10,color:C.green,marginLeft:"auto",fontWeight:600}}>✓ Verified</span>}
      </div>
    </div>
  );
}

/* ═══════════════════ LOGIN SCREEN ═══════════════════ */
function LoginScreen() {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleLogin = async (u, p) => {
    setLoading(true);
    setError("");
    await new Promise(r => setTimeout(r, 600));
    const ok = login(u || username, p || password);
    if (!ok) setError("Invalid credentials. Try: admin / admin123");
    setLoading(false);
  };

  const quickLogin = (u, p) => { setUsername(u); setPassword(p); handleLogin(u, p); };

  return (
    <div style={{minHeight:"100vh",background:"linear-gradient(145deg,#0F0F0F,#1C1917,#0F172A)",display:"flex",alignItems:"center",justifyContent:"center",padding:24,position:"relative",overflow:"hidden"}}>
      {/* Background grid */}
      <svg style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0.04}} xmlns="http://www.w3.org/2000/svg">
        <defs><pattern id="g" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M 40 0 L 0 0 0 40" fill="none" stroke="#ffffff" strokeWidth="0.5"/></pattern></defs>
        <rect width="100%" height="100%" fill="url(#g)"/>
      </svg>
      {/* Glow blobs */}
      <div style={{position:"absolute",top:"10%",left:"5%",width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle,rgba(220,38,38,0.12),transparent 70%)",pointerEvents:"none"}}/>
      <div style={{position:"absolute",bottom:"10%",right:"5%",width:250,height:250,borderRadius:"50%",background:"radial-gradient(circle,rgba(37,99,235,0.10),transparent 70%)",pointerEvents:"none"}}/>

      <div style={{width:"100%",maxWidth:900,animation:"loginSlide 0.5s cubic-bezier(0.16,1,0.3,1)"}}>
        {/* Header brand */}
        <div style={{textAlign:"center",marginBottom:32}}>
          <div style={{display:"inline-flex",alignItems:"center",gap:12,marginBottom:16}}>
            <div style={{width:44,height:44,borderRadius:12,background:"linear-gradient(135deg,#DC2626,#EA580C)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,boxShadow:"0 8px 24px rgba(220,38,38,0.35)"}}>⚠️</div>
            <div style={{textAlign:"left"}}>
              <div style={{fontSize:22,fontWeight:800,color:"#fff",letterSpacing:"-0.03em"}}>CrisisWatch</div>
              <div style={{fontSize:10,color:"#57534E",letterSpacing:"0.15em",fontWeight:600}}>MONITOR PLATFORM</div>
            </div>
          </div>
          <div style={{fontSize:13,color:"#57534E",maxWidth:380,margin:"0 auto",lineHeight:1.6}}>Secure access to national crisis monitoring and emergency response coordination.</div>
        </div>

        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20,alignItems:"start"}}>
          {/* Login form */}
          <div style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:16,padding:28,backdropFilter:"blur(12px)"}}>
            <div style={{fontSize:15,fontWeight:700,color:"#fff",marginBottom:4}}>Sign In</div>
            <div style={{fontSize:12,color:"#57534E",marginBottom:20}}>Enter your credentials to access the platform</div>

            <div style={{display:"flex",flexDirection:"column",gap:12,marginBottom:16}}>
              <div>
                <div style={{fontSize:11,fontWeight:600,color:"#78716C",letterSpacing:"0.07em",marginBottom:5}}>USERNAME</div>
                <input
                  className="login-input"
                  value={username}
                  onChange={e=>{setUsername(e.target.value);setError("");}}
                  onKeyDown={e=>e.key==="Enter"&&handleLogin()}
                  placeholder="Enter username"
                  style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1.5px solid rgba(255,255,255,0.1)",borderRadius:9,padding:"10px 12px",fontSize:13,color:"#fff",fontFamily:"inherit",transition:"border-color 0.15s"}}
                />
              </div>
              <div>
                <div style={{fontSize:11,fontWeight:600,color:"#78716C",letterSpacing:"0.07em",marginBottom:5}}>PASSWORD</div>
                <div style={{position:"relative"}}>
                  <input
                    className="login-input"
                    type={showPass?"text":"password"}
                    value={password}
                    onChange={e=>{setPassword(e.target.value);setError("");}}
                    onKeyDown={e=>e.key==="Enter"&&handleLogin()}
                    placeholder="Enter password"
                    style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1.5px solid rgba(255,255,255,0.1)",borderRadius:9,padding:"10px 40px 10px 12px",fontSize:13,color:"#fff",fontFamily:"inherit",transition:"border-color 0.15s"}}
                  />
                  <button onClick={()=>setShowPass(p=>!p)} style={{position:"absolute",right:10,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",color:"#78716C",cursor:"pointer",fontSize:14,padding:0,display:"flex",alignItems:"center"}}>{showPass?"🙈":"👁"}</button>
                </div>
              </div>
            </div>

            {error && (
              <div style={{background:"rgba(220,38,38,0.1)",border:"1px solid rgba(220,38,38,0.25)",borderRadius:8,padding:"9px 12px",fontSize:12,color:"#FCA5A5",marginBottom:12,display:"flex",gap:7,alignItems:"center"}}>
                <span>⚠️</span>{error}
              </div>
            )}

            <button
              onClick={()=>handleLogin()}
              disabled={loading||!username||!password}
              style={{width:"100%",padding:"11px",background:loading||!username||!password?"rgba(255,255,255,0.06)":"linear-gradient(135deg,#DC2626,#EA580C)",border:"none",borderRadius:9,color:loading||!username||!password?"#57534E":"#fff",fontWeight:700,fontSize:14,cursor:loading||!username||!password?"not-allowed":"pointer",fontFamily:"inherit",transition:"all 0.15s",display:"flex",alignItems:"center",justifyContent:"center",gap:8,boxShadow:loading||!username||!password?"none":"0 4px 16px rgba(220,38,38,0.3)"}}>
              {loading?<><div style={{width:14,height:14,border:"2px solid rgba(255,255,255,0.3)",borderTop:"2px solid #fff",borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>Authenticating…</>:"Sign In →"}
            </button>
          </div>

          {/* Quick role access */}
          <div>
            <div style={{fontSize:11,fontWeight:600,color:"#57534E",letterSpacing:"0.09em",marginBottom:12}}>QUICK ACCESS — DEMO ACCOUNTS</div>
            {[
              { user:USERS[0], desc:"Full access: manage crises, verify reports, admin panel", icon:"👑" },
              { user:USERS[1], desc:"Report incidents, generate SMS alerts, view dashboard", icon:"🦺" },
              { user:USERS[2], desc:"Read-only access to all crisis data and analytics", icon:"👁" },
            ].map(({ user: u, desc, icon }) => {
              const rp = ROLE_PERMS[u.role];
              return (
                <div
                  key={u.id}
                  className="role-card"
                  onClick={()=>quickLogin(u.username, u.password)}
                  style={{background:"rgba(255,255,255,0.04)",border:"1px solid rgba(255,255,255,0.08)",borderRadius:12,padding:"14px 16px",marginBottom:10,cursor:"pointer",transition:"all 0.15s",boxShadow:"0 2px 8px rgba(0,0,0,0.2)"}}>
                  <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:8}}>
                    <div style={{width:36,height:36,borderRadius:9,background:`${rp.bg}22`,border:`1px solid ${rp.border}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17}}>{icon}</div>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:7}}>
                        <span style={{fontSize:13,fontWeight:700,color:"#fff"}}>{u.name}</span>
                        <span style={{fontSize:10,fontWeight:700,padding:"1px 8px",borderRadius:20,background:`${rp.color}22`,color:rp.color,border:`1px solid ${rp.color}44`}}>{rp.label.toUpperCase()}</span>
                      </div>
                      <div style={{fontSize:11,color:"#57534E",marginTop:1}}>{u.dept}</div>
                    </div>
                    <span style={{fontSize:11,color:"#57534E",fontFamily:"monospace",background:"rgba(255,255,255,0.05)",padding:"2px 8px",borderRadius:5}}>{u.username}</span>
                  </div>
                  <div style={{fontSize:11.5,color:"#78716C",lineHeight:1.5,paddingLeft:46}}>{desc}</div>
                  <div style={{display:"flex",gap:5,marginTop:8,paddingLeft:46,flexWrap:"wrap"}}>
                    {[
                      ROLE_PERMS[u.role].canAdmin&&"Admin Panel",
                      ROLE_PERMS[u.role].canVerify&&"Verify Reports",
                      ROLE_PERMS[u.role].canAddCrisis&&"Add Crisis",
                      ROLE_PERMS[u.role].canSMS&&"SMS Alerts",
                      "View Dashboard",
                    ].filter(Boolean).map(p=>(
                      <span key={p} style={{fontSize:9.5,padding:"1px 7px",borderRadius:10,background:"rgba(255,255,255,0.06)",color:"#78716C",border:"1px solid rgba(255,255,255,0.08)"}}>{p}</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════ SHELTER MAP DIRECTIONS ═══════════════════ */
function ShelterDirections({ shelter, onClose }) {
  const [userLocation, setUserLocation] = useState(null);
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState("");

  const gmapsUrl = (origin, dest) => {
    const base = "https://www.google.com/maps/dir/";
    const from = origin ? `${origin.lat},${origin.lng}` : "";
    const to = `${dest.lat},${dest.lng}`;
    return from ? `${base}${from}/${to}` : `${base}/${to}`;
  };

  const getLocation = () => {
    setLocLoading(true);
    setLocError("");
    if (!navigator.geolocation) { setLocError("Geolocation not supported."); setLocLoading(false); return; }
    navigator.geolocation.getCurrentPosition(
      pos => { setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setLocLoading(false); },
      () => { setLocError("Location access denied. Using shelter coordinates only."); setLocLoading(false); }
    );
  };

  const distKm = (a, b) => {
    const R=6371, dLat=(b.lat-a.lat)*Math.PI/180, dLng=(b.lng-a.lng)*Math.PI/180;
    const x=Math.sin(dLat/2)**2+Math.cos(a.lat*Math.PI/180)*Math.cos(b.lat*Math.PI/180)*Math.sin(dLng/2)**2;
    return (R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))).toFixed(1);
  };

  const openGMaps = (mode) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${shelter.lat},${shelter.lng}&travelmode=${mode}${userLocation?`&origin=${userLocation.lat},${userLocation.lng}`:""}`;
    window.open(url, "_blank");
  };

  const openAppleMaps = () => {
    const url = `https://maps.apple.com/?daddr=${shelter.lat},${shelter.lng}&dirflg=d`;
    window.open(url, "_blank");
  };

  const pct = Math.round(shelter.occupied/shelter.capacity*100);
  const bc = pct>90?"#DC2626":pct>70?"#D97706":"#16A34A";

  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.4)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(4px)",padding:16}}>
      <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:16,padding:24,width:"100%",maxWidth:440,boxShadow:"0 24px 64px rgba(0,0,0,0.15)",animation:"fadeUp 0.22s ease",maxHeight:"90vh",overflowY:"auto"}}>
        {/* Header */}
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:18}}>
          <div>
            <div style={{fontSize:16,fontWeight:700,color:C.text,marginBottom:3}}>🗺️ Get Directions</div>
            <div style={{fontSize:12,color:C.textSub}}>{shelter.name}</div>
          </div>
          <button onClick={onClose} style={{width:30,height:30,border:`1px solid ${C.border}`,borderRadius:7,background:C.surface,cursor:"pointer",fontSize:16,color:C.textMid,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
        </div>

        {/* Shelter info */}
        <div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:10,padding:"12px 14px",marginBottom:14}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
            <div>
              <div style={{fontSize:13,fontWeight:700,color:C.text}}>{shelter.name}</div>
              <div style={{fontSize:11,color:C.textSub,marginTop:2}}>{shelter.type} · {shelter.contact}</div>
              <div style={{fontSize:11,color:C.textSub,marginTop:1}}>📍 {shelter.address}</div>
            </div>
            <span style={{fontSize:10,fontWeight:700,padding:"3px 9px",borderRadius:20,background:shelter.open?C.greenBg:C.redBg,color:shelter.open?C.green:C.red,border:`1px solid ${shelter.open?C.greenBorder:C.redBorder}`,flexShrink:0}}>{shelter.open?"OPEN":"FULL"}</span>
          </div>
          <div style={{background:C.borderMid,borderRadius:4,height:5,overflow:"hidden",marginBottom:4}}><div style={{height:"100%",width:`${pct}%`,background:bc,borderRadius:4}}/></div>
          <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:C.textSub}}>
            <span>{shelter.occupied.toLocaleString()} / {shelter.capacity.toLocaleString()} capacity</span>
            <span style={{fontWeight:700,color:bc}}>{pct}% full</span>
          </div>
          {userLocation && (
            <div style={{marginTop:8,padding:"6px 8px",background:C.blueBg,border:`1px solid ${C.blueBorder}`,borderRadius:7,fontSize:11.5,color:C.blue,fontWeight:500}}>
              📏 {distKm(userLocation, shelter)} km from your location
            </div>
          )}
        </div>

        {/* Your location */}
        {!userLocation && (
          <div style={{marginBottom:14}}>
            <button onClick={getLocation} disabled={locLoading} style={{width:"100%",padding:"9px",background:locLoading?C.bg:C.blueBg,border:`1.5px solid ${C.blueBorder}`,borderRadius:8,color:locLoading?C.textSub:C.blue,fontWeight:600,fontSize:12.5,cursor:locLoading?"not-allowed":"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:7,transition:"all 0.15s"}}>
              {locLoading?<><div style={{width:13,height:13,border:`2px solid ${C.border}`,borderTop:`2px solid ${C.blue}`,borderRadius:"50%",animation:"spin 0.8s linear infinite"}}/>Getting location…</>:<>📍 Use My Current Location</>}
            </button>
            {locError && <div style={{fontSize:11,color:C.amber,marginTop:5,textAlign:"center"}}>{locError}</div>}
          </div>
        )}
        {userLocation && (
          <div style={{marginBottom:14,padding:"8px 11px",background:C.greenBg,border:`1px solid ${C.greenBorder}`,borderRadius:8,display:"flex",gap:7,alignItems:"center"}}>
            <span style={{fontSize:13}}>✅</span>
            <span style={{fontSize:12,color:C.green,fontWeight:500}}>Location detected — directions will route from your position</span>
            <button onClick={()=>setUserLocation(null)} style={{marginLeft:"auto",background:"none",border:"none",color:C.green,cursor:"pointer",fontSize:12,padding:0,opacity:0.7}}>✕</button>
          </div>
        )}

        {/* Map preview (OpenStreetMap embed) */}
        <div style={{borderRadius:10,overflow:"hidden",border:`1px solid ${C.border}`,marginBottom:14,height:160,position:"relative"}}>
          <iframe
            title="shelter-map"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${shelter.lng-0.05},${shelter.lat-0.04},${shelter.lng+0.05},${shelter.lat+0.04}&layer=mapnik&marker=${shelter.lat},${shelter.lng}`}
            style={{width:"100%",height:"100%",border:"none"}}
            loading="lazy"
          />
          <div style={{position:"absolute",bottom:6,right:6,background:"rgba(255,255,255,0.9)",borderRadius:5,padding:"2px 7px",fontSize:9.5,color:C.textSub,border:`1px solid ${C.border}`}}>OpenStreetMap</div>
        </div>

        {/* Direction buttons */}
        <div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.07em",marginBottom:8}}>OPEN DIRECTIONS IN</div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10}}>
          {[
            { label:"🚗  Driving",  mode:"driving",   color:"#2563EB" },
            { label:"🚶  Walking",  mode:"walking",   color:"#16A34A" },
            { label:"🚌  Transit",  mode:"transit",   color:"#D97706" },
            { label:"🚲  Cycling",  mode:"bicycling", color:"#7C3AED" },
          ].map(({ label, mode, color }) => (
            <button key={mode} onClick={()=>openGMaps(mode)}
              style={{padding:"10px",background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:9,color:C.text,fontSize:12.5,fontWeight:600,cursor:"pointer",fontFamily:"inherit",transition:"all 0.12s",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
              {label}
            </button>
          ))}
        </div>

        {/* Platform links */}
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
          <button onClick={()=>openGMaps("driving")}
            style={{padding:"10px 12px",background:"#1C1917",border:"none",borderRadius:9,color:"#fff",fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            🗺️ Google Maps
          </button>
          <button onClick={openAppleMaps}
            style={{padding:"10px 12px",background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:9,color:C.text,fontSize:12,fontWeight:600,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
            🍎 Apple Maps
          </button>
        </div>

        {/* Coordinates copy */}
        <div style={{marginTop:10,padding:"8px 10px",background:C.bg,border:`1px solid ${C.border}`,borderRadius:7,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <span style={{fontSize:11,color:C.textSub,fontFamily:"monospace"}}>{shelter.lat}, {shelter.lng}</span>
          <button onClick={()=>navigator.clipboard?.writeText(`${shelter.lat},${shelter.lng}`)}
            style={{background:"none",border:`1px solid ${C.border}`,borderRadius:5,padding:"2px 8px",fontSize:11,color:C.textMid,cursor:"pointer",fontFamily:"inherit"}}>Copy</button>
        </div>
      </div>
    </div>
  );
}

/* ─── AI Chat Component (FIXED: uses buildApiMessages) ─── */
function AIChat({ crisis }) {
  const [msgs, setMsgs] = useState([{role:"assistant",text:crisis?`Ready to assist with **${crisis.title}**. I can analyze risk levels, suggest evacuation routes, plan resource allocation, or draft response strategies. What do you need?`:"Select an incident to get context-aware crisis analysis."}]);
  const [input, setInput] = useState(""); const [busy, setBusy] = useState(false);
  const endRef=useRef(null); const inputRef=useRef(null); const prevId=useRef(crisis?.id);

  useEffect(()=>{
    if(crisis?.id!==prevId.current){prevId.current=crisis?.id;setMsgs([{role:"assistant",text:`Context updated: **${crisis?.title}** (${crisis?.severity}, ${crisis?.location}). How can I help?`}]);}
  },[crisis?.id]);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"});},[msgs,busy]);

  const send=useCallback(async(override)=>{
    const q=override||input.trim(); if(!q||busy)return;
    setInput(""); const newU={role:"user",text:q}; const hist=[...msgs,newU];
    setMsgs(hist); setBusy(true);
    try {
      // FIX: use buildApiMessages to ensure valid role alternation
      const apiMsgs = buildApiMessages(hist);
      if (!apiMsgs) throw new Error("No valid messages to send");
      const sys=crisis?`You are a senior crisis management expert.\n• Crisis: ${crisis.title}\n• Location: ${crisis.location}\n• Severity: ${crisis.severity}\n• Description: ${crisis.description}\n• Metrics: ${JSON.stringify(crisis.metrics)}\n• Affected: ${fmtPop(crisis.affectedPop)} people\nBe specific, concise, and actionable. Use numbered steps. Max 180 words.`:"You are a crisis management expert. Be concise and actionable. Max 180 words.";
      const res=await callClaude(apiMsgs,sys);
      setMsgs(h=>[...h,{role:"assistant",text:res}]);
    } catch(e) { setMsgs(h=>[...h,{role:"assistant",text:`⚠️ ${e.message||"Connection error. Please try again."}`}]); }
    setBusy(false); setTimeout(()=>inputRef.current?.focus(),80);
  },[input,busy,msgs,crisis]);

  const QUICK=["What's the immediate risk?","Suggest evacuation plan","Resources needed?","Draft response plan"];

  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,overflow:"hidden"}}>
      <div style={{padding:"10px 14px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
        <div style={{width:28,height:28,borderRadius:7,background:"linear-gradient(135deg,#2563EB,#7C3AED)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:14,fontWeight:700}}>✦</div>
        <div><div style={{fontSize:13,fontWeight:600,color:C.text}}>AI Crisis Assistant</div><div style={{fontSize:10,color:C.textSub}}>{crisis?`Analyzing: ${crisis.title.slice(0,32)}…`:"No incident selected"}</div></div>
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:5,fontSize:10,color:C.green,fontWeight:500}}><span style={{width:6,height:6,borderRadius:"50%",background:C.green,display:"inline-block",animation:"blink 2s infinite"}}/>Live</div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"12px",display:"flex",flexDirection:"column",gap:8}}>
        {msgs.map((m,i)=>(
          <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start",animation:"msgPop 0.18s ease"}}>
            {m.role==="assistant"&&<div style={{width:24,height:24,borderRadius:6,background:"linear-gradient(135deg,#2563EB,#7C3AED)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:11,flexShrink:0,marginRight:7,alignSelf:"flex-end"}}>✦</div>}
            <div style={{maxWidth:"78%",background:m.role==="user"?"#1C1917":C.bg,color:m.role==="user"?"#fff":C.text,borderRadius:m.role==="user"?"12px 12px 3px 12px":"12px 12px 12px 3px",padding:"9px 12px",fontSize:12.5,lineHeight:1.65,border:m.role==="assistant"?`1px solid ${C.border}`:"none",whiteSpace:"pre-wrap",wordBreak:"break-word"}}>
              {m.text.replace(/\*\*(.*?)\*\*/g,"$1")}
            </div>
            {m.role==="user"&&<div style={{width:24,height:24,borderRadius:6,background:"#E7E5E4",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,flexShrink:0,marginLeft:7,alignSelf:"flex-end"}}>👤</div>}
          </div>
        ))}
        {busy&&(
          <div style={{display:"flex",gap:7,alignItems:"center"}}>
            <div style={{width:24,height:24,borderRadius:6,background:"linear-gradient(135deg,#2563EB,#7C3AED)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:11}}>✦</div>
            <div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:"12px 12px 12px 3px",padding:"10px 14px",display:"flex",gap:4}}>
              {[0,1,2].map(i=><div key={i} style={{width:5,height:5,borderRadius:"50%",background:"#A8A29E",animation:`blink 1.1s ${i*0.18}s infinite`}}/>)}
            </div>
          </div>
        )}
        <div ref={endRef}/>
      </div>
      <div style={{padding:"8px 12px",borderTop:`1px solid ${C.border}`,display:"flex",gap:5,overflowX:"auto",flexShrink:0}}>
        {QUICK.map(q=><button key={q} className="quick-q" onClick={()=>send(q)} disabled={busy} style={{whiteSpace:"nowrap",padding:"4px 10px",background:C.surface,border:`1px solid ${C.border}`,borderRadius:20,color:C.textMid,fontSize:11,cursor:"pointer",transition:"all 0.12s",flexShrink:0}}>{q}</button>)}
      </div>
      <div style={{padding:"10px 12px",borderTop:`1px solid ${C.border}`,display:"flex",gap:8,flexShrink:0}}>
        <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}} placeholder="Ask about this crisis… (Enter to send)"
          style={{flex:1,background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:8,padding:"8px 12px",fontSize:13,color:C.text,outline:"none",fontFamily:"inherit",transition:"border-color 0.15s"}}
          onFocus={e=>e.target.style.borderColor="#2563EB"} onBlur={e=>e.target.style.borderColor=C.border}/>
        <button onClick={()=>send()} disabled={busy||!input.trim()} style={{width:36,height:36,borderRadius:8,background:busy||!input.trim()?C.bg:"#1C1917",border:`1px solid ${busy||!input.trim()?C.border:"#1C1917"}`,color:busy||!input.trim()?C.textSub:"#fff",fontSize:15,cursor:busy||!input.trim()?"not-allowed":"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.15s"}}>↑</button>
      </div>
    </div>
  );
}

/* ─── Admin AI Chat (also uses shared buildApiMessages) ─── */
function AdminAI({ crises }) {
  const GREETING = `Command center active. Monitoring ${crises.length} incidents. I can help prioritize resources, generate situation reports, or advise on strategic response.`;
  const [msgs,setMsgs]=useState([{role:"assistant",text:GREETING}]);
  const [input,setInput]=useState(""); const [busy,setBusy]=useState(false);
  const endRef=useRef(null); const inputRef=useRef(null);
  useEffect(()=>{endRef.current?.scrollIntoView({behavior:"smooth"});},[msgs,busy]);

  const send=useCallback(async(override)=>{
    const q=override||input.trim(); if(!q||busy)return;
    setInput(""); const newU={role:"user",text:q}; const hist=[...msgs,newU];
    setMsgs(hist); setBusy(true);
    try{
      const apiMsgs = buildApiMessages(hist);
      if (!apiMsgs) throw new Error("No valid messages");
      const summary=crises.map(c=>({title:c.title,type:c.type,severity:c.severity,location:c.location,affected:fmtPop(c.affectedPop),verified:c.verified}));
      const sys = `You are a senior emergency management director with authority over all crisis response operations. Active incidents:\n${JSON.stringify(summary,null,2)}\n\nRespond authoritatively and concisely. Give numbered action steps where relevant. Max 200 words.`;
      const res=await callClaude(apiMsgs, sys);
      setMsgs(h=>[...h,{role:"assistant",text:res}]);
    }catch(e){setMsgs(h=>[...h,{role:"assistant",text:`⚠️ ${e.message||"Connection failed"}. Please try again.`}]);}
    setBusy(false); setTimeout(()=>inputRef.current?.focus(),80);
  },[input,busy,msgs,crises]);

  const QUICK=["Prioritize all active crises","Which needs immediate evacuation?","Generate situation report","Resource allocation advice"];
  return (
    <div style={{display:"flex",flexDirection:"column",height:"100%",background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,overflow:"hidden"}}>
      <div style={{padding:"10px 14px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",gap:8,flexShrink:0}}>
        <div style={{width:28,height:28,borderRadius:7,background:"linear-gradient(135deg,#DC2626,#7C3AED)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:14}}>⌘</div>
        <div><div style={{fontSize:13,fontWeight:600,color:C.text}}>Command Center AI</div><div style={{fontSize:10,color:C.textSub}}>{crises.length} active incidents monitored</div></div>
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:5,fontSize:10,color:C.green,fontWeight:500}}><span style={{width:6,height:6,borderRadius:"50%",background:C.green,display:"inline-block",animation:"blink 2s infinite"}}/>Active</div>
      </div>
      <div style={{flex:1,overflowY:"auto",padding:"12px",display:"flex",flexDirection:"column",gap:8,minHeight:0}}>
        {msgs.map((m,i)=>(
          <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start",animation:"msgPop 0.18s ease"}}>
            {m.role==="assistant"&&<div style={{width:24,height:24,borderRadius:6,background:"linear-gradient(135deg,#DC2626,#7C3AED)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:11,flexShrink:0,marginRight:7,alignSelf:"flex-end"}}>⌘</div>}
            <div style={{maxWidth:"80%",background:m.role==="user"?"#1C1917":C.bg,color:m.role==="user"?"#fff":C.text,borderRadius:m.role==="user"?"12px 12px 3px 12px":"12px 12px 12px 3px",padding:"9px 12px",fontSize:12.5,lineHeight:1.65,border:m.role==="assistant"?`1px solid ${C.border}`:"none",whiteSpace:"pre-wrap",wordBreak:"break-word"}}>{m.text}</div>
            {m.role==="user"&&<div style={{width:24,height:24,borderRadius:6,background:"#E7E5E4",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,flexShrink:0,marginLeft:7,alignSelf:"flex-end"}}>👤</div>}
          </div>
        ))}
        {busy&&<div style={{display:"flex",gap:7,alignItems:"center"}}><div style={{width:24,height:24,borderRadius:6,background:"linear-gradient(135deg,#DC2626,#7C3AED)",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:11}}>⌘</div><div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:"12px 12px 12px 3px",padding:"10px 14px",display:"flex",gap:4}}>{[0,1,2].map(i=><div key={i} style={{width:5,height:5,borderRadius:"50%",background:"#A8A29E",animation:`blink 1.1s ${i*0.18}s infinite`}}/>)}</div></div>}
        <div ref={endRef}/>
      </div>
      <div style={{padding:"8px 12px",borderTop:`1px solid ${C.border}`,display:"flex",gap:5,overflowX:"auto",flexShrink:0}}>
        {QUICK.map(q=><button key={q} className="quick-q" onClick={()=>send(q)} disabled={busy} style={{whiteSpace:"nowrap",padding:"4px 10px",background:C.surface,border:`1px solid ${C.border}`,borderRadius:20,color:C.textMid,fontSize:11,cursor:"pointer",transition:"all 0.12s",flexShrink:0}}>{q}</button>)}
      </div>
      <div style={{padding:"10px 12px",borderTop:`1px solid ${C.border}`,display:"flex",gap:8,flexShrink:0}}>
        <input ref={inputRef} value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")send();}} placeholder="Ask about priorities, resources, strategy…" style={{flex:1,background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:8,padding:"8px 12px",fontSize:13,color:C.text,outline:"none",fontFamily:"inherit",transition:"border-color 0.15s"}} onFocus={e=>e.target.style.borderColor="#2563EB"} onBlur={e=>e.target.style.borderColor=C.border}/>
        <button onClick={()=>send()} disabled={busy||!input.trim()} style={{width:36,height:36,borderRadius:8,background:busy||!input.trim()?C.bg:"#1C1917",border:`1px solid ${busy||!input.trim()?C.border:"#1C1917"}`,color:busy||!input.trim()?C.textSub:"#fff",fontSize:15,cursor:busy||!input.trim()?"not-allowed":"pointer",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.15s"}}>↑</button>
      </div>
    </div>
  );
}

/* ─── Report Modal ─── */
function ReportModal({ onClose, onSubmit }) {
  const [form,setForm]=useState({title:"",location:"",type:"NATURAL_DISASTER",severity:"MEDIUM",description:""});
  const [busy,setBusy]=useState(false);
  const upd=k=>e=>setForm(f=>({...f,[k]:e.target.value}));
  const inp={background:C.bg,border:`1.5px solid ${C.border}`,borderRadius:8,padding:"9px 12px",fontSize:13,color:C.text,width:"100%",outline:"none",fontFamily:"inherit",transition:"border-color 0.15s"};
  const submit=async()=>{
    if(!form.title||!form.location||!form.description)return alert("Please fill all required fields.");
    setBusy(true);
    try{
      const resp=await callClaude([{role:"user",content:`Validate crisis report. Return only JSON (no markdown): {"severity":"CRITICAL|HIGH|MEDIUM|LOW","note":"..."}\nReport: ${JSON.stringify(form)}`}],"Return ONLY valid JSON.");
      let parsed={severity:form.severity};
      try{parsed=JSON.parse(resp.replace(/```json|```/g,"").trim());}catch{}
      onSubmit({...form,severity:parsed.severity||form.severity,id:"u"+Date.now(),timestamp:Date.now(),affectedPop:15000,reports:1,verified:false,lat:20.5,lng:78.9,metrics:{},trend:[]});
    }catch{onSubmit({...form,id:"u"+Date.now(),timestamp:Date.now(),affectedPop:15000,reports:1,verified:false,lat:20.5,lng:78.9,metrics:{},trend:[]});}
    setBusy(false); onClose();
  };
  return (
    <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.3)",zIndex:999,display:"flex",alignItems:"center",justifyContent:"center",backdropFilter:"blur(4px)",padding:16}}>
      <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:14,padding:28,width:"100%",maxWidth:460,boxShadow:"0 20px 60px rgba(0,0,0,0.12)",animation:"fadeUp 0.22s ease",maxHeight:"90vh",overflowY:"auto"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:22}}>
          <div><div style={{fontSize:18,fontWeight:700,color:C.text,marginBottom:3}}>Report an Incident</div><div style={{fontSize:12.5,color:C.textSub}}>AI validates and classifies before publishing</div></div>
          <button onClick={onClose} style={{width:32,height:32,border:`1px solid ${C.border}`,borderRadius:7,background:C.surface,cursor:"pointer",fontSize:18,color:C.textMid,display:"flex",alignItems:"center",justifyContent:"center"}}>×</button>
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:13}}>
          <div><div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.07em",marginBottom:5}}>INCIDENT TITLE *</div><input style={inp} placeholder="e.g. Flood warning — Brahmaputra basin" value={form.title} onChange={upd("title")} onFocus={e=>e.target.style.borderColor="#2563EB"} onBlur={e=>e.target.style.borderColor=C.border}/></div>
          <div><div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.07em",marginBottom:5}}>LOCATION *</div><input style={inp} placeholder="City, State" value={form.location} onChange={upd("location")} onFocus={e=>e.target.style.borderColor="#2563EB"} onBlur={e=>e.target.style.borderColor=C.border}/></div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
            <div><div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.07em",marginBottom:5}}>CRISIS TYPE</div><select style={{...inp}} value={form.type} onChange={upd("type")}>{Object.entries(CT).map(([k,v])=><option key={k} value={k}>{v.icon} {v.label}</option>)}</select></div>
            <div><div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.07em",marginBottom:5}}>SEVERITY</div><select style={{...inp}} value={form.severity} onChange={upd("severity")}>{["CRITICAL","HIGH","MEDIUM","LOW"].map(s=><option key={s} value={s}>{s}</option>)}</select></div>
          </div>
          <div><div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.07em",marginBottom:5}}>DESCRIPTION *</div><textarea style={{...inp,minHeight:80,resize:"vertical"}} placeholder="Describe what you observed…" value={form.description} onChange={upd("description")} onFocus={e=>e.target.style.borderColor="#2563EB"} onBlur={e=>e.target.style.borderColor=C.border}/></div>
          <button onClick={submit} disabled={busy} style={{padding:"11px",background:busy?"#E7E5E4":"#1C1917",border:"none",borderRadius:9,color:busy?C.textMid:"#fff",fontWeight:600,fontSize:14,cursor:busy?"not-allowed":"pointer",fontFamily:"inherit",transition:"all 0.15s"}}>
            {busy?"✦  AI Validating…":"Submit Report →"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── India Map ─── */
function IndiaMap({ crises, selected, onSelect }) {
  const proj=(lat,lng)=>({x:((lng-68)/(97-68))*100,y:((37-lat)/(37-8))*100});
  return (
    <div style={{position:"relative",width:"100%",height:"100%",background:"linear-gradient(145deg,#F0F9FF,#E0F2FE)",borderRadius:10,overflow:"hidden",border:`1px solid ${C.border}`}}>
      <svg style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0.2}}><defs><pattern id="mg2" width="6%" height="6%" patternUnits="objectBoundingBox"><path d="M 0 0 L 0 100 100 100" fill="none" stroke="#7DD3FC" strokeWidth="0.5"/></pattern></defs><rect width="100%" height="100%" fill="url(#mg2)"/></svg>
      <svg viewBox="0 0 100 100" style={{position:"absolute",inset:0,width:"100%",height:"100%",opacity:0.12}} preserveAspectRatio="none"><path d="M30,5 L45,4 L60,6 L72,10 L80,15 L85,22 L88,30 L87,40 L83,50 L79,58 L73,66 L67,74 L60,82 L55,89 L50,94 L46,90 L40,84 L32,78 L24,70 L18,60 L14,50 L13,40 L15,30 L18,22 L22,14 Z" fill="#38BDF8" stroke="#0284C7" strokeWidth="0.8"/></svg>
      {crises.map(c=>{const p=proj(c.lat,c.lng),sv=SC[c.severity],isSel=selected?.id===c.id;return(
        <div key={c.id} onClick={()=>onSelect(c)} style={{position:"absolute",left:`${p.x}%`,top:`${p.y}%`,transform:"translate(-50%,-50%)",cursor:"pointer",zIndex:isSel?20:10}}>
          {(c.severity==="CRITICAL"||c.severity==="HIGH")&&<div style={{position:"absolute",inset:-8,borderRadius:"50%",border:`2px solid ${sv.dot}`,animation:"pulse-ring 1.8s ease-out infinite",opacity:0.5}}/>}
          <div style={{width:isSel?18:12,height:isSel?18:12,borderRadius:"50%",background:sv.dot,border:`2px solid ${isSel?"#fff":"rgba(255,255,255,0.7)"}`,boxShadow:`0 2px 8px ${sv.dot}60`,transition:"all 0.2s"}}/>
          {isSel&&<div style={{position:"absolute",top:-40,left:"50%",transform:"translateX(-50%)",background:C.surface,border:`1px solid ${C.border}`,borderRadius:7,padding:"4px 10px",whiteSpace:"nowrap",fontSize:11,fontWeight:600,color:C.text,boxShadow:"0 4px 14px rgba(0,0,0,0.1)"}}>{CT[c.type].icon} {c.title.slice(0,28)}</div>}
        </div>
      );})}
      <div style={{position:"absolute",bottom:12,left:12,background:"rgba(255,255,255,0.94)",border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 11px"}}>
        <div style={{fontSize:9,fontWeight:600,color:C.textSub,letterSpacing:"0.08em",marginBottom:5}}>SEVERITY</div>
        {Object.entries(SC).map(([k,v])=><div key={k} style={{display:"flex",alignItems:"center",gap:5,marginBottom:3}}><div style={{width:7,height:7,borderRadius:"50%",background:v.dot}}/><span style={{fontSize:9.5,color:C.textMid,fontWeight:500}}>{k.charAt(0)+k.slice(1).toLowerCase()}</span></div>)}
      </div>
      <div style={{position:"absolute",top:12,right:12,background:"#DC2626",color:"#fff",borderRadius:20,padding:"3px 10px",fontSize:9,fontWeight:700,display:"flex",alignItems:"center",gap:4,letterSpacing:"0.08em"}}><span style={{animation:"blink 1.2s infinite"}}>●</span>LIVE</div>
    </div>
  );
}

/* ─── SMS Alert ─── */
function SMSAlert({ crisis, canSend }) {
  const [msg,setMsg]=useState(""); const [busy,setBusy]=useState(false); const [sent,setSent]=useState(false);
  useEffect(()=>{setMsg("");setSent(false);},[crisis?.id]);
  const generate=async()=>{setBusy(true);try{const res=await callClaude([{role:"user",content:`Emergency SMS under 160 chars: ${crisis.severity} — ${crisis.title} at ${crisis.location}. What danger + action.`}],"Return ONLY the SMS text. No quotes. Under 160 chars.");setMsg(res.trim().slice(0,160));}catch{setMsg(`ALERT ${crisis.severity}: ${crisis.title} @ ${crisis.location}. Follow official instructions.`.slice(0,160));}setBusy(false);};
  return (
    <div>
      <div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.07em",marginBottom:8}}>📱 SMS EMERGENCY ALERT</div>
      {!canSend && <div style={{background:C.amberBg,border:`1px solid ${C.amberBorder}`,borderRadius:8,padding:"8px 11px",fontSize:12,color:C.amber,textAlign:"center"}}>🔒 Viewer role — SMS disabled</div>}
      {canSend && !msg&&!busy&&<button onClick={generate} style={{width:"100%",padding:"9px",background:C.greenBg,border:`1.5px solid ${C.greenBorder}`,borderRadius:8,color:C.green,fontWeight:600,fontSize:12.5,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>✦  Generate AI Alert</button>}
      {canSend && busy&&<div style={{textAlign:"center",padding:"12px",color:C.textSub,fontSize:12,display:"flex",alignItems:"center",justifyContent:"center",gap:8,background:C.bg,border:`1px solid ${C.border}`,borderRadius:8}}><div style={{width:14,height:14,border:`2px solid ${C.border}`,borderTop:`2px solid ${C.green}`,borderRadius:"50%",animation:"spin 0.9s linear infinite"}}/>Generating…</div>}
      {canSend && msg&&!busy&&<div><div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 12px",fontSize:12,color:C.text,lineHeight:1.6,fontFamily:"'Geist Mono',monospace",marginBottom:8}}>{msg}</div><div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}><span style={{fontSize:11,color:C.textSub}}>{msg.length}/160 chars</span><button onClick={()=>setSent(true)} style={{padding:"6px 14px",background:sent?C.greenBg:C.surface,border:`1px solid ${sent?C.greenBorder:C.border}`,borderRadius:7,color:sent?C.green:C.textMid,fontWeight:600,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>{sent?"✓ Dispatched":"Send Alert →"}</button></div></div>}
    </div>
  );
}

/* ─── Stat Card ─── */
function StatCard({ icon, label, value, sub, color }) {
  return (
    <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:"14px 16px",flex:1,minWidth:110}}>
      <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:9}}><span style={{fontSize:18}}>{icon}</span><span style={{fontSize:11,color:C.textSub,fontWeight:500}}>{label}</span></div>
      <div style={{fontSize:24,fontWeight:700,color:color||C.text,fontFamily:"'Geist Mono',monospace",lineHeight:1,marginBottom:3}}>{value}</div>
      {sub&&<div style={{fontSize:11,color:C.textSub}}>{sub}</div>}
    </div>
  );
}

/* ═══════════════════════════════ MAIN APP ═══════════════════════════════ */
function CrisisApp() {
  const { toast } = useToast();
  const { user, logout, perms } = useAuth();
  const [crises,setCrises]=useState(INITIAL);
  const [selected,setSelected]=useState(INITIAL[0]);
  const [page,setPage]=useState("dashboard");
  const [showModal,setShowModal]=useState(false);
  const [filter,setFilter]=useState("ALL");
  const [lastSync,setLastSync]=useState(new Date());
  const [dirShelter, setDirShelter] = useState(null); // shelter directions modal

  const handleLiveIncident = useCallback((incident) => {
    const full = { ...incident, type: incident.type || "NATURAL_DISASTER" };
    setCrises(p => { if (p.find(c => c.id === full.id)) return p; return [full, ...p]; });
    const isCritical = full.severity === "CRITICAL" || full.severity === "HIGH";
    toast(`${CT[full.type]?.icon || "🚨"} ${full.severity}: ${full.title} — ${full.location}`, isCritical ? "critical" : "warning", isCritical ? 8000 : 6000);
  }, [toast]);

  const wsStatus = useLiveCrises(handleLiveIncident);
  useEffect(()=>{const t=setInterval(()=>{setCrises(p=>p.map(c=>({...c,reports:c.reports+Math.floor(Math.random()*3)})));setLastSync(new Date());},7000);return()=>clearInterval(t);},[]);

  const filtered=filter==="ALL"?crises:crises.filter(c=>c.severity===filter);
  const critCount=crises.filter(c=>c.severity==="CRITICAL").length;
  const totalAff=crises.reduce((s,c)=>s+c.affectedPop,0);
  const addCrisis=c=>{const full={...c,type:c.type||"NATURAL_DISASTER"};setCrises(p=>[full,...p]);setSelected(full);toast(`Incident reported: ${full.title}`,"success",5000);};

  // Nav based on role
  const NAV=[
    {id:"dashboard",icon:"▦",label:"Dashboard",hint:"Live overview"},
    {id:"map",      icon:"◉",label:"Live Map",  hint:"Crisis locations"},
    {id:"analytics",icon:"▤",label:"Analytics", hint:"Metrics & trends"},
    ...(perms?.canAdmin ? [{id:"admin",icon:"⚙",label:"Admin",hint:"Manage incidents"}] : []),
  ];

  // Donut
  const dData=Object.entries(CT).map(([k,v])=>({label:v.tag,value:crises.filter(c=>c.type===k).length,color:v.color})).filter(d=>d.value>0);
  const dTotal=dData.reduce((s,d)=>s+d.value,0);
  let dA=-90;
  const dSlices=dData.map(d=>{const sweep=(d.value/dTotal)*360,start=dA;dA+=sweep;const a1=(start*Math.PI)/180,a2=((start+sweep)*Math.PI)/180,r=36,cx=50,cy=50;return{...d,path:`M${cx},${cy} L${cx+r*Math.cos(a1)},${cy+r*Math.sin(a1)} A${r},${r} 0 ${sweep>180?1:0},1 ${cx+r*Math.cos(a2)},${cy+r*Math.sin(a2)} Z`};});

  const rp = ROLE_PERMS[user.role];

  return (
    <div style={{height:"100vh",display:"flex",background:C.bg,fontFamily:"'Geist',system-ui,sans-serif",overflow:"hidden",fontSize:13}}>

      {/* ══════ LEFT SIDEBAR ══════ */}
      <aside style={{width:220,background:C.surface,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",flexShrink:0}}>
        <div style={{padding:"16px",borderBottom:`1px solid ${C.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:9}}>
            <div style={{width:32,height:32,borderRadius:8,background:"linear-gradient(135deg,#DC2626,#EA580C)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:17}}>⚠️</div>
            <div><div style={{fontSize:14,fontWeight:800,color:C.text,letterSpacing:"-0.02em"}}>CrisisWatch</div><div style={{fontSize:9,color:C.textSub,letterSpacing:"0.1em",fontWeight:600}}>MONITOR PLATFORM</div></div>
          </div>
        </div>

        {/* User badge */}
        <div style={{padding:"10px 12px",borderBottom:`1px solid ${C.border}`}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:7}}>
            <div style={{width:30,height:30,borderRadius:8,background:rp.bg,border:`1px solid ${rp.border}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:rp.color,flexShrink:0}}>{user.avatar}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:12,fontWeight:700,color:C.text,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{user.name}</div>
              <div style={{fontSize:10,color:C.textSub,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{user.dept}</div>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",justifyContent:"space-between"}}>
            <span style={{fontSize:10,fontWeight:700,padding:"2px 8px",borderRadius:20,background:rp.bg,color:rp.color,border:`1px solid ${rp.border}`}}>{rp.label.toUpperCase()}</span>
            <button onClick={logout} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:5,padding:"2px 8px",fontSize:10,color:C.textSub,cursor:"pointer",fontFamily:"inherit",transition:"all 0.12s"}}>Sign Out</button>
          </div>
        </div>

        <div style={{padding:"10px 12px",borderBottom:`1px solid ${C.border}`}}>
          <div style={{background:critCount>0?C.redBg:C.greenBg,border:`1px solid ${critCount>0?C.redBorder:C.greenBorder}`,borderRadius:7,padding:"8px 10px",display:"flex",alignItems:"center",gap:7}}>
            <span style={{width:7,height:7,borderRadius:"50%",background:critCount>0?"#DC2626":C.green,display:"inline-block",animation:"blink 1.5s infinite"}}/>
            <div>
              <div style={{fontSize:11.5,fontWeight:700,color:critCount>0?"#DC2626":C.green}}>{critCount>0?`${critCount} Critical Alert${critCount>1?"s":""}`:"All Stable"}</div>
              <div style={{fontSize:9.5,color:critCount>0?"#EF4444":C.green,marginTop:1}}>{critCount>0?"Immediate action needed":"No critical incidents"}</div>
            </div>
          </div>
        </div>

        <nav style={{padding:"8px",flex:1,overflowY:"auto"}}>
          <div style={{fontSize:9.5,fontWeight:600,color:C.textSub,letterSpacing:"0.09em",padding:"6px 8px 4px",marginBottom:2}}>PAGES</div>
          {NAV.map(n=>(
            <button key={n.id} className={`nav-btn${page===n.id?" active":""}`} onClick={()=>setPage(n.id)}
              style={{width:"100%",display:"flex",alignItems:"center",gap:9,padding:"8px 10px",background:"none",border:"none",borderRadius:7,cursor:"pointer",transition:"all 0.12s",marginBottom:1,textAlign:"left"}}>
              <span style={{fontSize:15,width:20,textAlign:"center",flexShrink:0,color:page===n.id?"#DC2626":C.textMid}}>{n.icon}</span>
              <div><div style={{fontSize:12.5,fontWeight:page===n.id?700:500,color:page===n.id?"#DC2626":C.text,lineHeight:1.1}}>{n.label}</div><div style={{fontSize:10,color:C.textSub}}>{n.hint}</div></div>
            </button>
          ))}
          <div style={{height:1,background:C.border,margin:"10px 0"}}/>
          <div style={{fontSize:9.5,fontWeight:600,color:C.textSub,letterSpacing:"0.09em",padding:"6px 8px 4px",marginBottom:4}}>OVERVIEW</div>
          {[{label:"Active Incidents",val:crises.length,c:"#DC2626"},{label:"People Affected",val:fmtPop(totalAff),c:C.blue},{label:"Verified",val:crises.filter(c=>c.verified).length,c:C.green},{label:"Open Shelters",val:`${SHELTERS.filter(s=>s.open).length}/${SHELTERS.length}`,c:C.amber}].map(r=>(
            <div key={r.label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"5px 10px"}}>
              <span style={{fontSize:11.5,color:C.textMid}}>{r.label}</span>
              <span style={{fontSize:12,fontWeight:700,color:r.c,fontFamily:"'Geist Mono'"}}>{r.val}</span>
            </div>
          ))}
        </nav>

        <div style={{padding:"12px",borderTop:`1px solid ${C.border}`}}>
          {perms?.canAddCrisis ? (
            <button onClick={()=>setShowModal(true)} style={{width:"100%",padding:"9px 12px",background:"#1C1917",border:"none",borderRadius:8,color:"#fff",fontWeight:600,fontSize:13,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
              ＋ Report Incident
            </button>
          ) : (
            <div style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"9px 12px",fontSize:12,color:C.textSub,textAlign:"center"}}>👁 View-only access</div>
          )}
          <div style={{fontSize:10,color:C.textSub,textAlign:"center",marginTop:7,display:"flex",alignItems:"center",justifyContent:"center",gap:5}}>
            <span style={{width:5,height:5,borderRadius:"50%",background:wsStatus==="connected"?"#16A34A":wsStatus==="demo"?"#D97706":"#DC2626",display:"inline-block"}}/>
            {wsStatus==="connected"?"WS Live":wsStatus==="demo"?"Demo feed":"Reconnecting"} · {lastSync.toLocaleTimeString()}
          </div>
        </div>
      </aside>

      {/* ══════ MAIN AREA ══════ */}
      <div style={{flex:1,display:"flex",flexDirection:"column",overflow:"hidden",minWidth:0}}>
        <div style={{height:48,background:C.surface,borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",padding:"0 18px",gap:12,flexShrink:0}}>
          <div style={{flex:1,display:"flex",alignItems:"center",gap:8}}>
            <span style={{fontSize:14,fontWeight:700,color:C.text}}>{NAV.find(n=>n.id===page)?.label}</span>
            <span style={{fontSize:12,color:C.textSub,borderLeft:`1px solid ${C.border}`,paddingLeft:8}}>{NAV.find(n=>n.id===page)?.hint}</span>
          </div>
          {page==="dashboard"&&(
            <div style={{display:"flex",gap:4}}>
              {["ALL","CRITICAL","HIGH","MEDIUM","LOW"].map(f=>(
                <button key={f} className={`chip-btn${filter===f?" active":""}`} onClick={()=>setFilter(f)}
                  style={{padding:"4px 11px",fontSize:11,fontWeight:500,fontFamily:"inherit",borderRadius:20,border:`1px solid ${C.border}`,background:C.surface,color:C.textMid,cursor:"pointer",transition:"all 0.12s"}}>
                  {f==="ALL"?"All":f.charAt(0)+f.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          )}
          <div style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:C.green,fontWeight:500}}><span style={{width:6,height:6,borderRadius:"50%",background:C.green,display:"inline-block",animation:"blink 2s infinite"}}/>Live Feed</div>
        </div>

        <div style={{flex:1,overflow:"hidden",padding:14}}>

          {/* ════ DASHBOARD ════ */}
          {page==="dashboard"&&(
            <div style={{display:"grid",gridTemplateColumns:"296px 1fr 270px",gap:12,height:"100%",animation:"fadeUp 0.25s ease"}}>
              <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,display:"flex",flexDirection:"column",overflow:"hidden"}}>
                <div style={{padding:"12px 12px 10px",borderBottom:`1px solid ${C.border}`,flexShrink:0}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.text}}>Incidents <span style={{fontSize:11,color:C.textSub,fontWeight:400}}>· {filtered.length} shown</span></div>
                  <div style={{fontSize:11,color:C.textSub,marginTop:2}}>Click any incident to view details</div>
                </div>
                <div style={{overflowY:"auto",flex:1,padding:"8px"}}>
                  {filtered.length===0&&<div style={{textAlign:"center",padding:24,color:C.textSub}}>No incidents match filter</div>}
                  {filtered.map(c=><CrisisItem key={c.id} crisis={c} selected={selected} onClick={setSelected}/>)}
                </div>
              </div>

              <div style={{display:"flex",flexDirection:"column",gap:10,minHeight:0,overflow:"hidden"}}>
                {selected&&(()=>{
                  const ct=CT[selected.type];
                  return (
                    <>
                      <div style={{background:C.surface,border:`1px solid ${C.border}`,borderLeft:`3px solid ${ct.color}`,borderRadius:10,padding:"14px 16px",flexShrink:0,animation:"slideRight 0.2s ease"}}>
                        <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:9}}>
                          <span style={{background:ct.bg,color:ct.color,border:`1px solid ${ct.border}`,borderRadius:5,padding:"2px 8px",fontSize:11,fontWeight:600}}>{ct.icon} {ct.tag}</span>
                          <Badge severity={selected.severity}/>
                          {selected.verified&&<span style={{fontSize:11,color:C.green,fontWeight:600}}>✓ Verified</span>}
                          <span style={{fontSize:11,color:C.textSub,marginLeft:"auto"}}>Updated {fmtTime(selected.timestamp)}</span>
                        </div>
                        <div style={{fontSize:15.5,fontWeight:700,color:C.text,marginBottom:5,lineHeight:1.3}}>{selected.title}</div>
                        <div style={{fontSize:12,color:C.textMid,marginBottom:10}}>📍 {selected.location}&nbsp;·&nbsp;👥 <b style={{color:C.text}}>{fmtPop(selected.affectedPop)}</b> affected&nbsp;·&nbsp;📋 {selected.reports.toLocaleString()} reports</div>
                        <div style={{fontSize:12.5,color:C.textMid,lineHeight:1.65,padding:"10px 12px",background:C.bg,borderRadius:8,border:`1px solid ${C.border}`,marginBottom:10}}>{selected.description}</div>
                        {Object.keys(selected.metrics||{}).length>0&&(
                          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                            {Object.entries(selected.metrics).map(([k,v])=>(
                              <div key={k} className="metric-tile" style={{flex:1,minWidth:72,background:C.bg,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 10px",transition:"border-color 0.12s"}}>
                                <div style={{fontSize:9.5,color:C.textSub,letterSpacing:"0.06em",textTransform:"uppercase",marginBottom:2}}>{k.replace(/([A-Z])/g," $1").trim()}</div>
                                <div style={{fontSize:17,fontWeight:700,color:C.text,fontFamily:"'Geist Mono'"}}>{typeof v==="number"?v.toLocaleString():v}</div>
                              </div>
                            ))}
                          </div>
                        )}
                        {selected.trend?.length>1&&(
                          <div style={{display:"flex",alignItems:"center",gap:10,marginTop:9}}>
                            <span style={{fontSize:11,color:C.textSub}}>6-reading trend</span>
                            <Sparkline data={selected.trend} color={ct.color}/>
                          </div>
                        )}
                      </div>
                      <div style={{flex:1,minHeight:0}}><AIChat crisis={selected}/></div>
                    </>
                  );
                })()}
              </div>

              {/* Col 3: SMS + Shelters */}
              <div style={{display:"flex",flexDirection:"column",gap:10,overflowY:"auto"}}>
                <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:14}}>
                  {selected&&<SMSAlert crisis={selected} canSend={perms?.canSMS}/>}
                </div>
                {/* Shelter status with directions */}
                <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:14}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:2}}>🏛️ Shelter Status</div>
                  <div style={{fontSize:11,color:C.textSub,marginBottom:12}}>Tap 🗺️ for route directions</div>
                  {SHELTERS.map(s=>{const pct=Math.round(s.occupied/s.capacity*100),bc=pct>90?"#DC2626":pct>70?"#D97706":"#16A34A";return(
                    <div key={s.name} className="shelter-card" style={{marginBottom:10,paddingBottom:10,borderBottom:`1px solid ${C.border}`,border:`1px solid transparent`,borderRadius:8,padding:"8px 10px",transition:"all 0.12s",cursor:"pointer"}} onClick={()=>setDirShelter(s)}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:5}}>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:12,fontWeight:600,color:C.text,marginBottom:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{s.name}</div>
                          <div style={{fontSize:10.5,color:C.textSub}}>{s.type} · {s.contact}</div>
                        </div>
                        <div style={{display:"flex",gap:5,alignItems:"center",flexShrink:0,marginLeft:6}}>
                          <span style={{fontSize:9.5,fontWeight:700,color:s.open?C.green:C.red,background:s.open?C.greenBg:C.redBg,border:`1px solid ${s.open?C.greenBorder:C.redBorder}`,padding:"2px 7px",borderRadius:20}}>{s.open?"OPEN":"FULL"}</span>
                          <span style={{fontSize:14,cursor:"pointer"}} title="Get Directions">🗺️</span>
                        </div>
                      </div>
                      <div style={{background:C.bg,borderRadius:4,height:5,overflow:"hidden",marginBottom:3}}><div style={{height:"100%",width:`${pct}%`,background:bc,borderRadius:4,transition:"width 0.8s"}}/></div>
                      <div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:C.textSub}}><span>{s.occupied.toLocaleString()} / {s.capacity.toLocaleString()}</span><span style={{fontWeight:700,color:bc}}>{pct}%</span></div>
                    </div>
                  );})}
                </div>
              </div>
            </div>
          )}

          {/* ════ MAP ════ */}
          {page==="map"&&(
            <div style={{display:"grid",gridTemplateColumns:"1fr 290px",gap:12,height:"100%",animation:"fadeUp 0.25s ease"}}>
              <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,overflow:"hidden",display:"flex",flexDirection:"column"}}>
                <div style={{padding:"12px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center",flexShrink:0}}>
                  <div><div style={{fontWeight:700,fontSize:14,color:C.text}}>Crisis Map — India</div><div style={{fontSize:11.5,color:C.textSub,marginTop:2}}>{crises.length} active incidents · Click a marker to view details</div></div>
                  <div style={{display:"flex",gap:6}}>
                    {["CRITICAL","HIGH"].map(s=><span key={s} style={{fontSize:10,fontWeight:600,color:SC[s].color,background:SC[s].bg,border:`1px solid ${SC[s].border}`,borderRadius:20,padding:"2px 9px"}}>{crises.filter(c=>c.severity===s).length} {s.charAt(0)+s.slice(1).toLowerCase()}</span>)}
                  </div>
                </div>
                <div style={{flex:1,minHeight:0}}><IndiaMap crises={crises} selected={selected} onSelect={setSelected}/></div>
              </div>
              <div style={{overflowY:"auto"}}>
                <div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.08em",marginBottom:8}}>SHELTERS — TAP FOR DIRECTIONS</div>
                {SHELTERS.map(s=>{const pct=Math.round(s.occupied/s.capacity*100),bc=pct>90?"#DC2626":pct>70?"#D97706":"#16A34A";return(
                  <div key={s.name} className="shelter-card" onClick={()=>setDirShelter(s)} style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:9,padding:"11px 13px",marginBottom:8,cursor:"pointer",transition:"all 0.12s"}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
                      <div style={{flex:1,minWidth:0}}><div style={{fontSize:12,fontWeight:600,color:C.text,marginBottom:1,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{s.name}</div><div style={{fontSize:10.5,color:C.textSub}}>{s.type}</div></div>
                      <span style={{fontSize:9.5,fontWeight:700,padding:"2px 7px",borderRadius:20,background:s.open?C.greenBg:C.redBg,color:s.open?C.green:C.red,border:`1px solid ${s.open?C.greenBorder:C.redBorder}`,flexShrink:0,marginLeft:6}}>{s.open?"OPEN":"FULL"}</span>
                    </div>
                    <div style={{background:C.borderMid,borderRadius:4,height:5,overflow:"hidden",marginBottom:4}}><div style={{height:"100%",width:`${pct}%`,background:bc,borderRadius:4}}/></div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <span style={{fontSize:11,color:C.textSub}}>{s.occupied.toLocaleString()} / {s.capacity.toLocaleString()}</span>
                      <button style={{background:C.blueBg,border:`1px solid ${C.blueBorder}`,borderRadius:6,padding:"3px 10px",fontSize:11,fontWeight:600,color:C.blue,cursor:"pointer",fontFamily:"inherit",display:"flex",alignItems:"center",gap:4}}>🗺️ Directions</button>
                    </div>
                  </div>
                );})}
                <div style={{fontSize:11,fontWeight:600,color:C.textSub,letterSpacing:"0.08em",marginBottom:8,marginTop:8}}>ALL INCIDENTS</div>
                {crises.map(c=><CrisisItem key={c.id} crisis={c} selected={selected} onClick={setSelected}/>)}
              </div>
            </div>
          )}

          {/* ════ ANALYTICS ════ */}
          {page==="analytics"&&(
            <div style={{overflowY:"auto",height:"100%",animation:"fadeUp 0.25s ease"}}>
              <div style={{display:"flex",gap:10,marginBottom:14}}>
                <StatCard icon="🚨" label="Active Crises"    value={crises.length}                                         sub={`${critCount} critical`}  color="#DC2626"/>
                <StatCard icon="👥" label="People Affected"  value={fmtPop(totalAff)}                                      sub="across all zones"          color="#2563EB"/>
                <StatCard icon="✅" label="Verified Events"  value={crises.filter(c=>c.verified).length}                  sub="by authorities"            color="#16A34A"/>
                <StatCard icon="📋" label="Total Reports"    value={crises.reduce((s,c)=>s+c.reports,0).toLocaleString()} sub="crowdsourced"              color="#7C3AED"/>
                <StatCard icon="🏛️" label="Shelters Open"   value={`${SHELTERS.filter(s=>s.open).length}/${SHELTERS.length}`} sub="operational"         color="#D97706"/>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:12,marginBottom:12}}>
                <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:16}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:2}}>Crisis Distribution</div>
                  <div style={{fontSize:11,color:C.textSub,marginBottom:12}}>Breakdown by crisis type</div>
                  <div style={{display:"flex",alignItems:"center",gap:14}}>
                    <svg width={100} height={100} viewBox="0 0 100 100" style={{flexShrink:0}}>
                      {dSlices.map((s,i)=><path key={i} d={s.path} fill={s.color} opacity="0.9"/>)}
                      <circle cx={50} cy={50} r={20} fill={C.surface}/>
                      <text x={50} y={47} textAnchor="middle" fontSize="13" fontWeight="700" fill={C.text} fontFamily="Geist Mono">{dTotal}</text>
                      <text x={50} y={59} textAnchor="middle" fontSize="7.5" fill={C.textSub} fontFamily="Geist">total</text>
                    </svg>
                    <div style={{flex:1}}>{dData.map(d=><div key={d.label} style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:7}}><div style={{display:"flex",alignItems:"center",gap:6}}><div style={{width:8,height:8,borderRadius:2,background:d.color}}/><span style={{fontSize:11.5,color:C.textMid}}>{d.label}</span></div><span style={{fontSize:12,fontWeight:700,color:d.color,fontFamily:"'Geist Mono'"}}>{d.value}</span></div>)}</div>
                  </div>
                </div>
                <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:16}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:2}}>Severity Breakdown</div>
                  <div style={{fontSize:11,color:C.textSub,marginBottom:12}}>Distribution across levels</div>
                  {["CRITICAL","HIGH","MEDIUM","LOW"].map(sev=>{const cnt=crises.filter(c=>c.severity===sev).length,pct=Math.round(cnt/crises.length*100);return(
                    <div key={sev} style={{marginBottom:12}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
                        <div style={{display:"flex",alignItems:"center",gap:5}}><span style={{width:7,height:7,borderRadius:"50%",background:SC[sev].dot,display:"inline-block"}}/><span style={{fontSize:12,color:C.textMid,fontWeight:500}}>{sev.charAt(0)+sev.slice(1).toLowerCase()}</span></div>
                        <span style={{fontSize:12,fontWeight:700,color:SC[sev].color,fontFamily:"'Geist Mono'"}}>{cnt} <span style={{fontSize:10,color:C.textSub,fontWeight:400}}>({pct}%)</span></span>
                      </div>
                      <div style={{background:C.bg,borderRadius:4,height:6,overflow:"hidden"}}><div style={{height:"100%",width:`${pct}%`,background:SC[sev].dot,borderRadius:4,transition:"width 0.8s"}}/></div>
                    </div>
                  );})}
                </div>
                <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:16}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:2}}>Population Impact</div>
                  <div style={{fontSize:11,color:C.textSub,marginBottom:12}}>Top 5 by affected people</div>
                  {[...crises].sort((a,b)=>b.affectedPop-a.affectedPop).slice(0,5).map(c=>{const ct=CT[c.type],pct=Math.round(c.affectedPop/Math.max(...crises.map(x=>x.affectedPop))*100);return(
                    <div key={c.id} style={{marginBottom:10}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:3}}>
                        <div style={{display:"flex",alignItems:"center",gap:5,flex:1,minWidth:0}}><span>{ct.icon}</span><span style={{fontSize:11.5,color:C.text,fontWeight:500,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.title.split("—")[0].trim()}</span></div>
                        <span style={{fontSize:11.5,fontWeight:700,color:ct.color,fontFamily:"'Geist Mono'",flexShrink:0,marginLeft:6}}>{fmtPop(c.affectedPop)}</span>
                      </div>
                      <div style={{background:C.bg,borderRadius:4,height:5,overflow:"hidden"}}><div style={{height:"100%",width:`${pct}%`,background:ct.color,borderRadius:4,opacity:0.75}}/></div>
                    </div>
                  );})}
                </div>
              </div>
              <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:16}}>
                <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:2}}>All Incidents — Live Metrics</div>
                <div style={{fontSize:11,color:C.textSub,marginBottom:12}}>Click any row to view details on Dashboard</div>
                <div style={{overflowX:"auto"}}>
                  <table style={{width:"100%",borderCollapse:"collapse",fontSize:12.5}}>
                    <thead><tr style={{background:C.bg}}>{["Incident","Type","Location","Severity","Affected","Reports","Trend","Status"].map(h=><th key={h} style={{padding:"9px 12px",textAlign:"left",color:C.textSub,fontWeight:600,fontSize:10.5,letterSpacing:"0.06em",borderBottom:`1px solid ${C.border}`,whiteSpace:"nowrap"}}>{h}</th>)}</tr></thead>
                    <tbody>{crises.map(c=>{const ct=CT[c.type];return(
                      <tr key={c.id} className={`trow${selected?.id===c.id?" sel":""}`} onClick={()=>{setSelected(c);setPage("dashboard");}} style={{borderBottom:`1px solid ${C.border}`,cursor:"pointer",transition:"background 0.12s"}}>
                        <td style={{padding:"9px 12px",fontWeight:600,color:C.text,maxWidth:200,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.title}</td>
                        <td style={{padding:"9px 12px"}}><span style={{background:ct.bg,color:ct.color,border:`1px solid ${ct.border}`,borderRadius:5,padding:"2px 7px",fontSize:10.5,fontWeight:600,whiteSpace:"nowrap"}}>{ct.icon} {ct.tag}</span></td>
                        <td style={{padding:"9px 12px",color:C.textMid,fontSize:11.5,whiteSpace:"nowrap"}}>{c.location.split(",")[0]}</td>
                        <td style={{padding:"9px 12px"}}><Badge severity={c.severity}/></td>
                        <td style={{padding:"9px 12px",fontWeight:700,color:C.text,fontFamily:"'Geist Mono'"}}>{fmtPop(c.affectedPop)}</td>
                        <td style={{padding:"9px 12px",color:C.textMid,fontFamily:"'Geist Mono'"}}>{c.reports.toLocaleString()}</td>
                        <td style={{padding:"9px 12px"}}>{c.trend?.length>1&&<Sparkline data={c.trend} color={ct.color}/>}</td>
                        <td style={{padding:"9px 12px"}}><span style={{background:c.verified?C.greenBg:C.amberBg,color:c.verified?C.green:C.amber,border:`1px solid ${c.verified?C.greenBorder:C.amberBorder}`,borderRadius:20,padding:"2px 9px",fontSize:10.5,fontWeight:600}}>{c.verified?"✓ Verified":"Pending"}</span></td>
                      </tr>
                    );})}</tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ════ ADMIN (admin role only) ════ */}
          {page==="admin"&&perms?.canAdmin&&(
            <div style={{display:"grid",gridTemplateColumns:"1fr 350px",gap:12,height:"100%",animation:"fadeUp 0.25s ease"}}>
              <div style={{display:"flex",flexDirection:"column",gap:12,overflowY:"auto",minHeight:0}}>
                <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                    <div><div style={{fontSize:13,fontWeight:700,color:C.text}}>⚙️ Crisis Management</div><div style={{fontSize:11,color:C.textSub,marginTop:1}}>Verify reports and manage active incidents</div></div>
                    <button onClick={()=>setShowModal(true)} style={{padding:"7px 14px",background:"#1C1917",border:"none",borderRadius:7,color:"#fff",fontWeight:600,fontSize:12,cursor:"pointer",fontFamily:"inherit"}}>＋ Add Crisis</button>
                  </div>
                  <div style={{overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse",fontSize:12,minWidth:580}}>
                      <thead><tr style={{background:C.bg}}>{["#","Title","Severity","Location","Affected","Status","Actions"].map(h=><th key={h} style={{padding:"8px 12px",textAlign:"left",color:C.textSub,fontWeight:600,fontSize:10.5,letterSpacing:"0.06em",borderBottom:`1px solid ${C.border}`,whiteSpace:"nowrap"}}>{h}</th>)}</tr></thead>
                      <tbody>{crises.map((c,i)=>(
                        <tr key={c.id} style={{borderBottom:`1px solid ${C.border}`}}>
                          <td style={{padding:"9px 12px",color:C.textSub,fontFamily:"'Geist Mono'",fontSize:10.5}}>{i+1}</td>
                          <td style={{padding:"9px 12px",fontWeight:600,color:C.text,maxWidth:200,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{c.title}</td>
                          <td style={{padding:"9px 12px"}}><Badge severity={c.severity}/></td>
                          <td style={{padding:"9px 12px",color:C.textMid,fontSize:11.5}}>{c.location.split(",")[0]}</td>
                          <td style={{padding:"9px 12px",fontWeight:700,color:C.text,fontFamily:"'Geist Mono'"}}>{fmtPop(c.affectedPop)}</td>
                          <td style={{padding:"9px 12px"}}>{c.verified?<span style={{fontSize:11.5,fontWeight:600,color:C.green}}>✓ Verified</span>:<span style={{fontSize:11.5,fontWeight:600,color:C.amber}}>○ Pending</span>}</td>
                          <td style={{padding:"9px 12px"}}>
                            <div style={{display:"flex",gap:5}}>
                              {!c.verified&&<button className="act-btn" onClick={()=>setCrises(p=>p.map(x=>x.id===c.id?{...x,verified:true}:x))} style={{padding:"4px 10px",background:C.greenBg,border:`1px solid ${C.greenBorder}`,borderRadius:6,color:C.green,fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Verify ✓</button>}
                              <button className="act-btn" onClick={()=>{setCrises(p=>p.filter(x=>x.id!==c.id));if(selected?.id===c.id)setSelected(crises.find(x=>x.id!==c.id)||null);}} style={{padding:"4px 10px",background:C.redBg,border:`1px solid ${C.redBorder}`,borderRadius:6,color:C.red,fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"inherit"}}>Remove</button>
                            </div>
                          </td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                </div>
                <div style={{background:C.surface,border:`1px solid ${C.border}`,borderRadius:10,padding:16}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.text,marginBottom:2}}>🏛️ Shelter Management</div>
                  <div style={{fontSize:11,color:C.textSub,marginBottom:12}}>Capacity and occupancy — click for directions</div>
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
                    {SHELTERS.map(s=>{const pct=Math.round(s.occupied/s.capacity*100),bc=pct>90?"#DC2626":pct>70?"#D97706":"#16A34A";return(
                      <div key={s.name} className="shelter-card" onClick={()=>setDirShelter(s)} style={{background:C.bg,border:`1px solid ${C.border}`,borderRadius:9,padding:"12px 14px",cursor:"pointer",transition:"all 0.12s"}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:7}}>
                          <div><div style={{fontSize:12.5,fontWeight:600,color:C.text,marginBottom:2}}>{s.name}</div><div style={{fontSize:11,color:C.textSub}}>{s.type} · {s.contact}</div></div>
                          <div style={{display:"flex",gap:4,alignItems:"center"}}>
                            <span style={{fontSize:9.5,fontWeight:700,padding:"2px 8px",borderRadius:20,background:s.open?C.greenBg:C.redBg,color:s.open?C.green:C.red,border:`1px solid ${s.open?C.greenBorder:C.redBorder}`}}>{s.open?"OPEN":"FULL"}</span>
                            <span style={{fontSize:13}}>🗺️</span>
                          </div>
                        </div>
                        <div style={{background:C.borderMid,borderRadius:4,height:6,overflow:"hidden",marginBottom:5}}><div style={{height:"100%",width:`${pct}%`,background:bc,borderRadius:4,transition:"width 0.8s"}}/></div>
                        <div style={{display:"flex",justifyContent:"space-between",fontSize:11.5,color:C.textMid}}><span>{s.occupied.toLocaleString()} / {s.capacity.toLocaleString()}</span><span style={{fontWeight:700,color:bc}}>{pct}% full</span></div>
                      </div>
                    );})}
                  </div>
                </div>
              </div>
              <div style={{minHeight:0}}><AdminAI crises={crises}/></div>
            </div>
          )}

        </div>
      </div>

      {showModal&&<ReportModal onClose={()=>setShowModal(false)} onSubmit={addCrisis}/>}
      {dirShelter&&<ShelterDirections shelter={dirShelter} onClose={()=>setDirShelter(null)}/>}
    </div>
  );
}

/* ─── Root export ─── */
export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <AppGate />
      </ToastProvider>
    </AuthProvider>
  );
}

function AppGate() {
  const { user } = useAuth();
  return user ? <CrisisApp /> : <LoginScreen />;
}
