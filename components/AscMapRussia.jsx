import { useEffect, useMemo, useRef, useState } from "react";

const CLEAN = [
["КАРНО ООО","01/1120",[["Санкт-Петербург",59.94,30.31]]],
["СЕРВИСХОЛОД ООО","02/1120",[["Калининград",54.71,20.45]]],
["Берденников Е.В. ИП","03/1120",[["Архангельск",64.54,40.52]]],
["Демин Г.Е. ИП","04/1120",[["Смоленск",54.78,32.04]]],
["ХолодГарантСервис ООО","05/1120",[["Киров",58.60,49.67],["Сыктывкар",61.67,50.84],["Рязань",54.63,39.74],["Кострома",57.77,40.93]]],
["Фрологин С.И. ИП","07/1120",[["Казань",55.80,49.11]]],
["Фоминых Ю.В. ИП","08/1120",[["Владивосток",43.12,131.89]]],
["Фрост Лайн ООО","10/1120",[["Хабаровск",48.48,135.08]]],
["ОКТЯБРЬ ООО","15/1120",[["Ульяновск",54.32,48.39]]],
["ПрофИнСервис ООО","19/1120",[["Орел",52.97,36.08],["Тула",54.20,37.62],["Калуга",54.52,36.28]]],
["Универсал ООО","24/1120",[["Ярославль",57.63,39.88]]],
["РЕСТОИНЖИНИРИНГ ООО","26/1120",[["Челябинск",55.16,61.44],["Тюмень",57.15,65.53]]],
["Мастер ЗИП ООО","30/1120",[["Тюмень",57.15,65.53],["Тобольск",58.20,68.26],["Ишим",56.11,69.50]]],
["Промышленное холодильное оборудование ООО","32/1120",[["Череповец",59.13,37.92]]],
["Марпромхолод ООО","34/1120",[["Йошкар-Ола",56.63,47.89]]],
["Карелторгтехника ООО","35/1120",[["Петрозаводск",61.78,34.35]]],
["Тарасов К.С. ИП","36/1120",[["Кемерово",55.35,86.09]]],
["Хорева М.Ю. ИП","38/1120",[["Иваново",57.00,40.97]]],
["Версия плюс ООО","39/1120",[["Новосибирск",55.03,82.91]]],
["Связь и компьютерные сети ООО","40/1120",[["Абакан",53.72,91.44],["Красноярск",56.01,92.87]]],
["Оборина Т.А. ИП","44/1120",[["Пермь",58.00,56.23]]],
["Скоблов Р.Ю. ИП","46/1220",[["Калуга",54.52,36.28]]],
["ТАХИКО ООО","47/1220",[["Альметьевск",54.90,52.32]]],
["Аргус-Сервис ООО","52/0121",[["Ижевск",56.85,53.20]]],
["РемТоргХолод ООО","55/0221",[["Москва",55.76,37.62],["Ростов-на-Дону",47.24,39.70],["Краснодар",45.04,38.98],["Саратов",51.53,46.03],["Астрахань",46.35,48.04]]],
["АЛАНТА-СЕРВИС ООО","60/0421",[["Челябинск",55.16,61.44]]],
["ОБЩЕПИТ-СЕРВИС ООО","69/0721",[["Оренбург",51.77,55.10]]],
["ПРОГРЕСС ООО","72/1221",[["Воронеж",51.66,39.20]]],
["МАКСИМУС-ТЕРМОКОНТРОЛЬ ООО","73/1221",[["Чебоксары",56.13,47.25],["Новочебоксарск",56.17,47.47]]],
["Осипова В.П. ИП","75/1221",[["Великий Новгород",58.52,31.28]]],
["КЕРРИЕР-ХОЛОД ООО","80/0422",[["Нижний Новгород",56.30,44.01]]],
["ДЕЛЬТА ПЛЮС СЕРВИС ООО","83/0522",[["Тверь",56.86,35.92]]],
["Марикода Н.А. ИП","84/0622",[["Ессентуки",44.04,42.86]]],
["КРИОТЕК-БАЙКАЛ ООО ПКФ","88/0722",[["Иркутск",52.29,104.30]]],
["РЕГИОН ГАЗ ООО","92/1122",[["Омск",54.99,73.32]]],
["ТЕХНОСФЕРА ООО","93/1222",[["Москва",55.76,37.62]]],
["Бурмантов В.С. ИП","94/0123",[["Тамбов",52.72,41.44]]],
["СЕРВИС-ЮГ-ЦТО ООО","97/3110",[["Краснодар",45.04,38.98],["Майкоп",44.61,40.10]]],
["Тютиков А.Н. ИП","100/1223",[["Вологда",59.22,39.89]]],
["РМК Севергазторг ООО","101/0124",[["Ухта",63.57,53.68]]],
["Бурлакин С.С. ИП","107/0624",[["Тула",54.20,37.62],["Калуга",54.52,36.28]]],
["БИТИС24 ООО","110/0125",[["Барнаул",53.35,83.78]]],
["Чернов Е.В. ИП","113/0125",[["Ставрополь",45.04,41.97]]],
["Расулов ИП","114/0125",[["Сургут",61.25,73.38]]],
["Зарипов М.Р. ИП","118/0425",[["Уфа",54.73,55.96]]],
["АЗИМУТТОРГСЕРВИС ООО","120/0525",[["Екатеринбург",56.84,60.61]]],
["Ильин ИП","121/0925",[["Сыктывкар",61.67,50.84]]],
["Балашов Д.О. ИП","122/1025",[["Москва",55.76,37.62]]],
["Летунов О.В. ИП","123/1125",[["Симферополь",44.96,34.11]]],
["СЕРВИС ХОЛОД ООО","124/1225",[["Махачкала",42.98,47.50]]],
["Васюченко ИП","125/0126",[["Новокузнецк",53.75,87.11]]],
["Лагоша А.С. ИП","126/0126",[["Белгород",50.60,36.59]]],
["Профсервис Алтай ООО","127/0226",[["Барнаул",53.35,83.78]]],
["Лукин А. ИП","128/0226",[["Москва",55.76,37.62]]],
["Фоменко К. ИП","129/0326",[["Сочи",43.60,39.73]]],
["БТХ Сервис","130/0426",[["Минск",53.90,27.56]]],
["Усенкова ИП","131/0426",[["Нижний Тагил",57.91,59.97]]],
["Иренго Инжиниринг ООО","132/0426",[["Самара",53.20,50.10]]],
["Оленев ИП","133/0626",[["Волгоград",48.71,44.51]]],
["СЦ Трапеза ООО","134/0626",[["Москва",55.76,37.62]]],
["ТЕХСНАБ ООО","135/0626",[["Москва",55.76,37.62]]],
["Щепнов Никита ИП","136/0826",[["Астрахань",46.35,48.04]]],
["Новоком ООО","138/1026",[["Новороссийск",44.72,37.77],["Сочи",43.60,39.73]]],
["Каменев Н.Г. ИП","139/1026",[["Курск",51.73,36.19]]],
["Чурсанова Ю.Е. ИП","140/1026",[["Воронеж",51.66,39.20],["Старый Оскол",51.30,37.84]]]
];
const DEALER = ["Калининград","Киров","Сыктывкар","Рязань","Кострома","Владивосток","Хабаровск","Ульяновск","Ярославль","Тюмень","Тобольск","Ишим","Череповец","Вологда","Йошкар-Ола","Москва","Ростов-на-Дону","Краснодар","Саратов","Астрахань","Челябинск","Воронеж","Великий Новгород","Тверь","Барнаул","Ставрополь","Уфа","Самара"];
const REG_SUB = ["петербург","калининградск","архангельск","смоленск","кировск","рязанск","костромск","татарстан","приморск","хабаровск","ульяновск","орловск","тульск","калужск","ярославск","челябинск","тюменск","вологодск","марий эл","карели","кемеровск","ивановск","новосибирск","хакас","красноярск","пермск","удмурт","москва","ростовск","краснодар","саратовск","астраханск","оренбургск","воронежск","чуваш","новгородск","нижегородск","тверск","ставропол","иркутск","тамбовск","адыге","ханты","башкорт","свердловск","крым","дагестан","белгородск","курск","алтайск","волгоградск","самарск","коми","беларусь"];
const REG_EXACT = ["омская область","омская обл.","омск"];
const DLR_SUB = ["калининградск","кировск","коми","рязанск","костромск","приморск","хабаровск","ульяновск","ярославск","тюменск","вологодск","марий эл","москва","ростовск","краснодар","саратовск","астраханск","челябинск","воронежск","новгородск","тверск","алтайск","ставропол","башкорт","самарск"];

