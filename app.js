(() => {
  'use strict';

  const API = 'https://opendata.wuerzburg.de/api/explore/v2.1/catalog/datasets/';
  const cv = document.getElementById('c');
  const ctx = cv.getContext('2d', { alpha: false });
  let W = 0, H = 0, DPR = 1;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = Math.random;
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const mouse = { x: -9999, y: -9999 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });

  const $ = (id) => document.getElementById(id);
  const fmt = (v, d = 1) => Number.isFinite(v)
    ? v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d })
    : '–';
  const fmtInt = (v) => Number.isFinite(v) ? Math.round(v).toLocaleString('de-DE') : '–';

  function setRich(id, text) {
    const el = $(id);
    el.replaceChildren();
    String(text).split('\n').forEach((part, i) => {
      if (i) el.append(document.createElement('br'));
      el.append(document.createTextNode(part));
    });
  }
  function setBig(label, value) {
    const key = label + '\n' + value;
    if (key === setBig.cache) return;
    setBig.cache = key;
    const el = $('big');
    el.replaceChildren();
    const s = document.createElement('small');
    s.textContent = label;
    el.append(s, document.createTextNode(value));
  }
  function setStats(kind, label, lines) {
    const sig = kind + '|' + label + '|' + lines.map((line) => line.map((p) => p.t).join('')).join('\n');
    if (sig === setStats.sig) return;
    setStats.sig = sig;
    const el = $('stats');
    el.replaceChildren();
    const chip = document.createElement('span');
    chip.id = 'chip';
    chip.className = kind;
    chip.textContent = label;
    el.append(chip);
    for (const line of lines) {
      el.append(document.createElement('br'));
      for (const part of line) {
        if (part.b) {
          const b = document.createElement('b');
          b.textContent = part.t;
          el.append(b);
        } else {
          el.append(document.createTextNode(part.t));
        }
      }
    }
  }
  const t = (text) => ({ t: text });
  const b = (text) => ({ t: text, b: true });

  function berlinDate(offsetDays) {
    const fmtDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit'
    });
    return fmtDate.format(new Date(Date.now() + offsetDays * 86400000));
  }
  function berlinOffset(date) {
    const s = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Berlin', timeZoneName: 'shortOffset', hour: '2-digit'
    }).format(date);
    const m = s.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    if (!m) return '+01:00';
    return `${m[1]}${m[2].padStart(2, '0')}:${m[3] || '00'}`;
  }
  function berlinHour(iso) {
    const h = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Berlin', hour: '2-digit', hourCycle: 'h23'
    }).format(new Date(iso));
    return Number(h);
  }
  function formatStand(iso) {
    return new Intl.DateTimeFormat('de-DE', {
      timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    }).format(new Date(iso));
  }
  function sane(v, a, b) {
    return typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b;
  }

  async function api(id, params) {
    const url = new URL(`${API}${id}/records`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    let lastErr;
    for (let attempt = 0; attempt < 2; attempt++) {
      const ctl = new AbortController();
      const to = setTimeout(() => ctl.abort(), 12000);
      try {
        const r = await fetch(url, {
          signal: ctl.signal,
          redirect: 'error',
          headers: { accept: 'application/json' }
        });
        if (!r.ok) throw new Error(String(r.status));
        const j = await r.json();
        if (!j || !Array.isArray(j.results)) throw new Error('shape');
        return j.results;
      } catch (err) {
        lastErr = err;
      } finally {
        clearTimeout(to);
      }
    }
    throw lastErr;
  }

  function demoKfz() {
    const years = [];
    for (let y = 2013; y <= 2025; y++) years.push(String(y));
    const v = { benzin: {}, diesel: {}, elektro: {}, gewerb: {}, privat: {}, pkwEw: {}, plak: {} };
    years.forEach((y, i) => {
      const f = i / 12;
      v.benzin[y] = 64 - 16 * f;
      v.diesel[y] = 35 - 2 * f;
      if (i >= 4) v.elektro[y] = 2 + 18 * Math.pow((i - 4) / 8, 1.6);
      v.gewerb[y] = 22 + 12 * f;
      v.privat[y] = 78 - 12 * f;
      v.pkwEw[y] = 400 + 20 * f;
      v.plak[y] = 78 + 16 * f;
    });
    return { mode: 'demo', years, v, byYear: {} };
  }

  const D = {
    weather: {
      mode: 'demo', lines: [], temp: 11.4, wind: 3.2, dir: 250, precip: 0,
      hum: 72, press: 1016, stations: 0, series: [], stand: ''
    },
    bikes: {
      mode: 'demo', lines: [],
      hourly: [2, 1, 1, 1, 2, 5, 14, 34, 52, 31, 22, 24, 30, 28, 26, 32, 45, 58, 40, 22, 12, 8, 5, 3],
      stations: [], today: 0, places: 0
    },
    kfz: demoKfz()
  };
  D.bikes.stations = [
    ['Röntgenring', 9.933, 49.800, 0.72],
    ['Greinberg', 9.961, 49.801, 1],
    ['Heidingsfeld', 9.939, 49.769, 0.45],
    ['Zeller Berg', 9.918, 49.794, 0.55],
    ['Brose', 9.976, 49.799, 0.4],
    ['Bayernstraße', 9.882, 49.788, 0.5]
  ].map(([name, lon, lat, amp]) => ({ name, lon, lat, amp, daily: 0, today: 0 }));

  const WEATHER = [
    { id: 'wetterstation-ludwigkai', name: 'Ludwigkai' },
    { id: 'wetterstation-paradeplatz', name: 'Paradeplatz', series: true },
    { id: 'wetterstation-gerbrunn', name: 'Gerbrunn' },
    { id: 'wetterstation-unterer-markt', name: 'Unterer Markt', pressure: true }
  ];
  const WEATHER_SELECT = 'zeit,temperatur_durchschnitt,windgeschwindigkeit_durchschnitt,windrichtung_vektor_durchschnitt,relative_luftfeuchte_durchschnitt,niederschlagssumme';

  async function loadWeather() {
    const res = await Promise.allSettled(WEATHER.map((st) => api(st.id, {
      select: st.pressure ? `${WEATHER_SELECT},luftdruck_lokal_durchschnitt` : WEATHER_SELECT,
      order_by: 'zeit desc',
      limit: '36'
    })));
    const readings = [];
    let series = [];
    res.forEach((r, ix) => {
      if (r.status !== 'fulfilled' || !r.value.length) return;
      const st = WEATHER[ix];
      let current = null;
      const temps = [];
      for (const rec of r.value) {
        const temp = rec.temperatur_durchschnitt;
        if (!sane(temp, -25, 45)) continue;
        temps.push(temp);
        if (!current) current = rec;
      }
      if (!current) return;
      const wind = sane(current.windgeschwindigkeit_durchschnitt, 0, 40) ? current.windgeschwindigkeit_durchschnitt : null;
      const dir = sane(current.windrichtung_vektor_durchschnitt, 0, 360) ? current.windrichtung_vektor_durchschnitt : null;
      const hum = sane(current.relative_luftfeuchte_durchschnitt, 0, 100) ? current.relative_luftfeuchte_durchschnitt : null;
      const precip = sane(current.niederschlagssumme, 0, 80) ? current.niederschlagssumme : null;
      const press = sane(current.luftdruck_lokal_durchschnitt, 950, 1050) ? current.luftdruck_lokal_durchschnitt : null;
      readings.push({ name: st.name, time: current.zeit, temp: current.temperatur_durchschnitt, wind, dir, hum, precip, press });
      if (st.series) series = temps.slice(0, 36).reverse();
    });
    if (!readings.length) throw new Error('weather');
    const newest = Math.max(...readings.map((r) => Date.parse(r.time)));
    const use = readings.filter((r) => newest - Date.parse(r.time) < 48 * 3600 * 1000);
    const pack = use.length ? use : readings;
    const mean = (key) => {
      const vals = pack.map((r) => r[key]).filter((v) => v != null);
      return vals.length ? vals.reduce((a, c) => a + c, 0) / vals.length : null;
    };
    let sx = 0, sy = 0, nd = 0;
    for (const r of pack) {
      if (r.dir == null) continue;
      const a = r.dir * Math.PI / 180;
      sx += Math.sin(a);
      sy += Math.cos(a);
      nd++;
    }
    const dir = nd ? (Math.atan2(sx, sy) * 180 / Math.PI + 360) % 360 : null;
    const stand = pack.reduce((a, r) => Date.parse(r.time) > Date.parse(a) ? r.time : a, pack[0].time);
    const ageH = (Date.now() - Date.parse(stand)) / 36e5;
    const w = D.weather;
    w.mode = ageH <= 36 ? 'live' : 'stale';
    w.temp = mean('temp');
    w.wind = mean('wind') ?? w.wind;
    w.dir = dir ?? w.dir;
    w.hum = mean('hum') ?? w.hum;
    w.precip = mean('precip') ?? 0;
    w.press = mean('press');
    w.stations = pack.length;
    w.series = series;
    w.stand = stand;
    w.lines = pack.map((r) => `${r.name} · ${fmt(r.temp)} °C · Wind ${r.wind == null ? '–' : fmt(r.wind)} m/s · ${formatStand(r.time)}`);
  }

  async function loadBikes() {
    const today = berlinDate(0);
    const yest = berlinDate(-1);
    const off = berlinOffset(new Date());
    const [placesR, hoursR, ecoR, loraR] = await Promise.allSettled([
      api('fahrradzaehlung-tagesdaten-alle-zaehlstationen', {
        select: 'name,location,dayofyear,count', order_by: 'dayofyear desc', limit: '40'
      }),
      api('fahrrad-zaehlung-daten', {
        select: 'date, sum(counts) as c',
        group_by: 'date',
        where: `date >= '${yest}T00:00:00${off}' and date < '${today}T00:00:00${off}'`,
        order_by: 'date',
        limit: '100'
      }),
      api('fahrrad-zaehlung-daten', {
        select: 'name, sum(counts) as c',
        group_by: 'name',
        where: `date >= '${today}T00:00:00${off}'`,
        limit: '20'
      }),
      api('fahrradzaehlung', {
        select: 'name, sum(total_cnt) as c, max(timestamp) as ts',
        group_by: 'name',
        where: `timestamp >= '${today}T00:00:00${off}'`,
        limit: '10'
      })
    ]);
    if (placesR.status !== 'fulfilled') throw placesR.reason;
    const places = placesR.value;
    const hours = hoursR.status === 'fulfilled' ? hoursR.value : [];
    const ecoToday = ecoR.status === 'fulfilled' ? ecoR.value : [];
    const loraToday = loraR.status === 'fulfilled' ? loraR.value : [];

    const seen = new Map();
    for (const r of places) {
      if (!r.name || seen.has(r.name) || !r.location) continue;
      const lon = Number(r.location.lon), lat = Number(r.location.lat);
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
      seen.set(r.name, { name: r.name, lon, lat, daily: Number(r.count) || 0, day: r.dayofyear, today: 0 });
    }
    const loraNames = new Set();
    let newestPing = 0;
    for (const r of loraToday) {
      if (!r.name) continue;
      loraNames.add(r.name);
      const row = seen.get(r.name);
      if (row) row.today = Number(r.c) || 0;
      if (r.ts) newestPing = Math.max(newestPing, Date.parse(r.ts) || 0);
    }
    for (const r of ecoToday) {
      if (!r.name || loraNames.has(r.name)) continue;
      const row = seen.get(r.name);
      if (row) row.today = Number(r.c) || 0;
    }
    let stations = [...seen.values()].filter((s) => s.daily > 0 || s.today > 0);
    if (!stations.length) throw new Error('bikes');
    const scale = Math.max(...stations.map((s) => s.daily || s.today)) || 1;
    stations.forEach((s) => { s.amp = 0.32 + 0.68 * ((s.daily || s.today) / scale); });
    stations.sort((a, c) => c.amp - a.amp);

    const hourly = new Array(24).fill(0);
    for (const r of hours) {
      const h = berlinHour(r.date);
      if (h >= 0 && h < 24) hourly[h] += Number(r.c) || 0;
    }
    const todaySum = stations.reduce((a, s) => a + s.today, 0);
    const fresh = todaySum > 0 || (newestPing && Date.now() - newestPing < 6 * 3600 * 1000);
    const b = D.bikes;
    b.mode = fresh ? 'live' : 'stale';
    b.stations = stations;
    b.places = stations.length;
    b.today = todaySum;
    if (hourly.some((v) => v > 0)) b.hourly = hourly;
    b.lines = stations.map((s) => `${s.name} · letzter Tag ${fmtInt(s.daily)} · heute ${fmtInt(s.today)}`);
  }

  const THEMES = {
    benzin: 'Benzin-Kfz an allen Kfz in %',
    diesel: 'Diesel-Kfz an allen Kfz in %',
    elektro: 'Elektro-, Hybrid- sowie sonstig betriebene Kfz an allen Kfz in %',
    gewerb: 'Gewerbliche Pkw an allen Pkw in %',
    privat: 'Privat-Pkw an allen Pkw in %',
    pkwEw: 'Pkw je 1.000 Einwohner',
    plak: 'Diesel-Pkw mit grüner Plakette in %'
  };

  async function loadKfz() {
    const rows = await api('kfz', {
      select: 'jahr, thema, avg(wert) as wert',
      group_by: 'jahr, thema',
      where: 'stadtbezirk="Würzburg"',
      limit: '130',
      order_by: 'jahr'
    });
    const byTheme = Object.fromEntries(Object.keys(THEMES).map((k) => [k, {}]));
    const byYear = {};
    const known = new Map(Object.entries(THEMES).map(([k, label]) => [label, k]));
    for (const r of rows) {
      const year = String(r.jahr || '').slice(0, 4);
      const value = Number(r.wert);
      if (!/^\d{4}$/.test(year) || !Number.isFinite(value)) continue;
      const label = String(r.thema || '');
      (byYear[year] = byYear[year] || []).push(`${label.replace(/ in %$/, '')} · ${fmt(value, label.includes('1.000') ? 0 : 1)}`);
      const key = known.get(label);
      if (key) byTheme[key][year] = value;
    }
    const years = Object.keys(byTheme.benzin).sort();
    if (years.length < 2 || !Object.keys(byTheme.diesel).length) throw new Error('kfz');
    Object.assign(D.kfz, { mode: 'portal', years, v: byTheme, byYear });
  }

  function field(x, y, time) {
    return Math.sin(x * 1.7 + time * 0.31) + Math.cos(y * 2.1 - time * 0.23)
      + Math.sin((x + y) * 1.3 + time * 0.17) + 0.6 * Math.sin(x * 4.1 - y * 3.3 + time * 0.4);
  }

  const S1 = (() => {
    let P = [];
    let time = 0;
    return {
      id: 'weather',
      num: '01 / 03',
      title: 'Atem der\nStadt',
      sub: 'Wetterstationen · Klimaerlebnis Würzburg',
      how: 'Jeder Lichtpunkt ist ein Luftteilchen. Die Farbe folgt dem Temperaturdurchschnitt (blau = kalt, orange = warm), Tempo und Richtung folgen dem Wind. Der helle Streifen ist ein stilisierter Main, keine Messlinie. Angezeigt wird die letzte gültige Stunde je Station.',
      lines() { return D.weather.lines; },
      init() {
        const N = reduce ? 1400 : Math.round(clamp(W * H / 420, 1800, 4800));
        P = Array.from({ length: N }, () => ({ x: R() * W, y: R() * H, a: R() }));
        ctx.fillStyle = '#05060a';
        ctx.fillRect(0, 0, W, H);
      },
      river(x) {
        return H * 0.62 + Math.sin(x / W * TAU * 1.15 + 1.2) * H * 0.11 + Math.sin(x / W * TAU * 2.6) * H * 0.025;
      },
      frame(dt) {
        time += dt;
        const w = D.weather;
        const tn = clamp((w.temp + 5) / 40, 0, 1);
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(5,6,10,.075)';
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        const wa = (w.dir - 90) * Math.PI / 180 + Math.PI;
        const spd = 0.7 + clamp(w.wind, 0, 15) * 0.32;
        const rain = clamp(w.precip, 0, 5) / 5;
        const hue0 = (220 + tn * 160) % 360;
        const step = reduce ? 2 : 1;
        for (let i = 0; i < P.length; i += step) {
          const p = P[i];
          const fx = p.x * 0.0017, fy = p.y * 0.0017, e = 0.01;
          let vx = (field(fx, fy + e, time) - field(fx, fy - e, time)) / (2 * e) * 0.11 + Math.cos(wa) * 0.35 + rain * 0.02;
          let vy = -(field(fx + e, fy, time) - field(fx - e, fy, time)) / (2 * e) * 0.11 + Math.sin(wa) * 0.35 + rain * 0.9;
          const nl = Math.hypot(vx, vy) || 1;
          const sc = spd * (0.6 + 0.4 * Math.min(nl, 2));
          vx = vx / nl * sc;
          vy = vy / nl * sc;
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 26000) {
            const f = (1 - d2 / 26000) * 3.2;
            const d = Math.sqrt(d2) || 1;
            vx += dx / d * f;
            vy += dy / d * f;
          }
          p.x += vx;
          p.y += vy;
          if (p.x < 0) p.x += W; else if (p.x > W) p.x -= W;
          if (p.y < 0) p.y += H; else if (p.y > H) p.y -= H;
          if (R() < 0.0015) { p.x = R() * W; p.y = R() * H; }
          const rd = Math.abs(p.y - this.river(p.x));
          const near = Math.exp(-rd * rd / (2 * (H * 0.045) ** 2));
          const h = hue0 + p.a * 40 - near * 30;
          const l = 44 + near * 28 + p.a * 8;
          ctx.fillStyle = `hsla(${h},95%,${l}%,${0.35 + near * 0.55})`;
          ctx.fillRect(p.x, p.y, 1.6 + near * 1.4, 1.6 + near * 1.4);
        }
        ctx.globalCompositeOperation = 'source-over';
        const s = w.series;
        if (s.length > 2) {
          const mn = Math.min(...s), mx = Math.max(...s), rg = (mx - mn) || 1;
          ctx.beginPath();
          s.forEach((v, i) => {
            const x = W * 0.08 + (W * 0.3) * i / (s.length - 1);
            const y = H * 0.9 - 30 - (v - mn) / rg * 50;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          });
          ctx.strokeStyle = 'rgba(238,241,247,.5)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        setBig(w.mode === 'demo' ? 'Temperatur, Demo' : 'Temperatur', `${fmt(w.temp)}°`);
        const kind = w.mode === 'live' ? 'live' : w.mode === 'stale' ? 'stale' : 'demo';
        const label = w.mode === 'live' ? '● LIVE' : w.mode === 'stale' ? '● LETZTE MESSUNG' : '● DEMO-DATEN';
        const lines = [
          [t('Wind '), b(`${fmt(w.wind)}`), t(' m/s · Richtung '), b(`${fmt(w.dir, 0)}°`)],
          w.press == null
            ? [t('Luftfeuchte '), b(`${fmt(w.hum, 0)}`), t(' %')]
            : [t('Luftfeuchte '), b(`${fmt(w.hum, 0)}`), t(' % · Druck '), b(`${fmt(w.press, 0)}`)],
          [t('Niederschlag '), b(fmt(w.precip))]
        ];
        if (w.mode === 'demo') lines.push([t('Portal nicht erreichbar')]);
        else lines.push([t(`Stand ${formatStand(w.stand)} · ${w.stations} Stationen`)]);
        setStats(kind, label, lines);
      }
    };
  })();

  const RAMP = ' .·:-=+*#%@';
  const S2 = (() => {
    let time = 0, cols = 0, rows = 0, cw = 14, ch = 22, grid, glyphs;
    let layoutKey = '';
    let laid = [];
    function buildGlyphs() {
      glyphs = [...RAMP].map((glyph, i) => {
        const c = document.createElement('canvas');
        const k = i / (RAMP.length - 1);
        c.width = Math.max(1, Math.ceil(cw * (DPR || 1)));
        c.height = Math.max(1, Math.ceil(ch * (DPR || 1)));
        const g = c.getContext('2d');
        g.setTransform(DPR || 1, 0, 0, DPR || 1, 0, 0);
        g.font = `500 ${Math.max(8, ch - 3)}px "JetBrains Mono", ui-monospace, monospace`;
        g.textBaseline = 'top';
        g.fillStyle = `hsl(${lerp(200, 330, k)},${lerp(70, 100, k)}%,${lerp(40, 78, k)}%)`;
        if (i) g.fillText(glyph, 0, 0);
        return c;
      });
    }
    function place(list) {
      const geo = list.filter((s) => Number.isFinite(s.lon) && Number.isFinite(s.lat));
      const src = geo.length >= 3 ? geo : list;
      let pts;
      if (geo.length >= 3) {
        const lons = src.map((s) => s.lon), lats = src.map((s) => s.lat);
        const minLon = Math.min(...lons), maxLon = Math.max(...lons);
        const minLat = Math.min(...lats), maxLat = Math.max(...lats);
        const narrow = W < 700;
        const padL = W * (narrow ? 0.08 : 0.2);
        const padR = narrow ? W * 0.08 : Math.max(W * 0.3, 300);
        const padT = H * (narrow ? 0.36 : 0.2);
        const padB = H * (narrow ? 0.3 : 0.24);
        pts = src.map((s) => ({
          ...s,
          x: padL + (s.lon - minLon) / ((maxLon - minLon) || 1) * (W - padL - padR),
          y: padT + (1 - (s.lat - minLat) / ((maxLat - minLat) || 1)) * (H - padT - padB)
        }));
        const min = 48;
        for (let pass = 0; pass < 5; pass++) {
          for (let i = 0; i < pts.length; i++) {
            for (let j = 0; j < i; j++) {
              let dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
              let d2 = dx * dx + dy * dy;
              if (d2 >= min * min) continue;
              if (d2 < 0.01) { dx = Math.cos(i); dy = Math.sin(i); d2 = 1; }
              const d = Math.sqrt(d2), push = (min - d) / 2;
              pts[i].x += dx / d * push; pts[i].y += dy / d * push;
              pts[j].x -= dx / d * push; pts[j].y -= dy / d * push;
            }
          }
        }
      } else {
        const n = src.length;
        pts = src.map((s, i) => ({
          ...s,
          x: W * (0.12 + 0.76 * i / Math.max(n - 1, 1)),
          y: H * (0.5 + 0.22 * Math.sin(i * 1.9 + 0.6))
        }));
      }
      return pts;
    }
    return {
      id: 'bikes',
      num: '02 / 03',
      title: 'Puls der\nRäder',
      sub: 'Fahrradzählung · EcoCounter und LoRaWAN',
      how: 'Jede Zählstelle steht an ihrem Ort in der Stadt. Liegen Zähler eng beieinander, werden sie leicht auseinandergerückt. Die Ringstärke folgt der letzten vollständigen Tageszählung, der Zeitraffer dem gestrigen Tagesgang der EcoCounter.',
      lines() { return D.bikes.lines; },
      init() {
        cw = W < 700 ? 12 : 14;
        ch = W < 700 ? 18 : 22;
        while (Math.ceil(W / cw) * Math.ceil(H / ch) > (reduce ? 1800 : 3800)) { cw += 2; ch += 3; }
        cols = Math.ceil(W / cw);
        rows = Math.ceil(H / ch);
        grid = new Uint8Array(cols * rows);
        buildGlyphs();
        layoutKey = '';
        document.fonts.ready.then(() => { if (scenes[cur] === this) buildGlyphs(); });
      },
      frame(dt) {
        time += dt;
        const bk = D.bikes;
        const day = (6 + time * (reduce ? 0.25 : 0.9)) % 24;
        const h0 = Math.floor(day), h1 = (h0 + 1) % 24, fr = day - h0;
        const hmax = Math.max(...bk.hourly) || 1;
        const hf = lerp(bk.hourly[h0], bk.hourly[h1], fr) / hmax;
        const key = `${W}x${H}|${bk.stations.map((s) => s.name + s.amp.toFixed(3)).join(';')}`;
        if (key !== layoutKey) { laid = place(bk.stations); layoutKey = key; }
        const n = laid.length;
        const maxR = Math.min(W, H) * 0.72;
        ctx.fillStyle = '#05060a';
        ctx.fillRect(0, 0, W, H);
        const L = RAMP.length - 1;
        for (let j = 0; j < rows; j++) {
          const y = j * ch + ch * 0.5;
          for (let i = 0; i < cols; i++) {
            const x = i * cw + cw * 0.5;
            let v = 0;
            for (let k = 0; k < n; k++) {
              const s = laid[k];
              const dx = x - s.x, dy = (y - s.y) * 1.55;
              const d = Math.hypot(dx, dy);
              const per = 3.2 + (k % 5) * 0.37;
              const r = ((time / per) % 1) * maxR * 0.9;
              const e = d - r;
              if (e > -75 && e < 75) v += s.amp * (0.9 + hf) * Math.exp(-e * e / 1800) * (1 - r / (maxR * 0.9)) * 1.35;
              if (d < 110) v += 0.4 * s.amp * (0.65 + hf) * Math.exp(-d / 80);
            }
            const lane = Math.abs(((y / H) * 7 + Math.sin(x / W * 3)) % 1 - 0.5);
            if (lane > 0.46) v += 0.1 * (0.4 + hf) * (0.5 + 0.5 * Math.sin(x * 0.05 - time * 3 + j));
            const mx = x - mouse.x, my = y - mouse.y, md = mx * mx + my * my;
            if (md < 20000) v += (1 - md / 20000) * 0.7;
            const q = v <= 0.04 ? 0 : clamp(Math.floor(Math.sqrt(clamp(v, 0, 1.3) / 1.3) * L + 0.5), 0, L);
            grid[j * cols + i] = q;
          }
        }
        if (glyphs) {
          for (let j = 0; j < rows; j++) {
            for (let i = 0; i < cols; i++) {
              const q = grid[j * cols + i];
              const glyph = q && glyphs[q];
              if (glyph && glyph.width && glyph.height) ctx.drawImage(glyph, i * cw, j * ch, cw, ch);
            }
          }
        }
        const hh = String(h0).padStart(2, '0');
        const mm = String(Math.floor(fr * 60)).padStart(2, '0');
        setBig('Zeitraffer', `${hh}:${mm}`);
        const kind = bk.mode === 'live' ? 'live' : bk.mode === 'stale' ? 'stale' : 'demo';
        const label = bk.mode === 'live' ? '● LIVE' : bk.mode === 'stale' ? '● LETZTE ZÄHLUNG' : '● DEMO-DATEN';
        const lines = [
          [t('Auslastung im Zeitraffer '), b(`${fmt(hf * 100, 0)}`), t(' % vom Peak')],
          [t('Zählstellen '), b(String(n || bk.stations.length))]
        ];
        if (bk.mode === 'demo') lines.push([t('Portal nicht erreichbar')]);
        else lines.push([t('Heute gemeldet '), b(fmtInt(bk.today)), t(' Fahrten')]);
        setStats(kind, label, lines);
      }
    };
  })();

  const S3 = (() => {
    let P = [];
    let time = 0;
    let year = '';
    const C = [
      { k: 'benzin', n: 'Benzin', h: 36 },
      { k: 'diesel', n: 'Diesel', h: 205 },
      { k: 'elektro', n: 'Elektro / Hybrid / Sonstige', h: 140 }
    ];
    const centers = () => {
      const m = Math.min(W, H), cx = W * 0.5, cy = H * 0.47, rr = m * 0.2;
      return [[cx, cy - rr * 0.95], [cx - rr * 1.45, cy + rr * 0.6], [cx + rr * 1.45, cy + rr * 0.6]];
    };
    const vAt = (key, yf) => {
      const K = D.kfz, ys = K.years;
      if (!ys.length) return null;
      const a = clamp(Math.floor(yf), 0, ys.length - 1);
      const b = Math.min(a + 1, ys.length - 1);
      const f = yf - a;
      const g = (i) => K.v[key] && K.v[key][ys[i]];
      let x = g(a), y = g(b);
      if (x == null && y == null) return null;
      if (x == null) x = 0;
      if (y == null) y = 0;
      return lerp(x, y, f);
    };
    return {
      id: 'kfz',
      num: '03 / 03',
      title: 'Motor &\nMensch',
      sub: 'Kraftfahrzeuge · Gesamtstadt Würzburg\n2013 → 2025 im Zeitraffer',
      how: 'Jeder Punkt steht für den Anteil an den Kraftfahrzeugen der Gesamtstadt. Drei Lichtwolken zeigen die Antriebsart, ihre Größe ist der Anteil. Weiß leuchtende Punkte sind der gewerbliche Pkw-Anteil. Die Werte sind die Gesamtstadtzeile, nicht ein Mittel der Bezirke.',
      lines() { return D.kfz.byYear[year] || []; },
      init() {
        const N = reduce ? 1200 : Math.round(clamp(W * H / 460, 1800, 4600));
        P = Array.from({ length: N }, () => ({
          u: R(), w: R(), a: R() * TAU, r: Math.pow(R(), 0.6),
          wv: (0.2 + R() * 0.8) * (R() < 0.5 ? -1 : 1),
          x: R() * W, y: R() * H, z: R()
        }));
        ctx.fillStyle = '#05060a';
        ctx.fillRect(0, 0, W, H);
      },
      frame(dt) {
        time += dt;
        const K = D.kfz, ys = K.years, ny = ys.length, m = Math.min(W, H);
        const span = Math.max(ny - 1, 1);
        const cyc = span + 2.5;
        const yf = clamp((time * (reduce ? 0.12 : 0.42)) % cyc, 0, span);
        year = ys[Math.round(yf)] || '';
        const shown = [vAt('benzin', yf), vAt('diesel', yf), vAt('elektro', yf)].map((v) => (v == null ? 0 : v));
        const vis = shown.map((v) => Math.max(v, 0.35));
        const tot = vis[0] + vis[1] + vis[2];
        const fr = vis.map((v) => v / tot);
        const gw = (vAt('gewerb', yf) || 0) / 100;
        const ce = centers();
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(5,6,10,.17)';
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'lighter';
        for (const p of P) {
          const c = p.u < fr[0] ? 0 : (p.u < fr[0] + fr[1] ? 1 : 2);
          const [cx, cy] = ce[c];
          const R0 = m * 0.04 + m * 0.3 * Math.sqrt(fr[c]);
          const a = p.a + time * p.wv * 0.45 * (1.2 - p.r);
          const rr = R0 * p.r * (1 + 0.08 * Math.sin(time * 1.3 + p.a * 3));
          let tx = cx + Math.cos(a) * rr;
          let ty = cy + Math.sin(a) * rr * 0.66 + Math.sin(a * 2 + time) * rr * 0.12;
          const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
          if (d2 < 22000) {
            const f = (1 - d2 / 22000) * 14, d = Math.sqrt(d2) || 1;
            tx += dx / d * f * 3;
            ty += dy / d * f * 3;
          }
          p.x += (tx - p.x) * 0.05;
          p.y += (ty - p.y) * 0.05;
          const g = 1 - p.r;
          if (p.w < gw) {
            ctx.fillStyle = `hsla(190,100%,${78 + g * 20}%,${0.4 + g * 0.5})`;
            ctx.fillRect(p.x, p.y, 2 + g * 2, 2 + g * 2);
          } else {
            ctx.fillStyle = `hsla(${C[c].h + p.z * 24},95%,${48 + g * 28}%,${0.25 + g * 0.6})`;
            ctx.fillRect(p.x, p.y, 1.5 + g * 1.8, 1.5 + g * 1.8);
          }
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.textAlign = 'center';
        C.forEach((c, i) => {
          const [x, y] = ce[i];
          const R0 = m * 0.04 + m * 0.3 * Math.sqrt(fr[i]);
          const ly = y + R0 * 0.66 + 18;
          ctx.fillStyle = `hsl(${c.h},90%,72%)`;
          ctx.font = '500 15px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillText(`${fmt(shown[i])} %`, x, ly);
          ctx.font = '500 11px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillStyle = 'rgba(238,241,247,.72)';
          ctx.fillText(c.n.toUpperCase(), x, ly + 17);
        });
        const tw = Math.min(W * 0.4, 460), x0 = W / 2 - tw / 2, y0 = H - 118;
        ctx.strokeStyle = 'rgba(238,241,247,.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x0 + tw, y0);
        ctx.stroke();
        ys.forEach((y, i) => {
          const x = x0 + tw * i / span;
          ctx.beginPath();
          ctx.moveTo(x, y0 - 3);
          ctx.lineTo(x, y0 + 3);
          ctx.stroke();
        });
        ctx.fillStyle = '#7cf0ff';
        ctx.beginPath();
        ctx.arc(x0 + tw * yf / span, y0, 4, 0, TAU);
        ctx.fill();
        ctx.textAlign = 'start';
        const pe = vAt('pkwEw', yf), pv = vAt('privat', yf), pl = vAt('plak', yf);
        setBig('Jahr', year);
        const kind = K.mode === 'portal' ? 'live' : 'demo';
        const label = K.mode === 'portal' ? '● GESAMTSTADT' : '● DEMO-DATEN';
        const lines = [];
        if (pe != null) lines.push([t('Pkw je 1.000 Einwohner '), b(fmt(pe, 0))]);
        if (pv != null) lines.push([t('Privat-Pkw '), b(`${fmt(pv)} %`), t(' · gewerblich '), b(`${fmt(gw * 100)} %`)]);
        if (pl != null) lines.push([t('Diesel mit grüner Plakette '), b(`${fmt(pl)} %`)]);
        lines.push([t(K.mode === 'portal' ? 'Zeile „Würzburg“, nicht Bezirksmittel' : 'Portal nicht erreichbar')]);
        setStats(kind, label, lines);
      }
    };
  })();

  const scenes = [S1, S2, S3];
  let cur = 0, last = performance.now(), started = performance.now(), raf = 0;
  const DUR = 32000;
  const nav = $('nav');
  scenes.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.textContent = '0' + (i + 1);
    btn.setAttribute('aria-label', 'Szene ' + (i + 1));
    btn.addEventListener('click', () => go(i));
    nav.appendChild(btn);
  });

  function show() {
    const s = scenes[cur];
    $('num').textContent = s.num;
    setRich('title', s.title);
    setRich('sub', s.sub);
    $('how').textContent = s.how || '';
    $('ticker').replaceChildren();
    setBig.cache = '';
    setStats.sig = '';
    [...nav.children].forEach((btn, i) => btn.setAttribute('aria-current', i === cur ? 'true' : 'false'));
  }
  function go(i) {
    const v = $('veil');
    v.style.opacity = 1;
    setTimeout(() => {
      cur = (i + scenes.length) % scenes.length;
      scenes[cur].init();
      show();
      started = performance.now();
      v.style.opacity = 0;
    }, 500);
  }
  let tk = 0;
  setInterval(() => {
    const arr = scenes[cur].lines ? scenes[cur].lines() : [];
    const el = $('ticker');
    if (!arr.length) {
      if (!el.firstChild) {
        const d = document.createElement('div');
        d.textContent = '— keine Portaldaten empfangen —';
        el.appendChild(d);
      }
      return;
    }
    const d = document.createElement('div');
    d.textContent = String(arr[(tk++) % arr.length]).slice(0, 140);
    el.appendChild(d);
    while (el.children.length > 12) el.removeChild(el.firstChild);
  }, 140);

  addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
  });

  let resizeT = 0;
  function resize() {
    DPR = Math.min(devicePixelRatio || 1, reduce ? 1 : 1.5);
    if (!Number.isFinite(DPR) || DPR <= 0) DPR = 1;
    W = innerWidth;
    H = innerHeight;
    cv.width = Math.round(W * DPR);
    cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#05060a';
    ctx.fillRect(0, 0, W, H);
    if (scenes[cur]) scenes[cur].init();
  }
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(resize, 120);
  });

  let running = true;
  function loop(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    try {
      scenes[cur].frame(dt);
    } catch (err) {
      window.__pulseError = (err && err.stack) || String(err);
      console.error(err);
    }
    const p = (now - started) / DUR;
    $('bar').style.width = (clamp(p, 0, 1) * 100) + '%';
    if (p >= 1 && !go.busy) {
      go.busy = true;
      go(cur + 1);
      setTimeout(() => { go.busy = false; }, 1200);
    }
    raf = requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
      cancelAnimationFrame(raf);
    } else if (!running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  });

  resize();
  show();
  Promise.allSettled([loadWeather(), loadBikes(), loadKfz()]).then((results) => {
    results.forEach((r) => { if (r.status === 'rejected') console.warn('Open-Data', r.reason); });
  });
  requestAnimationFrame((t0) => { last = t0; loop(t0); });
})();
