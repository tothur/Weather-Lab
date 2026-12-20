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
 'Village forecast without elevation correction. Conditions on the slopes may differ.':'Az előrejelzés a településre vonatkozik, magassági korrekció nélkül. A sípályákon eltérő lehet az időjárás.',
 'Weather Lab is an experimental weather dashboard. Regular updates are not guaranteed. Always consult forecasts reviewed by meteorologists and follow':'A Weather Lab egy kísérleti időjárási dashboard, aminek rendszeres frissítése nem garantált. Mindig meteorológusok által ellenőrzött előrejelzésekből tájékozódj, és kövesd a',
 'HungaroMet’s official weather warnings':'HungaroMet hivatalos veszélyjelzéseit',
 'Close':'Bezárás',
 'City, ski resort or coordinates':'Település, síterep vagy koordináták','Use my location':'Saját helyzetem','Save favorite':'Kedvencekhez adás','Remove favorite':'Törlés a kedvencekből',
 'Any point from 44–54° N, 8–26° E, plus major cities worldwide. Exact GPS coordinates stay on this device.':'A 44–54° északi szélesség és a 8–26° keleti hosszúság közötti terület bármely pontját, illetve a világ nagyvárosait választhatod. A pontos GPS-koordináták a készülékeden maradnak.',
 'Ski resorts':'Síterepek','Austria':'Ausztria','Switzerland':'Svájc',
 'ECMWF AIFS Single 2.0 · Local Apple Metal inference':'ECMWF AIFS Single 2.0 · Helyi modellfuttatás Apple Metal használatával',
 'Initialized':'A modellfutás kezdőidőpontja',
 '. One deterministic run. Uncertainty increases with lead time. This experimental forecast is unsuitable for safety decisions.':'. Az előrejelzés egyetlen determinisztikus modellfutáson alapul. Minél távolabbi időpontra szól, annál nagyobb a bizonytalansága. Biztonsági döntéseket ne alapozz erre a kísérleti előrejelzésre.',
 'Data sources':'Adatforrások','and':'és','adapted under':'felhasználásával, a','· Natural Earth boundaries':'licenc alapján · Országhatárok: Natural Earth',
 'Reading the forecast':'Az előrejelzés értelmezése','Environmental data':'Környezeti adatok',
 'Include UV, visibility and air quality':'UV-index, látástávolság és levegőminőség megjelenítése',
 'These forecasts use':'Az adatok forrása az',
 '. When enabled, Open-Meteo receives the selected city coordinates or approximate grid point. Exact GPS stays on this device. Turning this off clears cached environmental readings.':'. Ha bekapcsolod ezt a funkciót, az Open-Meteo megkapja a kiválasztott település vagy a közeli rácspont koordinátáit. A pontos GPS-helyzeted a készülékeden marad. Kikapcsoláskor a mentett környezeti adatok törlődnek.',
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
 ensemble:'Az AIFS ENS 2.0 külön fut. Minden pont egy tagot jelöl. A vonal a hőmérséklet mediánját követi. A színes sáv a tagok legkisebb és legnagyobb értéke közötti tartományt mutatja a hőmérsékletnél időpontonként, a csapadéknál hatórás időszakonként. A csapadék az előző hat óra összege, a hó vízegyenértékével együtt. A küszöbértéket elérő tagok száma a választott mennyiségtől függ. A tagok aránya nem kalibrált valószínűség. A nyílbillentyűkkel léptetheted az időt. A tagok értékei a grafikon alatt érhetők el.',
 layers:'A Felhőzet sorra kattintva összehasonlíthatod az alacsony, a középszintű és a magas felhőzetet. A rétegek átfedhetik egymást. A Jet gomb a 250 hPa-os nyomási szinten legalább 108 km/h-val fújó szeleket mutatja. A térkép színei és a kiválasztott hely adatai továbbra is a kiválasztott felszíni változóra vonatkoznak.',
 daily:'Válassz napot a térkép és az idősor frissítéséhez. A minimum és a maximum a nap során hatóránként jelzett négy érték közül a legalacsonyabb és a legmagasabb. A pont a 12 UTC-kor várható hőmérsékletet jelöli. A csapadék és a friss hó az UTC szerinti teljes napra vonatkozik. A többi időjárási adat 12 UTC-re érvényes. A hóadatok becslések. A gondolatjel hiányzó adatot jelöl.',
 views:'A földgömböt húzással forgathatod. A Térkép nézetben a mutató alatt a környező rácspontokból számított értéket látod. A városok mellett a legközelebbi rácspont adata szerepel. A két nézet hőmérsékleti színskálája eltér. A térképen vagy név alapján is választhatsz helyet. Az Előrejelzés nézetben megtalálod a teljes hatórás idősort, a napkelte és a napnyugta időpontját és a hógrafikont. Itt le is töltheted az adatokat.',
 timeline:'Válassz dátumot, vagy húzd végig a mutatót a hőmérsékleti görbén. Kisebb képernyőn a dátumsort oldalra húzva görgetheted. Az árnyékolt sávok az UTC szerinti nap négy hőmérsékleti értékének tartományát mutatják. Mindkét térkép a készülék órájához legközelebbi hatórás időpontot követi. Kézi léptetés után a Most gombbal vagy a T billentyűvel térhetsz vissza ehhez. Ha napot választasz, a térkép a 12 UTC-kor várható időjárást és a napi összegeket mutatja. A 24 UTC a következő nap 00 UTC-jét jelenti. Az Előrejelzés számlapja a nappal hosszát és időszakát mutatja UTC szerint, felül éjféllel. Válassz a négy időpont közül. A lila sáv színe a felhőzet arányával erősödik 0 és 100% között. A térképrétegek kis grafikonjainak külön skálájuk van. A pont a kiválasztott napot jelöli.',
 wind:'A fehér áramvonalak a 10 méteres magasságban várható szél pillanatnyi irányát mutatják. A mozgás sebességkülönbségeit a jobb láthatóság érdekében mérsékeltük. Az áramvonalakból nem követhető a légrészek későbbi útja. A földgömb ortografikus vetületű, peremén a földrajzi szélesség jelöléseivel.',
 totals:'A Most nézetben a csapadék és a friss hó mennyisége a jelzett időpontot megelőző hat órára vonatkozik. A napi összeg a 06, 12, 18 és a következő napi 00 UTC-kor záruló időszakok összege. A csapadékba a hó vízegyenértéke is beleszámít. A friss hó vastagságát 100 kg/m³, a meglévő hótakaróét 300 kg/m³ sűrűséggel becsüljük. A tényleges sűrűség ettől eltérhet. A szélirány azt jelzi, honnan fúj a szél, a nyilak pedig azt, merre fúj.',
 grids:'Mindkét térkép ugyanazokra az adatokra épül. A globális rács felbontása a hőmérséklet, a szél áramvonalai, a csapadék és a havazás esetében 0,5°, a szélsebesség színezése, a felhőzet és a hóvastagság esetében 1°. Európa felett sűrűbb a rács. Közép-Európában közvetlenül a modell rácspontjaiból interpolálunk. A türkiz vonal ott fut, ahol a számított hőmérséklet 2 méteres magasságban 0 °C. Az előrejelzési grafikon szélnyilai 12 UTC-re vonatkoznak. A napkelte és a napnyugta ideje helyi idő szerint értendő. A lépték a térkép közepén áthaladó szélességi körre érvényes. A csapadékot és a havazást színezés előtt vízegyenértékben interpoláljuk. A térképi becslés eltérhet a város mellett feltüntetett értéktől. A hóvastagság térképén a szürke adathiányt jelent. Az egyes rétegek színskálája minden nap azonos. A karika a kiválasztott hely, a vékony vonal a mutató alatti pont értékét jelöli. A skálán kívüli értékek a megfelelő végpontra kerülnek.',
 gestures:'A térképet a vezérlőgombokkal középre igazíthatod, átméretezheted vagy kibonthatod. Húzással mozgathatod, két ujjal nagyíthatod és kicsinyítheted. Ha a térképen van a fókusz, a nyílbillentyűket, a +, a − és a Home billentyűt is használhatod.'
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