function loadLeaflet() {
  if (typeof window === "undefined") return Promise.reject(new Error("Карта доступна только в браузере"));
  if (window.L) return Promise.resolve(window.L);
  if (window.__polairLeafletPromise) return window.__polairLeafletPromise;
  window.__polairLeafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-polair-leaflet]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.dataset.polairLeaflet = "true";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.onload = () => window.L ? resolve(window.L) : reject(new Error("Не удалось загрузить Leaflet"));
    script.onerror = () => reject(new Error("Не удалось загрузить библиотеку карты"));
    document.body.appendChild(script);
  });
  return window.__polairLeafletPromise;
}

const normalize = value => (value || "").toLowerCase().replace(/ё/g, "е").replace(/[^a-zа-я\- ]/gi, " ").replace(/\s+/g, " ").trim();

export default function AscMapRussia() {
  const mapElement = useRef(null);
  const mapInstance = useRef(null);
  const [mapError, setMapError] = useState("");
  const [geoReady, setGeoReady] = useState(false);
  const cityData = useMemo(() => {
    const result = new Map();
    CLEAN.forEach(([company, contract, cities]) => cities.forEach(([city, lat, lon]) => {
      if (!result.has(city)) result.set(city, { city, lat, lon, companies: [] });
      result.get(city).companies.push({ company, contract });
    }));
    return [...result.values()].sort((a, b) => a.city.localeCompare(b.city, "ru"));
  }, []);
  const dealerCities = useMemo(() => cityData.filter(x => DEALER.includes(x.city)), [cityData]);
  const cleanCities = useMemo(() => cityData.filter(x => !DEALER.includes(x.city)), [cityData]);

  useEffect(() => {
    let cancelled = false;
    let map;
    let resizeObserver;
    loadLeaflet().then(async L => {
      if (cancelled || !mapElement.current) return;
      map = L.map(mapElement.current, { zoomControl: true, scrollWheelZoom: true, preferCanvas: true, attributionControl: false });
      mapInstance.current = map;
      // Keep the required OpenStreetMap credit, but remove Leaflet's default attribution prefix.
      L.control.attribution({ prefix: false }).addTo(map);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 10,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(map);
      // Markers use a dedicated pane above GeoJSON region polygons.
      map.createPane("ascMarkerPane");
      map.getPane("ascMarkerPane").style.zIndex = 650;
      map.getPane("ascMarkerPane").style.pointerEvents = "auto";
      const blueLayer = L.layerGroup();
      const yellowLayer = L.layerGroup();
      const markerFor = (item, dealer) => {
        const marker = L.circleMarker([item.lat, item.lon], {
          pane: "ascMarkerPane",
          radius: 7, fillColor: dealer ? "#facc15" : "#2563eb",
          color: dealer ? "#173b68" : "#ffffff", weight: 2.5, fillOpacity: 1,
          opacity: 1
        });
        const companies = item.companies.map(x => '<div><b>' + x.company + '</b><br><span>Договор: ' + x.contract + '</span></div>').join('<hr style="border:0;border-top:1px solid #e2e8f0;margin:7px 0">');
        marker.bindPopup('<div class="asc-map-popup"><strong>' + item.city + '</strong><p>' + companies + '</p></div>');
        marker.bindTooltip(item.city, {
          permanent: true, direction: "top", offset: [0, -8],
          className: dealer ? "asc-map-city-label asc-map-city-label-dealer" : "asc-map-city-label",
          opacity: 1
        });
        marker.addTo(dealer ? yellowLayer : blueLayer);
      };
      cleanCities.forEach(item => markerFor(item, false));
      dealerCities.forEach(item => markerFor(item, true));

      try {
        const response = await fetch("https://raw.githubusercontent.com/codeforgermany/click_that_hood/main/public/data/russia.geojson");
        if (!response.ok) throw new Error("Не удалось загрузить границы регионов");
        const gj = await response.json();
        if (cancelled) return;
        gj.features.push({ type: "Feature", properties: { name: "Крым" }, geometry: { type: "Polygon", coordinates: [[
          [33.50,46.15],[33.90,46.10],[34.40,46.18],[35.00,46.10],[35.60,46.15],[36.10,46.15],[36.40,46.10],[36.55,45.90],[36.65,45.60],[36.60,45.35],[36.10,45.35],[35.70,45.35],[35.60,45.10],[35.20,44.90],[34.60,44.80],[34.00,44.50],[33.40,44.40],[32.80,44.70],[32.50,45.10],[32.80,45.40],[33.10,45.70],[33.35,46.05],[33.50,46.15]
        ]] } });
        gj.features.push({ type: "Feature", properties: { name: "Беларусь" }, geometry: { type: "Polygon", coordinates: [[
          [26.60,55.70],[27.60,56.10],[28.70,56.15],[29.60,55.70],[30.90,55.60],[31.40,55.10],[31.60,54.60],[32.70,54.10],[32.70,53.40],[31.80,53.20],[31.80,52.10],[30.90,51.60],[29.60,51.50],[28.60,51.60],[27.60,51.60],[25.80,51.90],[23.90,52.70],[23.50,53.50],[23.50,54.30],[24.80,54.90],[25.80,54.80],[26.60,55.70]
        ]] } });
        const normName = f => normalize(f.properties?.name || f.properties?.region || "");
        const hasAsc = f => REG_EXACT.includes(normName(f)) || REG_SUB.some(x => normName(f).includes(x));
        const hasDealer = f => DLR_SUB.some(x => normName(f).includes(x));
        L.geoJSON(gj, { style: { fillColor: "#ffffff", color: "#d6e0eb", weight: 1, fillOpacity: .92 } }).addTo(map);
        const ascRegions = L.geoJSON(gj, { filter: f => hasAsc(f) && !hasDealer(f), style: { fillColor: "#dbeafe", color: "#3b82f6", weight: 1.2, fillOpacity: .34 } }).addTo(map);
        const dealerRegions = L.geoJSON(gj, { filter: hasDealer, style: { fillColor: "#fef3c7", color: "#d99a16", weight: 1.4, fillOpacity: .38 } }).addTo(map);
        // Add marker groups after polygons so points and labels remain visible.
        blueLayer.addTo(map);
        yellowLayer.addTo(map);
        L.control.layers(null, {
          "АСЦ — города": blueLayer, "АСЦ-дилеры — города": yellowLayer,
          "Регионы с АСЦ": ascRegions, "Регионы с АСЦ-дилерами": dealerRegions
        }, { collapsed: true, position: "topleft" }).addTo(map);
        const points = cityData.map(x => [x.lat, x.lon]);
        map.fitBounds(L.latLngBounds(points).pad(.12));
        setGeoReady(true);
      } catch (error) {
        if (!cancelled) setMapError(error.message || "Не удалось загрузить контуры регионов");
        // City markers must remain visible even when the external region GeoJSON is unavailable.
        blueLayer.addTo(map);
        yellowLayer.addTo(map);
        map.setView([57, 85], 3);
        L.control.layers(null, { "АСЦ — города": blueLayer, "АСЦ-дилеры — города": yellowLayer }).addTo(map);
      }
      resizeObserver = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => map?.invalidateSize()) : null;
      if (resizeObserver && mapElement.current) resizeObserver.observe(mapElement.current);
      setTimeout(() => { if (!cancelled) map.invalidateSize(); }, 250);
    }).catch(error => { if (!cancelled) setMapError(error.message || "Не удалось запустить карту"); });
    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (map) map.remove();
      mapInstance.current = null;
    };
  }, [cityData, cleanCities, dealerCities]);

  const freeRegionsNote = "Свободные регионы рассчитаны по исходной разметке карты.";
  return (
    <section className="asc-map-dashboard space-y-5">
      <div className="asc-map-title flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-5 shadow-sm">
        <div><div className="mb-2 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[.16em] text-blue-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500"/> POLAIR · СЕРВИСНАЯ СЕТЬ</div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-800 sm:text-[27px]">Карта АСЦ по России</h2>
          <p className="mt-1.5 text-sm text-slate-500">География авторизованных сервисных центров и дилеров.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-right"><div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Актуальность данных</div><div className="mt-1 text-sm font-bold text-slate-800">17 декабря 2026</div></div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs font-semibold text-slate-500">Города АСЦ</div><div className="mt-1 text-2xl font-bold tabular-nums text-blue-700">{cityData.length}</div></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs font-semibold text-slate-500">Города АСЦ-дилеров</div><div className="mt-1 text-2xl font-bold tabular-nums text-amber-600">{dealerCities.length}</div></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="text-xs font-semibold text-slate-500">Организации в списке</div><div className="mt-1 text-2xl font-bold tabular-nums text-slate-800">{CLEAN.length}</div></div>
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
          <div ref={mapElement} className="asc-map-canvas" aria-label="Интерактивная карта АСЦ по России"/>
          {mapError && <div className="mx-2 mb-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{mapError}. Точки городов доступны, контуры регионов могут быть недоступны.</div>}
        </div>
        <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div><h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800"><span className="h-2.5 w-2.5 rounded-full bg-blue-600"/> АСЦ — чистый список <span className="ml-auto rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">{cleanCities.length}</span></h3><div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">{cleanCities.map(x=><span key={x.city} className="rounded-full border border-blue-100 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-900">{x.city}</span>)}</div></div>
          <div><h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800"><span className="h-2.5 w-2.5 rounded-full bg-amber-400"/> АСЦ со статусом дилер <span className="ml-auto rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">{dealerCities.length}</span></h3><div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto">{dealerCities.map(x=><span key={x.city} className="rounded-full border border-amber-100 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900">{x.city}</span>)}</div></div>
          <div className="border-t border-slate-100 pt-3"><h3 className="mb-2 text-xs font-bold text-slate-700">Обозначения</h3><div className="space-y-2 text-[11px] text-slate-500"><div className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-600 shadow"/> Синие точки — города АСЦ</div><div className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full border-2 border-blue-900 bg-yellow-400"/> Жёлтые точки — города АСЦ-дилеров</div><div className="flex items-center gap-2"><i className="h-3 w-4 rounded-sm border border-blue-400 bg-blue-100"/> Регион с АСЦ</div><div className="flex items-center gap-2"><i className="h-3 w-4 rounded-sm border border-amber-500 bg-amber-100"/> Регион с АСЦ-дилером</div></div><p className="mt-3 text-[10px] leading-5 text-slate-400">Города дилеров входят и в чистый список АСЦ. Контур Беларуси (Минск) показан приближённо.</p></div>
        </aside>
      </div>
    </section>
  );
}
