// Storage can throw even on reads. Keep changes usable for this page session.
const settings={
 fallback:new Map(),
 get(key){
  if(this.fallback.has(key))return this.fallback.get(key)
  try{return localStorage.getItem(key)}catch{return null}
 },
 set(key,value){
  try{
   localStorage.setItem(key,value)
   this.fallback.delete(key)
   return true
  }catch{
   this.fallback.set(key,value)
   return false
  }
 },
 keys(prefix){
  const keys=new Set(this.fallback.keys())
  try{for(const key of Object.keys(localStorage))keys.add(key)}catch{}
  return [...keys].filter(key=>key.startsWith(prefix))
 },
 remove(key){
  this.fallback.delete(key)
  try{localStorage.removeItem(key)}catch{this.fallback.set(key,null)}
 }
}

// English is the source language. Only display strings pass through this layer.
let hu=settings.get('weatherLanguage')==='hu'
const locale=()=>hu?'hu-HU':'en-GB'
const decimal=v=>hu?String(v).replace('.',','):String(v)
const tr=s=>hu&&Object.hasOwn(hungarian,s)?hungarian[s]:s
// Country codes disambiguate namesakes. Keep catalog names for saved places and exports.
const cityHU={
 'AT:Vienna':'Bécs','CZ:Prague':'Prága','DE:Munich':'München','HR:Zagreb':'Zágráb',
 'PL:Warsaw':'Varsó','PL:Kraków':'Krakkó','RO:Cluj':'Kolozsvár','RO:Bucharest':'Bukarest',
 'RO:Timişoara':'Temesvár','RO:Braşov':'Brassó','RO:Oradea':'Nagyvárad','RO:Satu Mare':'Szatmárnémeti',
 'RO:Târgu Mureş':'Marosvásárhely','RO:Sibiu':'Nagyszeben','RO:Baia Mare':'Nagybánya',
 'SK:Bratislava':'Pozsony','SK:Košice':'Kassa','SK:Prešov':'Eperjes','SK:Žilina':'Zsolna',
 'SK:Banská Bystrica':'Besztercebánya','SK:Nové Zámky':'Érsekújvár','SK:Komárno':'Révkomárom',
 'RS:Belgrade':'Belgrád','RS:Novi Sad':'Újvidék','RS:Subotica':'Szabadka','HR:Osijek':'Eszék',
 'UA:Kyiv':'Kijev','UA:Uzhhorod':'Ungvár','UA:Mukachevo':'Munkács',
 'FR:Paris':'Párizs','IT:Rome':'Róma','IT:Milan':'Milánó','IT:Venice':'Velence','IT:Naples':'Nápoly',
 'GR:Athens':'Athén','RU:Moscow':'Moszkva','BE:Brussels':'Brüsszel','PT:Lisbon':'Lisszabon',
 'DK:Copenhagen':'Koppenhága','BG:Sofia':'Szófia','TR:Istanbul':'Isztambul','EG:Cairo':'Kairó',
 'JP:Tokyo':'Tokió','CN:Beijing':'Peking','CN:Shanghai':'Sanghaj','KR:Seoul':'Szöul',
 'MX:Mexico City':'Mexikóváros','ZA:Cape Town':'Fokváros'
}
function placeName([name,,,,cc]){
 if(!hu)return name
 const near=name.startsWith('Near '),base=near?name.slice(5):name
 return (cityHU[cc+':'+base]||base)+(near?' környéke':'')
}
const hungarian={
 'Save 15 daily maps offline':'A 15 napi térkép mentése offline használatra',
 'Member':'Tag','Median':'Medián','Members ≥':'Tagok ≥','Member readings':'A tagok értékei',
 'Previous interval':'Előző időszak','Next interval':'Következő időszak','Retry':'Újra',
 'Language':'Nyelv','View':'Nézet','Globe':'Földgömb','Region':'Térkép','Forecast':'Előrejelzés',
 'Loading forecast…':'Az előrejelzés betöltése…','About this forecast':'Az előrejelzésről',
 'Appearance':'Megjelenés','Auto':'Automatikus','System':'Rendszer','Light':'Világos','Dark':'Sötét',
 'Forecast navigator':'Időpontválasztó','Date':'Dátum','Low':'Min.','High':'Max.','High °C':'Max. °C',
 'Six-hourly temperature in °C, grouped by UTC day':'Hőmérséklet hatóránként, °C-ban, UTC szerinti napokra bontva',
 'Daily':'Napi','Map time (UTC)':'Térkép időpontja (UTC)','00 UTC next day':'Másnap 00 UTC',
 'Now':'Most','Previous forecast day':'Előző nap','Next forecast day':'Következő nap','Previous day':'Előző nap','Next day':'Következő nap',
 'Play forecast':'Előrejelzés lejátszása','Pause forecast':'Lejátszás szüneteltetése',
 'Nearest six-hour forecast (T)':'Ugrás a mostani időhöz legközelebbi előrejelzésre (T)',
 'Forecast maps':'Előrejelzési térképek','Forecast map':'Előrejelzési térkép','Map area':'Térképkivágás',
 'Drag to rotate the globe, select a location or use the arrow keys':'Húzással vagy a nyílbillentyűkkel forgathatod a földgömböt. Kattintással választhatsz helyet.',
 'Local view':'Környék','Custom view':'Egyéni nézet','Central Europe':'Közép-Európa','Europe':'Európa','World':'Világ',
 '44–54° N · 8–26° E':'44–54° É · 8–26° K','32–72° N · 26° W–55° E':'32–72° É · 26° Ny–55° K','90° S–90° N · 180° W–180° E':'90° D–90° É · 180° Ny–180° K',
 'Freezing contour · 2 m temperature':'A 0 °C-os izoterma 2 méteres magasságban','Flow':'Áramlás','Cities':'Városok',
 'Expand map':'Térkép kibontása','Restore map':'Eredeti térképméret','Recenter map':'Vissza a kijelölt helyhez','Zoom in':'Nagyítás','Zoom out':'Kicsinyítés',
 'Toggle 10 metre wind flow':'A 10 méteres szél áramvonalainak be- és kikapcsolása','Center globe':'Földgömb középre igazítása',
 'Center globe on selected station':'A kijelölt hely középre igazítása','Zoom to regional map':'Megnyitás a térképen',
 'Regional map width':'A térkép szélessége','Drag to resize · Double-click to reset':'Húzással méretezheted át, dupla kattintással állíthatod vissza.',
 'Location forecast':'Helyi előrejelzés','Choose location':'Hely kiválasztása','Select map variable':'Térképréteg kiválasztása',
 'Temperature':'Hőmérséklet','Precipitation':'Csapadék','Wind':'Szél','Cloud':'Felhőzet','Cloud cover':'Felhőzet','Snowfall':'Havazás','Depth':'Hóvastagság','Snow depth':'Hóvastagság',
 'Six-hour readings':'Hatórás bontás','Change forecast location':'Másik hely kiválasztása',
 'UTC day and selected forecast sample':'A kiválasztott nap és időpont UTC szerint','UTC sample ending at':'Előrejelzési időpont (UTC)',
 'Temperature (°C)':'Hőmérséklet (°C)','Precipitation (mm / 6 h)':'Csapadék (mm / 6 óra)','Show snow chart':'Hóadatok megjelenítése','Snow':'Hó',
 'Est. depth (cm)':'Becsült hóvastagság (cm)','Est. snowfall (cm / 6 h)':'Friss hó (cm / 6 óra)','Six-hour forecast sample':'Hatórás előrejelzési időpont',
 'Daylight':'Nappal','Daily wind at 12 UTC':'Szél naponta 12 UTC-kor','Daily ranges':'Napi összesítő','Download CSV':'CSV letöltése','Daily forecasts':'Napi előrejelzések',
 'Conditions':'Égkép','Temperature range':'Hőmérsékleti tartomány','Precip.':'Csapadék','Pressure':'Légnyomás',
 'Local times relative to the selected UTC date. Precipitation, snowfall and solar energy cover the preceding six hours. Snow depths are estimates.':'Az időpontok helyi idő szerint értendők. A napeltolódás a kiválasztott UTC-dátumhoz viszonyít. A csapadék, a friss hó és a besugárzás az előző hat órára vonatkozik. A hóvastagság becsült érték.',
 'PM2.5 and PM10 in µg/m³.':'A PM2,5 és a PM10 koncentrációja µg/m³-ben.',
 'Point temperatures use an estimated change of 0.65 °C per 100 m of elevation. Cold air pooling in valleys can reverse this pattern.':'A helyi hőmérséklet becsléséhez 100 méterenként 0,65 °C-os változással számolunk. A völgyekben összegyűlő hideg levegő megfordíthatja ezt az összefüggést.',
 'Forecast for the village. Slope temperatures can differ, especially during valley inversions.':'Az előrejelzés a településre vonatkozik. A sípályák hőmérséklete eltérhet, különösen völgyi inverzió idején.',
 'Weather Lab is an experimental weather dashboard. Regular updates are not guaranteed. Always consult forecasts reviewed by meteorologists and follow':'A Weather Lab egy kísérleti időjárási dashboard, aminek rendszeres frissítése nem garantált. Mindig meteorológusok által ellenőrzött előrejelzésekből tájékozódj, és kövesd a',
 'HungaroMet’s official weather warnings':'HungaroMet hivatalos veszélyjelzéseit',
 'Close':'Bezárás',
 'City, ski resort or coordinates':'Település, síterep vagy koordináták','Use my location':'Saját helyzetem','Save favorite':'Kedvencekhez adás','Remove favorite':'Törlés a kedvencekből',
 'Any point from 44–54° N, 8–26° E, plus major cities worldwide. Exact GPS coordinates stay on this device.':'A 44–54° északi szélesség és a 8–26° keleti hosszúság közötti terület bármely pontját, illetve a világ nagyvárosait választhatod. A pontos GPS-koordináták a készülékeden maradnak.',
 'Hungary':'Magyarország','All resorts':'Összes síterep','Germany':'Németország','Italy':'Olaszország','Norway':'Norvégia','Sweden':'Svédország','Slovakia':'Szlovákia','Romania':'Románia','Ski resorts':'Síterepek','Austria':'Ausztria','Switzerland':'Svájc',
 'Data sources':'Adatforrások','and':'és','adapted under':'felhasználásával, a','· Natural Earth boundaries':'licenc alapján · Országhatárok: Natural Earth',
 'Reading the forecast':'Az előrejelzés értelmezése','Environmental data':'Környezeti adatok',
 'Include UV, visibility and air quality':'UV-index, látástávolság és levegőminőség megjelenítése',
 'These forecasts use':'Az adatok forrása az',
 '. If you turn this on, we send Open-Meteo the location of your chosen city or a nearby point. Your exact GPS location stays on this device. Turning this off deletes the saved environmental data.':'. Ha bekapcsolod ezt a funkciót, az Open-Meteo megkapja a kiválasztott település vagy a közeli rácspont koordinátáit. A pontos GPS-helyzeted a készülékeden marad. Kikapcsoláskor a mentett környezeti adatok törlődnek.',
 'Rain':'Eső','Rain and snow':'Eső és hó','Sunny':'Napos',
 'Overcast':'Borult','Cloudy':'Felhős','Partly cloudy':'Közepesen felhős','Clear':'Derült','Calm':'Szélcsend',
 'Daily precipitation':'Napi csapadék','6 h precipitation':'6 órás csapadék','Est. 6 h snowfall':'Friss hó · 6 óra','Est. daily snowfall':'Napi friss hó','Est. snow depth':'Becsült hóvastagság',
 'Humidity':'Páratartalom','Dew point':'Harmatpont','Solar':'Besugárzás','UV index':'UV-index','Visibility':'Látástávolság',
 'Good':'Jó','Fair':'Megfelelő','Moderate':'Mérsékelt','Poor':'Rossz','Very poor':'Nagyon rossz','Extremely poor':'Rendkívül rossz',
 'Sunrise':'Napkelte','Solar noon':'Delelés','Sunset':'Napnyugta','Polar night':'Sarki éjszaka','Midnight sun':'Éjféli nap',
 'Daylight data unavailable for today.':'A mai napra nincsenek napkelte- és napnyugtaadatok.',
 'Depth unavailable':'Nincs hóvastagságadat','Move to sample':'Mutass a térképre','Map estimate':'Térképi becslés',
 'Fresh snow estimate · 100 kg/m³':'Becsült friss hó · 100 kg/m³','Snowpack estimate · 300 kg/m³ · Grey indicates unavailable data':'Becsült hóvastagság · 300 kg/m³ · A szürke adathiányt jelez',
 'Drag to pan · Pinch to zoom':'Húzással mozgathatod, két ujjal nagyíthatod a térképet',
 'Use two fingers to pan or zoom':'Két ujjal mozgathatod vagy nagyíthatod a térképet',
 'Drag to pan · Pinch or use + / − to zoom':'Húzással mozgathatod a térképet. Nagyításhoz használd két ujjad vagy a + és − gombot',
 'Enter latitude, longitude.':'Add meg a szélességet, majd a hosszúságot.',
 'No match. Try a city or Central European coordinates.':'Nincs találat. Próbálkozz településnévvel vagy közép-európai koordinátákkal.',
 'Outside regional coverage. Select the nearest supported city below.':'A megadott pont a részletes térképen kívül esik. Alább kiválaszthatod a legközelebbi elérhető települést.',
 'Saved for this session only.':'A kedvencet csak az oldal bezárásáig sikerült menteni.',
 'Location unavailable. Search instead.':'Nem érhető el a helyzeted. Használd a keresőt.',
 'Finding your location…':'Helymeghatározás…','Location permission denied. Search instead.':'A helymeghatározás nincs engedélyezve. Használd a keresőt.',
 'Location unavailable. Try again or search.':'Nem sikerült meghatározni a helyzeted. Próbáld újra, vagy használd a keresőt.',
 'Forecast unavailable · Reload to retry':'Az előrejelzés nem érhető el · Töltsd újra az oldalt',
 'N':'É','S':'D','W':'Ny','E':'K','+1 day':'+1 nap','−1 day':'−1 nap'
}
const helpHU={
 daily:'Válassz napot a térkép és az idősor frissítéséhez. A minimum és a maximum a nap során hatóránként jelzett négy érték közül a legalacsonyabb és a legmagasabb. A pont a 12 UTC-kor várható hőmérsékletet jelöli. A csapadék és a friss hó az UTC szerinti teljes napra vonatkozik. A többi időjárási adat 12 UTC-re érvényes. A hóadatok becslések. A gondolatjel hiányzó adatot jelöl.',
 "warning": "Kísérleti előrejelzés",
 "safety": "A frissítések késhetnek vagy elmaradhatnak. Ha a biztonságod a tét, ne a Weather Lab alapján dönts. Nézd meg a helyi meteorológiai szolgálat hivatalos veszélyjelzéseit.",
 "warnings": "A HungaroMet veszélyjelzései",
 "models": "Miért van kétféle előrejelzés?",
 "intro": "A Weather Lab az Európai Középtávú Időjárás-előrejelző Központ (ECMWF) két, mesterséges intelligencián alapuló modelljét futtatja. Mindkettő a légkör kiinduló állapotából számítja ki, hogyan alakulhat az időjárás.",
 "single": "Az AIFS Single 2.0 egy lehetséges időjárási forgatókönyvet számít ki. Az első három oldalon ezt láthatod az egész Földre, egy térségre vagy egyetlen településre.",
 "ens": "Az AIFS ENS 2.0 több lehetséges forgatókönyvet számít ki. Ezeket tagoknak nevezzük. Ha összehasonlítod őket, láthatod, mennyire bizonytalan az előrejelzés. A két modell eltérő időpontból indulhat.",
 "globeTitle": "01 · Földgömb",
 "globe": "Húzással forgathatod a földgömböt. A település nevére koppintva másik várost kereshetsz. Válaszd ki például a hőmérsékletet, a szelet vagy a csapadékot, és nézd meg, hol milyen idő várható.",
 "now": "A Most gomb az aktuális időhöz legközelebbi előrejelzést mutatja. Az esőcsepp azt jelzi, hogy a modell a kijelzett időpontot megelőző hat órában esővel számol. Lehet, hogy éppen nem esik.",
 "regionTitle": "02 · Térkép",
 "region": "Nagyíts rá a környékre, és hasonlítsd össze a közeli településeket a színskála segítségével. A modell egymástól több kilométerre lévő pontokra számol. Az utcádban vagy egy hegyoldalon ettől eltérhet az időjárás.",
 "maps": "Mindkét térképen választhatsz időpontot és napot. Az időpontok világidőben (UTC) értendők. A 00 +1 a következő nap kezdetét jelöli. A csapadék és a friss hó az előző hat órára vonatkozik. A napi nézet a 12 UTC-kor várható időjárást és az egész napi összegeket mutatja. Lejátszáskor a térkép hatóránként, napi nézetben naponta lép tovább.",
 "forecastTitle": "03 · Előrejelzés",
 "forecast": "Válassz napot és időpontot egy település részletes előrejelzéséhez. A grafikon hatóránként mutatja az értékeket. Minden csapadékoszlop az előző hat órára vonatkozik. A 12 UTC-nél látható oszlop például a 6 és 12 UTC közötti csapadékot mutatja.",
 "snow": "A csapadékmennyiségbe az eső mellett a hó olvadásából származó víz is beleszámít. A friss hó vastagsága becslés. A napi legmagasabb és legalacsonyabb hőmérsékletet négy értékből választjuk ki. Közben melegebb vagy hidegebb is lehet.",
 "ensembleTitle": "04 · Ensemble",
 "spread": "Minden pont egy tagot jelöl. A színes sáv a legkisebb és a legnagyobb előre jelzett érték között húzódik. Minél szélesebb a sáv, annál jobban eltérnek a tagok egymástól. A tényleges érték a sávon kívül is lehet.",
 "median": "A hőmérsékleti görbe a mediánt mutatja. Képzeld el, hogy a leghidegebbtől a legmelegebbig sorba rendezed az értékeket. A medián a középső érték, páros számú tag esetén a két középső átlaga.",
 "count": "A csapadékgrafikon alatt válassz egy mennyiséget. Ha 1 mm-t választasz, a 7/10 azt jelenti, hogy tíz tagból hét legalább 1 mm csapadékot jelez arra a hat órára. Ebből önmagában nem következik, hogy 70% az eső esélye.",
 "settingsTitle": "Adatok és beállítások",
 "start": "Az AIFS Single kezdőidőpontja"
}
// Retain original text nodes so switching language preserves icons, links and focus.
const translations=[]
const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT)
while(walker.nextNode()){
 const node=walker.currentNode,source=node.data,key=source.trim()
 const translated=helpHU[node.parentElement.dataset.help]??hungarian[key]
 if(typeof translated==='string')translations.push(()=>node.data=hu?source.replace(key,translated):source)
}
for(const attr of ['aria-label','title','placeholder']){
 for(const el of document.querySelectorAll('['+attr+']')){
  const source=el.getAttribute(attr)
  if(Object.hasOwn(hungarian,source))translations.push(()=>el.setAttribute(attr,tr(source)))
 }
}
function translatePage(){
 document.documentElement.lang=hu?'hu':'en'
 for(const update of translations)update()
 const picker=document.getElementById('language')
 picker.firstChild.textContent=hu?'HU':'EN'
 picker.title=tr('Language')
 for(const b of document.querySelectorAll('[data-language]'))b.setAttribute('aria-pressed',b.dataset.language===document.documentElement.lang)
}
translatePage()
