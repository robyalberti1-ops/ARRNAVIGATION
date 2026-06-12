let map, marker, routeMap, routeStartMarker, routeEndMarker, routeLine, currentPosMarker, deferredPrompt;
let seaMapLayer, routeSeaMapLayer;
let routePickMode = null;
const pages=document.querySelectorAll('.page');

document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tabs button').forEach(x=>x.classList.remove('active'));
  b.classList.add('active');
  pages.forEach(p=>p.classList.remove('active'));
  document.getElementById(b.dataset.page).classList.add('active');
  if(b.dataset.page==='mappe') setTimeout(initMap,100);
  if(b.dataset.page==='rotta') setTimeout(initRouteMap,100);
});

window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;installBtn.classList.remove('hidden')});
installBtn.onclick=()=>deferredPrompt&&deferredPrompt.prompt();
if('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});

function baseTile(target){
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(target);
}
function openSeaMapTile(){
  return L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png',{maxZoom:18,attribution:'Seamarks © OpenSeaMap contributors'});
}

function initMap(){
  if(map) return;
  map=L.map('map').setView([44.49,12.28],8);
  baseTile(map);
  seaMapLayer=openSeaMapTile().addTo(map);
}

function initRouteMap(){
  if(routeMap){ routeMap.invalidateSize(); return; }
  routeMap=L.map('routeMap').setView([44.49,12.28],8);
  baseTile(routeMap);
  routeSeaMapLayer=openSeaMapTile().addTo(routeMap);
  routeMap.on('click', e=>{
    if(!routePickMode) return;
    if(routePickMode==='start') setRouteStart(e.latlng.lat, e.latlng.lng, true);
    if(routePickMode==='end') setRouteEnd(e.latlng.lat, e.latlng.lng, true);
    routePickMode=null;
    routeMode.textContent='Punto inserito. Puoi calcolare la rotta.';
    drawRouteLine();
  });
}

function setRouteStart(lat, lon, center=false){
  lat1.value=Number(lat).toFixed(6); lon1.value=Number(lon).toFixed(6);
  initRouteMap();
  if(routeStartMarker) routeStartMarker.remove();
  routeStartMarker=L.marker([lat,lon]).addTo(routeMap).bindPopup('Partenza');
  if(center) routeMap.setView([lat,lon], Math.max(routeMap.getZoom(), 11));
}
function setRouteEnd(lat, lon, center=false){
  lat2.value=Number(lat).toFixed(6); lon2.value=Number(lon).toFixed(6);
  initRouteMap();
  if(routeEndMarker) routeEndMarker.remove();
  routeEndMarker=L.marker([lat,lon]).addTo(routeMap).bindPopup('Arrivo');
  if(center) routeMap.setView([lat,lon], Math.max(routeMap.getZoom(), 11));
}
function drawRouteLine(){
  if(!routeMap || !lat1.value || !lon1.value || !lat2.value || !lon2.value) return;
  const a=[+lat1.value,+lon1.value], b=[+lat2.value,+lon2.value];
  if(routeLine) routeLine.remove();
  routeLine=L.polyline([a,b],{weight:4}).addTo(routeMap);
  routeMap.fitBounds(routeLine.getBounds(),{padding:[30,30]});
}

locateBtn.onclick=()=>{
  initMap();
  navigator.geolocation.getCurrentPosition(pos=>{
    const lat=pos.coords.latitude, lon=pos.coords.longitude;
    map.setView([lat,lon],13);
    if(marker) marker.remove();
    marker=L.marker([lat,lon]).addTo(map).bindPopup('Sei qui').openPopup();
    gpsInfo.textContent=`Lat ${lat.toFixed(6)} - Lon ${lon.toFixed(6)}`;
    lat1.value=lat.toFixed(6); lon1.value=lon.toFixed(6);
  },err=>gpsInfo.textContent='GPS non disponibile: '+err.message)
};


toggleSeaMapBtn.onclick=()=>{
  initMap();
  if(map.hasLayer(seaMapLayer)){ map.removeLayer(seaMapLayer); gpsInfo.textContent='Livello OpenSeaMap nascosto.'; }
  else { seaMapLayer.addTo(map); gpsInfo.textContent='Livello OpenSeaMap visibile.'; }
};

toggleRouteSeaMapBtn.onclick=()=>{
  initRouteMap();
  if(routeMap.hasLayer(routeSeaMapLayer)){ routeMap.removeLayer(routeSeaMapLayer); routeMode.textContent='Livello OpenSeaMap nascosto sulla rotta.'; }
  else { routeSeaMapLayer.addTo(routeMap); routeMode.textContent='Livello OpenSeaMap visibile sulla rotta.'; }
};

addMarkerBtn.onclick=()=>{
  initMap(); alert('Clicca sulla mappa per aggiungere un punto.');
  map.once('click',e=>{L.marker(e.latlng).addTo(map); lat2.value=e.latlng.lat.toFixed(6); lon2.value=e.latlng.lng.toFixed(6);});
};

routeLocateBtn.onclick=()=>{
  initRouteMap();
  navigator.geolocation.getCurrentPosition(pos=>{
    const lat=pos.coords.latitude, lon=pos.coords.longitude;
    routeMap.setView([lat,lon],13);
    if(currentPosMarker) currentPosMarker.remove();
    currentPosMarker=L.marker([lat,lon]).addTo(routeMap).bindPopup('La mia posizione').openPopup();
    setRouteStart(lat, lon, false);
    routeMode.textContent='Posizione attuale inserita come partenza.';
    drawRouteLine();
  },err=>routeMode.textContent='GPS non disponibile: '+err.message)
};

pickStartBtn.onclick=()=>{initRouteMap(); routePickMode='start'; routeMode.textContent='Clicca sulla mappa per scegliere il punto di PARTENZA.';};
pickEndBtn.onclick=()=>{initRouteMap(); routePickMode='end'; routeMode.textContent='Clicca sulla mappa per scegliere il punto di ARRIVO.';};

function rad(x){return x*Math.PI/180}
function nmDistance(a,b,c,d){const R=3440.065; const dLat=rad(c-a), dLon=rad(d-b); const A=Math.sin(dLat/2)**2+Math.cos(rad(a))*Math.cos(rad(c))*Math.sin(dLon/2)**2; return 2*R*Math.atan2(Math.sqrt(A),Math.sqrt(1-A));}
function calcRoute(){
  const vals=[lat1.value,lon1.value,lat2.value,lon2.value,knots.value];
  if(vals.some(v=>v==='' || isNaN(+v)) || +knots.value<=0){routeResult.textContent='Inserisci coordinate valide e velocità maggiore di zero.';return;}
  const d=nmDistance(+lat1.value,+lon1.value,+lat2.value,+lon2.value), k=+knots.value;
  const h=d/k;
  setRouteStart(+lat1.value,+lon1.value,false); setRouteEnd(+lat2.value,+lon2.value,false); drawRouteLine();
  routeResult.innerHTML=`Distanza: <b>${d.toFixed(2)} NM</b><br>Velocità: <b>${k} nodi</b><br>Tempo stimato: <b>${Math.floor(h)} h ${Math.round((h%1)*60)} min</b>`;
}

function windName(deg){const names=['Tramontana','Grecale','Levante','Scirocco','Ostro/Mezzogiorno','Libeccio','Ponente','Maestrale']; return names[Math.round((((deg%360)+360)%360)/45)%8];}
function showWind(){const deg=+windDeg.value, sp=+windSpeed.value; needle.style.transform=`rotate(${deg}deg)`; windResult.innerHTML=`Direzione: <b>${deg}°</b><br>Nome vento: <b>${windName(deg)}</b><br>Velocità: <b>${sp} nodi</b>`;}
function saveSearch(type,val){ if(!val) return; let arr=JSON.parse(localStorage.getItem(type)||'[]'); arr.unshift({val,date:new Date().toLocaleString()}); localStorage.setItem(type,JSON.stringify(arr)); renderSearch(type);}
function renderSearch(type){const el=document.getElementById(type+'List'); const arr=JSON.parse(localStorage.getItem(type)||'[]'); el.innerHTML=arr.map(x=>`<div class="logitem"><b>${x.val}</b><br><small>${x.date}</small></div>`).join('');}

function calcFuel(){
  const miles=+fuelMiles.value, lh=+fuelLh.value, speed=+fuelKnots.value, extra=+fuelExtra.value||0, price=+fuelPrice.value||0;
  if(!miles || !lh || !speed || speed<=0){fuelResult.textContent='Inserisci distanza, consumo litri/ora e velocità validi.';return;}
  const h=miles/speed, lit=h*lh, extraLit=lit*extra/100, total=lit+extraLit, cost=total*price;
  fuelResult.innerHTML=`Tempo navigazione: <b>${h.toFixed(2)} ore</b><br>Carburante base: <b>${lit.toFixed(1)} litri</b><br>Extra sicurezza: <b>${extra.toFixed(1)}% = ${extraLit.toFixed(1)} litri</b><br>Totale consigliato: <b>${total.toFixed(1)} litri</b><br>Costo stimato: <b>€ ${cost.toFixed(2)}</b>`;
}

function saveLog(){let arr=JSON.parse(localStorage.getItem('logs')||'[]'); arr.unshift({date:logDate.value||new Date().toISOString().slice(0,10),title:logTitle.value,text:logText.value}); localStorage.setItem('logs',JSON.stringify(arr)); renderLogs(); logTitle.value=''; logText.value='';}
function renderLogs(){const arr=JSON.parse(localStorage.getItem('logs')||'[]'); logs.innerHTML=arr.map(x=>`<div class="logitem"><b>${x.date} - ${x.title}</b><p>${x.text}</p></div>`).join('');}
function exportLogs(){const blob=new Blob([localStorage.getItem('logs')||'[]'],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='diario_ar_navigation.json'; a.click();}
photoInput.onchange=e=>{const f=e.target.files[0]; if(f) preview.src=URL.createObjectURL(f)};
function getPhotoPosition(){navigator.geolocation.getCurrentPosition(p=>photoGps.textContent=`Foto posizione: Lat ${p.coords.latitude.toFixed(6)} - Lon ${p.coords.longitude.toFixed(6)}`,e=>photoGps.textContent='GPS non disponibile: '+e.message)}
function sharePhotoInfo(){const text=photoGps.textContent||'AR Navigation - foto di bordo'; if(navigator.share) navigator.share({text}); else alert(text)}

const weatherCodeText={0:'Sereno',1:'Prevalentemente sereno',2:'Parzialmente nuvoloso',3:'Nuvoloso',45:'Nebbia',48:'Nebbia con brina',51:'Pioviggine leggera',53:'Pioviggine moderata',55:'Pioviggine intensa',61:'Pioggia leggera',63:'Pioggia moderata',65:'Pioggia forte',71:'Neve leggera',73:'Neve moderata',75:'Neve forte',80:'Rovesci leggeri',81:'Rovesci moderati',82:'Rovesci forti',95:'Temporale'};
function meteoText(code){return weatherCodeText[code]||'Dato meteo disponibile';}
async function geocodePlace(place){
  const url=`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(place)}&count=1&language=it&format=json`;
  const r=await fetch(url); if(!r.ok) throw new Error('Errore geocoding');
  const j=await r.json(); if(!j.results||!j.results.length) throw new Error('Zona non trovata');
  return j.results[0];
}
async function loadWeather(lat, lon, label='posizione scelta'){
  weatherResult.innerHTML='Caricamento meteo...';
  const forecastUrl=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation_probability&forecast_days=1&wind_speed_unit=kn&timezone=auto`;
  const marineUrl=`https://marine-api.open-meteo.com/v1/marine?latitude=${lat}&longitude=${lon}&current=wave_height,wave_direction,wave_period&timezone=auto`;
  const [wr,mr]=await Promise.allSettled([fetch(forecastUrl),fetch(marineUrl)]);
  let html=`<b>${label}</b><br>Coordinate: ${Number(lat).toFixed(5)}, ${Number(lon).toFixed(5)}<br>`;
  if(wr.status==='fulfilled' && wr.value.ok){
    const w=await wr.value.json(); const c=w.current||{};
    if(c.wind_direction_10m!==undefined){ windDeg.value=Math.round(c.wind_direction_10m); windSpeed.value=Number(c.wind_speed_10m||0).toFixed(1); showWind(); }
    html+=`Temperatura: <b>${c.temperature_2m ?? '-'} °C</b><br>Meteo: <b>${meteoText(c.weather_code)}</b><br>Vento: <b>${c.wind_speed_10m ?? '-'} nodi</b> da <b>${c.wind_direction_10m ?? '-'}°</b> (${windName(c.wind_direction_10m||0)})<br>Raffiche: <b>${c.wind_gusts_10m ?? '-'} nodi</b><br>`;
    const h=w.hourly||{};
    if(h.time && h.time.length){
      const now=new Date();
      let start=h.time.findIndex(t=>new Date(t)>=now);
      if(start<0) start=0;
      const rows=h.time.slice(start,start+6).map((t,i)=>{
        const idx=start+i;
        const hh=new Date(t).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
        return `<tr><td>${hh}</td><td>${meteoText(h.weather_code[idx])}</td><td>${h.temperature_2m[idx] ?? '-'} °C</td><td>${h.wind_speed_10m[idx] ?? '-'} kn</td><td>${h.wind_direction_10m[idx] ?? '-'}° ${windName(h.wind_direction_10m[idx]||0)}</td><td>${h.wind_gusts_10m[idx] ?? '-'} kn</td><td>${h.precipitation_probability[idx] ?? '-'}%</td></tr>`;
      }).join('');
      html+=`<br><b>Previsione prossime 6 ore</b><div class="tablewrap"><table><tr><th>Ora</th><th>Meteo</th><th>Temp.</th><th>Vento</th><th>Direzione</th><th>Raffiche</th><th>Pioggia</th></tr>${rows}</table></div>`;
    }
  } else html+='Meteo non disponibile.<br>';
  if(mr.status==='fulfilled' && mr.value.ok){
    const m=await mr.value.json(); const c=m.current||{};
    html+=`Onde: <b>${c.wave_height ?? '-'} m</b><br>Direzione onde: <b>${c.wave_direction ?? '-'}°</b><br>Periodo onde: <b>${c.wave_period ?? '-'} s</b>`;
  } else html+='Dati marini non disponibili per questa zona.';
  weatherResult.innerHTML=html;
}
async function getWeatherByPlace(){
  try{ const place=weatherPlace.value.trim(); if(!place){weatherResult.textContent='Scrivi una zona o città.';return;} const g=await geocodePlace(place); await loadWeather(g.latitude,g.longitude,`${g.name}${g.admin1?', '+g.admin1:''}${g.country?', '+g.country:''}`); }
  catch(e){weatherResult.textContent='Errore meteo: '+e.message;}
}
function getWeatherMyPosition(){
  navigator.geolocation.getCurrentPosition(p=>loadWeather(p.coords.latitude,p.coords.longitude,'La mia posizione').catch(e=>weatherResult.textContent='Errore meteo: '+e.message),e=>weatherResult.textContent='GPS non disponibile: '+e.message);
}

renderLogs(); renderSearch('maree'); renderSearch('fiumi'); showWind();

// API MAREE MONDIALI - WorldTides
function saveWorldTidesKey(){
  if(!worldTidesKey.value.trim()){ tideResult.textContent='Inserisci prima la API key WorldTides.'; return; }
  localStorage.setItem('worldTidesKey', worldTidesKey.value.trim());
  tideResult.textContent='API key salvata su questo dispositivo.';
}
function loadSavedWorldTidesKey(){
  const k=localStorage.getItem('worldTidesKey');
  if(k && typeof worldTidesKey!=='undefined') worldTidesKey.value=k;
}
async function tideCoordsFromPlace(){
  try{
    const place=tidePlace.value.trim();
    if(!place){ tideResult.textContent='Scrivi una zona, per esempio Venezia o Miami.'; return; }
    tideResult.textContent='Cerco coordinate...';
    const g=await geocodePlace(place);
    tideLat.value=Number(g.latitude).toFixed(6);
    tideLon.value=Number(g.longitude).toFixed(6);
    tideResult.innerHTML=`Coordinate trovate per <b>${g.name}${g.country?', '+g.country:''}</b>: ${tideLat.value}, ${tideLon.value}`;
  }catch(e){ tideResult.textContent='Errore coordinate: '+e.message; }
}
async function getTides(){
  try{
    const key=(worldTidesKey.value || localStorage.getItem('worldTidesKey') || '').trim();
    const lat=+tideLat.value, lon=+tideLon.value, days=Math.max(1, Math.min(7, +tideDays.value || 2));
    if(!key){ tideResult.textContent='Serve una API key WorldTides. Inseriscila e premi “Salva API key”.'; return; }
    if(isNaN(lat)||isNaN(lon)){ tideResult.textContent='Inserisci latitudine e longitudine, oppure premi “Trova coordinate zona”.'; return; }
    tideResult.textContent='Caricamento maree reali...';
    const url=`https://www.worldtides.info/api/v3?heights&extremes&localtime&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&days=${encodeURIComponent(days)}&key=${encodeURIComponent(key)}`;
    const r=await fetch(url);
    const j=await r.json();
    if(!r.ok || j.error) throw new Error(j.error || 'Errore WorldTides');
    const extremes=(j.extremes||[]).slice(0,10).map(x=>`<li><b>${x.type==='High'?'Alta':'Bassa'} marea</b> - ${x.date} - ${Number(x.height).toFixed(2)} m</li>`).join('');
    const heights=(j.heights||[]).filter((_,i)=>i%4===0).slice(0,12).map(x=>`<li>${x.date}: <b>${Number(x.height).toFixed(2)} m</b></li>`).join('');
    tideResult.innerHTML=`<b>Maree per coordinate ${lat.toFixed(5)}, ${lon.toFixed(5)}</b><br><br><b>Estremi:</b><ul>${extremes||'<li>Nessun estremo disponibile</li>'}</ul><b>Altezze indicative:</b><ul>${heights||'<li>Nessuna altezza disponibile</li>'}</ul>`;
  }catch(e){ tideResult.textContent='Errore maree: '+e.message; }
}
loadSavedWorldTidesKey();

// V7 - MENU A TENDINA E FILTRO ZONE MAREE
const tideZones = [
  {name:'Italia - Venezia / Laguna Veneta', lat:45.4408, lon:12.3155, tags:'italia adriatico veneto venezia laguna'},
  {name:'Italia - Chioggia', lat:45.2186, lon:12.2777, tags:'italia adriatico veneto chioggia'},
  {name:'Italia - Ravenna / Marina di Ravenna', lat:44.4949, lon:12.2825, tags:'italia adriatico emilia romagna ravenna'},
  {name:'Italia - Rimini', lat:44.0678, lon:12.5695, tags:'italia adriatico rimini'},
  {name:'Italia - Ancona', lat:43.6158, lon:13.5189, tags:'italia adriatico marche ancona'},
  {name:'Italia - Bari', lat:41.1171, lon:16.8719, tags:'italia adriatico puglia bari'},
  {name:'Italia - Brindisi', lat:40.6327, lon:17.9418, tags:'italia adriatico puglia brindisi'},
  {name:'Italia - Trieste', lat:45.6495, lon:13.7768, tags:'italia adriatico friuli trieste'},
  {name:'Italia - Genova', lat:44.4056, lon:8.9463, tags:'italia ligure genova tirreno'},
  {name:'Italia - La Spezia', lat:44.1025, lon:9.8241, tags:'italia ligure la spezia'},
  {name:'Italia - Livorno', lat:43.5485, lon:10.3106, tags:'italia tirreno toscana livorno'},
  {name:'Italia - Civitavecchia', lat:42.0924, lon:11.7954, tags:'italia tirreno lazio civitavecchia'},
  {name:'Italia - Napoli', lat:40.8518, lon:14.2681, tags:'italia tirreno campania napoli'},
  {name:'Italia - Palermo', lat:38.1157, lon:13.3615, tags:'italia sicilia palermo'},
  {name:'Italia - Catania', lat:37.5079, lon:15.0830, tags:'italia sicilia catania ionio'},
  {name:'Italia - Cagliari', lat:39.2238, lon:9.1217, tags:'italia sardegna cagliari'},
  {name:'Italia - Olbia', lat:40.9236, lon:9.4964, tags:'italia sardegna olbia'},
  {name:'Francia - Marsiglia', lat:43.2965, lon:5.3698, tags:'francia mediterraneo marsiglia'},
  {name:'Francia - Brest', lat:48.3904, lon:-4.4861, tags:'francia atlantico brest'},
  {name:'Spagna - Barcellona', lat:41.3851, lon:2.1734, tags:'spagna mediterraneo barcellona'},
  {name:'Spagna - Valencia', lat:39.4699, lon:-0.3763, tags:'spagna mediterraneo valencia'},
  {name:'Spagna - Cadice', lat:36.5271, lon:-6.2886, tags:'spagna atlantico cadice'},
  {name:'Portogallo - Lisbona', lat:38.7223, lon:-9.1393, tags:'portogallo atlantico lisbona'},
  {name:'Regno Unito - Londra / Tamigi', lat:51.5072, lon:-0.1276, tags:'regno unito londra tamigi'},
  {name:'Paesi Bassi - Amsterdam', lat:52.3676, lon:4.9041, tags:'olanda paesi bassi amsterdam'},
  {name:'Germania - Amburgo', lat:53.5511, lon:9.9937, tags:'germania amburgo elba'},
  {name:'USA - Miami', lat:25.7617, lon:-80.1918, tags:'usa florida miami'},
  {name:'USA - New York', lat:40.7128, lon:-74.0060, tags:'usa new york'},
  {name:'Caraibi - Nassau Bahamas', lat:25.0443, lon:-77.3504, tags:'caraibi bahamas nassau'},
  {name:'Canarie - Las Palmas', lat:28.1235, lon:-15.4363, tags:'canarie spagna las palmas'}
];

function renderTideZones(){
  if(typeof tideZoneSelect==='undefined') return;
  const q=(tideFilter?.value||'').toLowerCase().trim();
  const filtered=tideZones.filter(z=>(z.name+' '+z.tags).toLowerCase().includes(q));
  tideZoneSelect.innerHTML='<option value="">Seleziona una zona</option>'+filtered.map((z,i)=>`<option value="${tideZones.indexOf(z)}">${z.name}</option>`).join('');
  if(!filtered.length) tideZoneSelect.innerHTML='<option value="">Nessuna zona trovata</option>';
}

function applySelectedTideZone(){
  const idx=+tideZoneSelect.value;
  if(isNaN(idx) || !tideZones[idx]){ tideResult.textContent='Seleziona una zona dal menu.'; return; }
  const z=tideZones[idx];
  tidePlace.value=z.name;
  tideLat.value=Number(z.lat).toFixed(6);
  tideLon.value=Number(z.lon).toFixed(6);
  tideResult.innerHTML=`Zona selezionata: <b>${z.name}</b><br>Coordinate inserite: ${tideLat.value}, ${tideLon.value}<br>Ora puoi premere “Calcola maree reali”.`;
}

if(typeof tideFilter!=='undefined'){
  tideFilter.addEventListener('input', renderTideZones);
  tideZoneSelect.addEventListener('change', applySelectedTideZone);
  renderTideZones();
}

// V8 - GESTIONE API KEY WORLDTIDES SELEZIONABILI
const BUILTIN_WORLDTIDES_KEYS = [
  {name:'WorldTides - chiave progetto Roby', key:'b41ac59d-69c5-4d7f-a23f-2c78dc393cf2', builtin:true}
];

function getWorldTidesKeys(){
  let custom=[];
  try{ custom=JSON.parse(localStorage.getItem('customWorldTidesKeys')||'[]'); }catch(e){ custom=[]; }
  return [...BUILTIN_WORLDTIDES_KEYS, ...custom.filter(x=>x && x.name && x.key)];
}
function getDefaultWorldTidesKey(){
  const saved=localStorage.getItem('defaultWorldTidesKey');
  const keys=getWorldTidesKeys();
  if(saved && keys.some(k=>k.key===saved)) return saved;
  return keys[0]?.key || '';
}
function renderApiKeySelects(){
  const keys=getWorldTidesKeys();
  const def=getDefaultWorldTidesKey();
  const options=keys.map(k=>`<option value="${k.key}" ${k.key===def?'selected':''}>${k.name}${k.builtin?' (inserita)':''}</option>`).join('');
  [document.getElementById('worldTidesKeySelect'), document.getElementById('settingsWorldTidesSelect')].forEach(sel=>{
    if(sel) sel.innerHTML=options || '<option value="">Nessuna chiave disponibile</option>';
    if(sel && def) sel.value=def;
  });
}
function selectedWorldTidesKey(){
  const s=document.getElementById('worldTidesKeySelect') || document.getElementById('settingsWorldTidesSelect');
  return (s?.value || getDefaultWorldTidesKey() || '').trim();
}
function saveSelectedDefaultApiKey(){
  const val=(document.getElementById('settingsWorldTidesSelect')?.value || document.getElementById('worldTidesKeySelect')?.value || '').trim();
  if(!val){ apiSettingsResult.textContent='Seleziona una chiave API.'; return; }
  localStorage.setItem('defaultWorldTidesKey', val);
  renderApiKeySelects();
  if(typeof apiSettingsResult!=='undefined') apiSettingsResult.textContent='Chiave WorldTides predefinita salvata su questo dispositivo.';
  if(typeof tideResult!=='undefined') tideResult.textContent='Chiave WorldTides selezionata e salvata.';
}
function addWorldTidesApiKey(){
  const name=(newApiKeyName.value||'WorldTides personale').trim();
  const key=(newWorldTidesKey.value||'').trim();
  if(!key){ apiSettingsResult.textContent='Inserisci una API key.'; return; }
  let custom=[]; try{ custom=JSON.parse(localStorage.getItem('customWorldTidesKeys')||'[]'); }catch(e){ custom=[]; }
  custom=custom.filter(x=>x.key!==key);
  custom.push({name,key,builtin:false});
  localStorage.setItem('customWorldTidesKeys', JSON.stringify(custom));
  localStorage.setItem('defaultWorldTidesKey', key);
  newApiKeyName.value=''; newWorldTidesKey.value='';
  renderApiKeySelects();
  apiSettingsResult.textContent='Nuova chiave aggiunta e impostata come predefinita.';
}
function deleteSelectedApiKey(){
  const key=(settingsWorldTidesSelect.value||'').trim();
  const builtin=BUILTIN_WORLDTIDES_KEYS.some(k=>k.key===key);
  if(builtin){ apiSettingsResult.textContent='La chiave inserita nel progetto non viene eliminata. Puoi aggiungerne una nuova e impostarla come predefinita.'; return; }
  let custom=[]; try{ custom=JSON.parse(localStorage.getItem('customWorldTidesKeys')||'[]'); }catch(e){ custom=[]; }
  custom=custom.filter(x=>x.key!==key);
  localStorage.setItem('customWorldTidesKeys', JSON.stringify(custom));
  localStorage.removeItem('defaultWorldTidesKey');
  renderApiKeySelects();
  apiSettingsResult.textContent='Chiave eliminata.';
}
function openApiSettings(){
  const btn=[...document.querySelectorAll('.tabs button')].find(b=>b.dataset.page==='impostazioni');
  if(btn) btn.click();
}
async function testWorldTidesKey(){
  const out=document.getElementById('apiSettingsResult') || document.getElementById('tideResult');
  try{
    const key=selectedWorldTidesKey();
    if(!key){ out.textContent='Nessuna API key WorldTides disponibile.'; return; }
    out.textContent='Test API WorldTides in corso...';
    const lat=45.4408, lon=12.3155;
    const url=`https://www.worldtides.info/api/v3?heights&lat=${lat}&lon=${lon}&days=1&key=${encodeURIComponent(key)}`;
    const r=await fetch(url); const j=await r.json();
    if(!r.ok || j.error) throw new Error(j.error || 'Chiave non valida o servizio non disponibile');
    out.innerHTML='Test completato: <b>API WorldTides funzionante</b>.';
  }catch(e){ out.textContent='Test non riuscito: '+e.message; }
}

// Sovrascrive il calcolo maree usando la chiave selezionabile V8
async function getTides(){
  try{
    const key=selectedWorldTidesKey();
    const lat=+tideLat.value, lon=+tideLon.value, days=Math.max(1, Math.min(7, +tideDays.value || 2));
    if(!key){ tideResult.textContent='Serve una API key WorldTides. Vai su Impostazioni API e aggiungi/seleziona una chiave.'; return; }
    if(isNaN(lat)||isNaN(lon)){ tideResult.textContent='Inserisci latitudine e longitudine, oppure scegli una zona dal menu.'; return; }
    tideResult.textContent='Caricamento maree reali...';
    const url=`https://www.worldtides.info/api/v3?heights&extremes&localtime&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&days=${encodeURIComponent(days)}&key=${encodeURIComponent(key)}`;
    const r=await fetch(url);
    const j=await r.json();
    if(!r.ok || j.error) throw new Error(j.error || 'Errore WorldTides');
    const extremes=(j.extremes||[]).slice(0,12).map(x=>`<li><b>${x.type==='High'?'Alta':'Bassa'} marea</b> - ${x.date} - ${Number(x.height).toFixed(2)} m</li>`).join('');
    const heights=(j.heights||[]).filter((_,i)=>i%4===0).slice(0,14).map(x=>`<li>${x.date}: <b>${Number(x.height).toFixed(2)} m</b></li>`).join('');
    tideResult.innerHTML=`<b>Maree per coordinate ${lat.toFixed(5)}, ${lon.toFixed(5)}</b><br><br><b>Estremi:</b><ul>${extremes||'<li>Nessun estremo disponibile</li>'}</ul><b>Altezze indicative:</b><ul>${heights||'<li>Nessuna altezza disponibile</li>'}</ul>`;
  }catch(e){ tideResult.textContent='Errore maree: '+e.message; }
}

if(document.getElementById('worldTidesKeySelect')){
  renderApiKeySelects();
  document.getElementById('worldTidesKeySelect').addEventListener('change', ()=>{
    localStorage.setItem('defaultWorldTidesKey', worldTidesKeySelect.value);
    renderApiKeySelects();
  });
  document.getElementById('settingsWorldTidesSelect')?.addEventListener('change', ()=>{
    localStorage.setItem('defaultWorldTidesKey', settingsWorldTidesSelect.value);
    renderApiKeySelects();
  });
}

// V9 - MAREE IN FORMATO GRAFICO + PDF + CONDIVISIONE WHATSAPP
let lastTideReport = null;

function formatTideDate(value){
  try{
    const d = new Date(value);
    if(!isNaN(d)) return d.toLocaleString('it-IT', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'});
  }catch(e){}
  return String(value || '');
}

function tideShortTime(value){
  try{
    const d = new Date(value);
    if(!isNaN(d)) return d.toLocaleTimeString('it-IT', {hour:'2-digit', minute:'2-digit'});
  }catch(e){}
  return String(value || '').slice(11,16) || String(value || '');
}

function drawTideChart(heights, extremes, placeLabel){
  const canvas = document.getElementById('tideChart');
  const info = document.getElementById('tideChartInfo');
  if(!canvas || !heights || !heights.length){
    if(info) info.textContent = 'Grafico maree non disponibile: dati altezza insufficienti.';
    return;
  }
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0,0,w,h);

  const padL = 68, padR = 28, padT = 38, padB = 62;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;
  const vals = heights.map(x => Number(x.height)).filter(v => !isNaN(v));
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(0.1, max - min);
  const yMin = min - span * 0.18;
  const yMax = max + span * 0.18;

  function xPos(i){ return padL + (heights.length === 1 ? 0 : i * plotW / (heights.length - 1)); }
  function yPos(v){ return padT + (yMax - v) * plotH / (yMax - yMin); }

  ctx.strokeStyle = '#d8dde6';
  ctx.lineWidth = 1;
  ctx.font = '13px Arial';
  ctx.fillStyle = '#394150';
  for(let g=0; g<=4; g++){
    const y = padT + g * plotH / 4;
    const val = yMax - g * (yMax-yMin) / 4;
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w-padR, y); ctx.stroke();
    ctx.fillText(val.toFixed(2)+' m', 10, y+4);
  }

  ctx.strokeStyle = '#1f5f99';
  ctx.lineWidth = 4;
  ctx.beginPath();
  heights.forEach((p,i)=>{
    const x = xPos(i), y = yPos(Number(p.height));
    if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();

  ctx.fillStyle = '#1f5f99';
  heights.forEach((p,i)=>{
    if(i % Math.max(1, Math.floor(heights.length/10)) !== 0 && i !== heights.length-1) return;
    const x = xPos(i), y = yPos(Number(p.height));
    ctx.beginPath(); ctx.arc(x,y,4,0,Math.PI*2); ctx.fill();
  });

  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(padL,padT); ctx.lineTo(padL,h-padB); ctx.lineTo(w-padR,h-padB); ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = 'bold 20px Arial';
  ctx.fillText('Grafico maree - ' + (placeLabel || 'zona selezionata'), padL, 26);

  ctx.font = '12px Arial';
  ctx.fillStyle = '#394150';
  const step = Math.max(1, Math.ceil(heights.length / 8));
  heights.forEach((p,i)=>{
    if(i % step !== 0 && i !== heights.length-1) return;
    const x = xPos(i);
    ctx.save();
    ctx.translate(x, h-padB+20);
    ctx.rotate(-Math.PI/5);
    ctx.fillText(tideShortTime(p.date), 0, 0);
    ctx.restore();
  });

  ctx.fillStyle = '#0f172a';
  ctx.font = '13px Arial';
  ctx.fillText('Altezza marea (m)', 12, 20);
  ctx.fillText('Ora', w - 58, h - 18);

  const nextHigh = (extremes || []).find(x => String(x.type).toLowerCase() === 'high');
  const nextLow = (extremes || []).find(x => String(x.type).toLowerCase() === 'low');
  const msg = [
    `Min: ${min.toFixed(2)} m`,
    `Max: ${max.toFixed(2)} m`,
    nextHigh ? `Prossima alta: ${formatTideDate(nextHigh.date)} - ${Number(nextHigh.height).toFixed(2)} m` : '',
    nextLow ? `Prossima bassa: ${formatTideDate(nextLow.date)} - ${Number(nextLow.height).toFixed(2)} m` : ''
  ].filter(Boolean).join('<br>');
  if(info) info.innerHTML = msg;
}

function buildTidePdfBlob(){
  if(!lastTideReport){ alert('Prima calcola le maree reali.'); return null; }
  const jsPDFLib = window.jspdf && window.jspdf.jsPDF;
  if(!jsPDFLib){ alert('Libreria PDF non caricata. Controlla la connessione internet e riprova.'); return null; }
  const doc = new jsPDFLib({orientation:'portrait', unit:'mm', format:'a4'});
  const margin = 14;
  let y = 16;
  doc.setFont('helvetica','bold'); doc.setFontSize(18);
  doc.text('AR Navigation - Report maree', margin, y);
  y += 9;
  doc.setFont('helvetica','normal'); doc.setFontSize(11);
  doc.text(`Zona: ${lastTideReport.placeLabel}`, margin, y); y += 6;
  doc.text(`Coordinate: ${lastTideReport.lat.toFixed(5)}, ${lastTideReport.lon.toFixed(5)}`, margin, y); y += 6;
  doc.text(`Generato: ${new Date().toLocaleString('it-IT')}`, margin, y); y += 8;

  const canvas = document.getElementById('tideChart');
  if(canvas){
    const img = canvas.toDataURL('image/png', 0.95);
    doc.addImage(img, 'PNG', margin, y, 182, 85);
    y += 94;
  }

  doc.setFont('helvetica','bold'); doc.setFontSize(13);
  doc.text('Estremi marea', margin, y); y += 7;
  doc.setFont('helvetica','normal'); doc.setFontSize(10);
  const extremes = (lastTideReport.extremes || []).slice(0,16);
  if(!extremes.length){ doc.text('Nessun estremo disponibile.', margin, y); y += 6; }
  extremes.forEach(x => {
    if(y > 280){ doc.addPage(); y = 16; }
    const tipo = String(x.type).toLowerCase() === 'high' ? 'Alta' : 'Bassa';
    doc.text(`${tipo} marea - ${formatTideDate(x.date)} - ${Number(x.height).toFixed(2)} m`, margin, y);
    y += 6;
  });

  y += 4;
  if(y > 260){ doc.addPage(); y = 16; }
  doc.setFont('helvetica','bold'); doc.setFontSize(13);
  doc.text('Altezze indicative', margin, y); y += 7;
  doc.setFont('helvetica','normal'); doc.setFontSize(10);
  (lastTideReport.heights || []).filter((_,i)=>i%4===0).slice(0,22).forEach(x => {
    if(y > 280){ doc.addPage(); y = 16; }
    doc.text(`${formatTideDate(x.date)} - ${Number(x.height).toFixed(2)} m`, margin, y);
    y += 6;
  });
  return doc.output('blob');
}

function tidePdfFilename(){
  const name = (lastTideReport?.placeLabel || 'maree').replace(/[^a-z0-9]+/gi,'_').replace(/^_+|_+$/g,'').slice(0,40) || 'maree';
  return `AR_Navigation_Maree_${name}.pdf`;
}

function downloadTidePdf(){
  const blob = buildTidePdfBlob();
  if(!blob) return;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = tidePdfFilename();
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

async function shareTidePdfWhatsApp(){
  const blob = buildTidePdfBlob();
  if(!blob) return;
  const file = new File([blob], tidePdfFilename(), {type:'application/pdf'});
  const text = 'AR Navigation - Report maree in PDF';
  try{
    if(navigator.canShare && navigator.canShare({files:[file]}) && navigator.share){
      await navigator.share({title:'AR Navigation - Maree', text, files:[file]});
      return;
    }
  }catch(e){}
  downloadTidePdf();
  const url = 'https://wa.me/?text=' + encodeURIComponent(text + ' - PDF scaricato, allegalo alla chat WhatsApp.');
  window.open(url, '_blank');
}

// V9 sovrascrive getTides: mantiene WorldTides V8, aggiunge grafico e dati per PDF
async function getTides(){
  try{
    const key=selectedWorldTidesKey();
    const lat=+tideLat.value, lon=+tideLon.value, days=Math.max(1, Math.min(7, +tideDays.value || 2));
    if(!key){ tideResult.textContent='Serve una API key WorldTides. Vai su Impostazioni API e aggiungi/seleziona una chiave.'; return; }
    if(isNaN(lat)||isNaN(lon)){ tideResult.textContent='Inserisci latitudine e longitudine, oppure scegli una zona dal menu.'; return; }
    tideResult.textContent='Caricamento maree reali...';
    const url=`https://www.worldtides.info/api/v3?heights&extremes&localtime&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&days=${encodeURIComponent(days)}&key=${encodeURIComponent(key)}`;
    const r=await fetch(url);
    const j=await r.json();
    if(!r.ok || j.error) throw new Error(j.error || 'Errore WorldTides');
    const extremes=(j.extremes||[]);
    const heights=(j.heights||[]);
    const placeLabel=(tidePlace.value || tideZoneSelect?.selectedOptions?.[0]?.text || 'zona selezionata').trim();
    lastTideReport = {lat, lon, days, placeLabel, extremes, heights};
    const extremesHtml=extremes.slice(0,12).map(x=>`<li><b>${x.type==='High'?'Alta':'Bassa'} marea</b> - ${x.date} - ${Number(x.height).toFixed(2)} m</li>`).join('');
    const heightsHtml=heights.filter((_,i)=>i%4===0).slice(0,14).map(x=>`<li>${x.date}: <b>${Number(x.height).toFixed(2)} m</b></li>`).join('');
    tideResult.innerHTML=`<b>Maree per ${placeLabel}</b><br>Coordinate ${lat.toFixed(5)}, ${lon.toFixed(5)}<br><br><b>Estremi:</b><ul>${extremesHtml||'<li>Nessun estremo disponibile</li>'}</ul><b>Altezze indicative:</b><ul>${heightsHtml||'<li>Nessuna altezza disponibile</li>'}</ul>`;
    drawTideChart(heights, extremes, placeLabel);
  }catch(e){ tideResult.textContent='Errore maree: '+e.message; }
}
