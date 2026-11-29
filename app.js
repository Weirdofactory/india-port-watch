import ports from "./data/ports.json" with { type: "json" };

const DEMO = !window.PORTWATCH_CONFIG?.supabaseUrl || !window.PORTWATCH_CONFIG?.supabasePublishableKey;
let supabase = null, map = null, vesselLayer = null, vessels = [], authenticated = false;
const $ = (id) => document.getElementById(id);
const fmt = (n) => new Intl.NumberFormat("en-IN").format(n);

const vesselNames = ["Eastern Horizon","Ocean Meridian","Bay Navigator","Coromandel Star","Arabian Crest","Saffron Trader","Coastal Pioneer","Indus Voyager","Malabar Spirit","Deccan Mariner","Blue Monsoon","Kaveri Express"];
const types = ["Container","Tanker","Bulk carrier"];
const statuses = ["Inbound","Anchorage","At port"];
const demoVessels = () => Array.from({length:28},(_,i)=>{
  const p=ports[(i*3+5)%ports.length], angle=(i*137.5)*Math.PI/180, radius=.12+(i%5)*.055;
  return {name:vesselNames[i%vesselNames.length],imo:`IMO ${9300000+i*173}`,type:types[i%3],status:statuses[i%3],destination:p.name,eta:new Date(Date.now()+(i+2)*3600*1000).toLocaleString("en-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"Asia/Kolkata"}),lat:p.lat+Math.sin(angle)*radius,lon:p.lon+Math.cos(angle)*radius};
});
function initMap(){
  if(!window.L) return;
  map=L.map("map",{scrollWheelZoom:false}).setView([17.7,79.2],4.5);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
  const portLayer=L.layerGroup().addTo(map);
  ports.forEach(p=>L.circleMarker([p.lat,p.lon],{radius:4,color:"#65cbd7",weight:1,fillColor:"#65cbd7",fillOpacity:.85}).bindPopup(`<b>${p.name}</b><br>${p.state} · ${p.classification}`).addTo(portLayer));
  vesselLayer=L.layerGroup().addTo(map);
}
function renderMap(){
  if(!map||!vesselLayer)return; vesselLayer.clearLayers();
  const colors={Container:"#4c9df0",Tanker:"#f2b45f","Bulk carrier":"#57c69b",Other:"#8da4b8"};
  vessels.forEach(v=>{
    const marker=L.circleMarker([v.lat,v.lon],{radius:6,color:colors[v.type]||colors.Other,fillColor:colors[v.type]||colors.Other,fillOpacity:.95,weight:1});
    marker.bindPopup(`<b>${v.name||"Unknown vessel"}</b><br>${v.type||"AIS vessel"}<br>MMSI: ${v.mmsi}<br>Status: ${v.status||"Unknown"}<br>Speed: ${Number.isFinite(v.speed)?v.speed.toFixed(1)+" kn":"—"}<br>Course: ${Number.isFinite(v.course)?v.course+"°":"—"}<br>Destination: ${v.destination||"Not broadcast"}<br><small>Live AIS · ${v.updatedAt?new Date(v.updatedAt).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"}):"recent update"}</small>`);
    marker.addTo(vesselLayer);
  });
  $("map-count").textContent=`${vessels.length} real AIS vessels in current feed`;
}
function renderMetrics(){
  $("m-vessels").textContent=fmt(vessels.length);
  $("m-approaching").textContent=fmt(vessels.filter(v=>v.status==="Underway").length);
  $("m-anchorage").textContent=fmt(vessels.filter(v=>v.status==="At anchor").length);
  $("m-ports").textContent=fmt(ports.length);
}
function renderCoasts(){
  const regions=[["Arabian Sea",v=>v.lon<77],["Bay of Bengal",v=>v.lon>=77],["Island waters",v=>v.lat<14&&v.lon>90]];
  const counts=regions.map(([name,test])=>[name,vessels.filter(test).length]);
  const max=Math.max(...counts.map(x=>x[1]),1);
  $("coast-bars").innerHTML=counts.map(([name,n])=>`<div><div class="bar-label"><span>${name}</span><b>${n} AIS vessels</b></div><div class="bar-track"><div class="bar-fill" style="width:${n/max*100}%"></div></div></div>`).join("");
}
function renderWatchlist(){
  const picks=["Chennai","Kattupalli","Mundra","Jawaharlal Nehru (Nhava Sheva)","Cochin"];
  $("watchlist").innerHTML=picks.map(name=>{const p=ports.find(x=>x.name===name);const n=vessels.filter(v=>(v.destination||"").toUpperCase().includes(name.toUpperCase())).length;return `<div class="watch-row"><div><b>${name}</b><small>${p?.state||""} · ${p?.coast||""} coast</small></div><span class="watch-count">${n} reported destination${n===1?"":"s"}</span></div>`}).join("");
}
function renderPorts(){
  const q=$("port-search").value.toLowerCase(), coast=$("coast-filter").value;
  const filtered=ports.filter(p=>(!coast||p.coast===coast)&&[p.name,p.state,p.code,p.classification].join(" ").toLowerCase().includes(q));
  $("port-rows").innerHTML=filtered.map(p=>`<tr><td class="port-name">${p.name}</td><td>${p.state}</td><td>${p.coast}</td><td class="classification">${p.classification}</td><td>${p.code}</td></tr>`).join("")||'<tr><td colspan="5">No matching ports.</td></tr>';
  $("port-count").textContent=`Showing ${filtered.length} of ${ports.length} seed entries`;
}
function renderVessels(){
  $("vessel-rows").innerHTML=vessels.slice(0,30).map(v=>`<tr><td class="port-name">${v.name||"Unknown vessel"}<small style="display:block;color:#71899b;margin-top:3px">MMSI ${v.mmsi}</small></td><td>${v.type||"Unknown"}</td><td>${v.destination||"Not broadcast"}</td><td>${Number.isFinite(v.speed)?v.speed.toFixed(1)+" kn":"—"}</td><td><span class="status ${v.status==="Underway"?"inbound":v.status==="At anchor"?"anchorage":"port"}">${v.status||"Unknown"}</span></td></tr>`).join("")||'<tr><td colspan="5">No live AIS vessel reports received yet. Connect the AIS feed to display real vessels.</td></tr>';
}
function renderAll(){renderMetrics();renderCoasts();renderWatchlist();renderPorts();renderVessels();renderMap();$("updated-at").textContent=new Date().toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});}
function setDemo(){vessels=[];$("data-mode").textContent="AIS NOT CONNECTED";$("data-caption").textContent="No simulated vessels · Awaiting real AIS";document.querySelector(".live-pill").innerHTML="<i></i> AIS FEED NOT CONFIGURED";renderAll();}
async function startAISStream(sessionOverride=null){
  if(!supabase||!authenticated)return;
  if(window.aisSocket && window.aisSocket.readyState===WebSocket.OPEN)return;
  const base=window.PORTWATCH_CONFIG.supabaseUrl.replace(/\/$/,"");
  const health=await fetch(base+"/functions/v1/ais-stream",{headers:{apikey:window.PORTWATCH_CONFIG.supabasePublishableKey}}).then(r=>r.json()).catch(()=>null);
  if(!health?.configured){
    $("data-mode").textContent="AIS KEY REQUIRED";
    $("data-caption").textContent="Add AISSTREAM_API_KEY in Supabase Function Secrets";
    document.querySelector(".live-pill").innerHTML="<i></i> WAITING FOR AISSTREAM KEY";
    return;
  }
  const session=sessionOverride||(await supabase.auth.getSession()).data.session;
  if(!session?.access_token)return;
  const wsUrl=base.replace(/^https:/,"wss:").replace(/^http:/,"ws:")+"/functions/v1/ais-stream";
  const ws=new WebSocket(wsUrl,["ipw-v1","jwt-"+session.access_token]);
  window.aisSocket=ws;
  $("data-mode").textContent="CONNECTING AIS";
  $("data-caption").textContent="Connecting to AISStream · India region";
  document.querySelector(".live-pill").innerHTML="<i></i> CONNECTING LIVE AIS";
  ws.onmessage=(event)=>{
    let packet;try{packet=JSON.parse(event.data);}catch{return;}
    if(packet.kind==="status"){
      if(packet.state==="connected"){
        $("data-mode").textContent="LIVE AIS";
        $("data-caption").textContent="AISStream · India coverage · live reports";
        document.querySelector(".live-pill").innerHTML="<i></i> LIVE AIS STREAM";
      } else if(packet.state==="error"||packet.state==="reconnect"){
        $("data-caption").textContent=packet.message||"AIS connection interrupted";
      }
      return;
    }
    if(packet.kind==="provider_error"){
      $("data-mode").textContent="AIS PROVIDER ERROR";
      $("data-caption").textContent=packet.message;
      return;
    }
    if(packet.kind!=="ais")return;
    const env=packet.data||{}, type=env.MessageType||"";
    const body=env.Message?.[type]||{};
    const meta=env.MetaData||env.Metadata||{};
    const mmsi=String(body.UserID||meta.MMSI||"");
    const lat=Number(body.Latitude??meta.latitude??meta.Latitude);
    const lon=Number(body.Longitude??meta.longitude??meta.Longitude);
    if(!mmsi||!Number.isFinite(lat)||!Number.isFinite(lon)||lat<-90||lat>90||lon<-180||lon>180)return;
    const rawType=Number(body.Type||0);
    const shipType=rawType>=80&&rawType<=89?"Tanker":rawType>=70&&rawType<=79?"Container":rawType>=60&&rawType<=69?"Passenger":rawType>=30&&rawType<=39?"Fishing":"Other";
    const nav=Number(body.NavigationalStatus);
    const status=nav===1?"At anchor":nav===5?"Moored":nav===6?"Aground":nav===0?"Underway":"AIS status "+(Number.isFinite(nav)?nav:"unknown");
    const previous=vessels.find(v=>v.mmsi===mmsi);
    const vessel={mmsi,lat,lon,name:(meta.ShipName||body.Name||previous?.name||"").trim(),type:shipType,destination:(body.Destination||previous?.destination||"").trim(),speed:Number.isFinite(Number(body.Sog))?Number(body.Sog):previous?.speed,course:Number.isFinite(Number(body.Cog))?Number(body.Cog):previous?.course,status,updatedAt:meta.time_utc||new Date().toISOString()};
    const index=vessels.findIndex(v=>v.mmsi===mmsi);
    if(index>=0)vessels[index]=vessel;else vessels.push(vessel);
    vessels=vessels.filter(v=>Date.now()-new Date(v.updatedAt).getTime()<30*60*1000).slice(-1500);
    renderAll();
    $("data-mode").textContent="LIVE AIS";
    $("data-caption").textContent="AISStream · "+vessels.length+" vessels seen in last 30 min";
    document.querySelector(".live-pill").innerHTML="<i></i> LIVE AIS STREAM";
  };
  ws.onerror=()=>{$("data-caption").textContent="AIS connection failed · retrying";};
  ws.onclose=()=>{
    if(window.aisSocket===ws)window.aisSocket=null;
    if(authenticated)setTimeout(()=>startAISStream(),5000);
  };
}
async function setupAuth(){
  if(DEMO){
    $("auth-button").textContent="Sign in / Connect database";
    $("auth-button").addEventListener("click",()=>$("login-screen").classList.remove("hidden"));
    $("back-demo").addEventListener("click",()=>$("login-screen").classList.add("hidden"));
    return;
  }
  const {createClient}=await import("https://esm.sh/@supabase/supabase-js@2");
  supabase=createClient(window.PORTWATCH_CONFIG.supabaseUrl,window.PORTWATCH_CONFIG.supabasePublishableKey);
  let mode="signin";
  const submit=$("login-submit"), toggle=$("signup-toggle");
  const paintMode=()=>{submit.textContent=mode==="signin"?"Sign in":"Create account";toggle.textContent=mode==="signin"?"New here? Create an account":"Already registered? Sign in";};
  paintMode();
  $("auth-button").addEventListener("click",async()=>{
    if(authenticated){await supabase.auth.signOut();return;}
    $("login-screen").classList.remove("hidden");
  });
  $("back-demo").addEventListener("click",()=>$("login-screen").classList.add("hidden"));
  toggle.addEventListener("click",()=>{mode=mode==="signin"?"signup":"signin";paintMode();$("login-message").textContent=mode==="signup"?"Create an account with your email and a password.":"Enter your account details to sign in.";});
  $("login-form").addEventListener("submit",async e=>{
    e.preventDefault();submit.disabled=true;$("login-message").textContent=mode==="signin"?"Signing in…":"Creating account…";
    const email=$("email").value.trim(),password=$("password").value;
    const result=mode==="signin"
      ? await supabase.auth.signInWithPassword({email,password})
      : await supabase.auth.signUp({email,password,options:{emailRedirectTo:window.location.href}});
    submit.disabled=false;
    if(result.error){$("login-message").textContent=result.error.message;return;}
    if(mode==="signup"&&!result.data.session){$("login-message").textContent="Account created. Check your email to confirm, then return here and sign in.";return;}
    if(result.data.session){authenticated=true;$("login-screen").classList.add("hidden");$("auth-button").textContent="Sign out";await loadPortsFromDatabase();await startAISStream();}
  });
  const {data:{session}}=await supabase.auth.getSession();
  if(session){authenticated=true;$("auth-button").textContent="Sign out";await loadPortsFromDatabase();await startAISStream();}
  else {$("login-screen").classList.remove("hidden");}
  supabase.auth.onAuthStateChange((_event,session)=>{
    authenticated=!!session;
    $("auth-button").textContent=session?"Sign out":"Sign in";
    if(session){$("login-screen").classList.add("hidden");loadPortsFromDatabase();startAISStream(session);}
    else if(_event==="SIGNED_OUT"){if(window.aisSocket)window.aisSocket.close();vessels=[];renderAll();$("login-screen").classList.remove("hidden");}
  });
}
async function loadPortsFromDatabase(){
  if(!supabase)return;
  const {data,error}=await supabase.from("ports").select("*").order("name");
  if(error){console.warn("Port query failed; retaining local seed.",error);$("data-caption").textContent="Database read failed · Showing local seed";return;}
  if(data?.length){ports.splice(0,ports.length,...data.map(p=>({...p,lat:p.latitude??p.lat,lon:p.longitude??p.lon})));$("data-mode").textContent="DATABASE";$("data-caption").textContent="Supabase · Port master connected";document.querySelector(".live-pill").innerHTML="<i></i> PORT DATABASE CONNECTED";renderAll();}
}
$("port-search").addEventListener("input",renderPorts);
$("coast-filter").addEventListener("change",renderPorts);
$("refresh").addEventListener("click",async()=>{if(authenticated){await loadPortsFromDatabase();if(window.aisSocket)window.aisSocket.close();else await startAISStream();}else setDemo();});
$("menu-toggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
initMap();setDemo();setupAuth().catch(err=>console.error(err));
