'use strict';
(() => {
const $ = i => document.getElementById(i);
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const I = {
  rail:'<svg viewBox="0 0 26 26" fill="currentColor" aria-hidden="true"><path d="M7 1h12a4 4 0 0 1 4 4v11a4 4 0 0 1-3 3.900L23 25h-4l-2-4H9l-2 4H3l3-5.100A4 4 0 0 1 3 16V5a4 4 0 0 1 4-4Zm0 4v6h12V5ZM8 14a1.500 1.500 0 1 0 .01 0Zm10 0a1.500 1.500 0 1 0 .01 0Z" fill-rule="evenodd"/></svg>',
  bus:'<svg viewBox="0 0 26 26" fill="currentColor" aria-hidden="true"><path d="M5 2h16a3 3 0 0 1 3 3v15h-2v3h-4v-3H8v3H4v-3H2V5a3 3 0 0 1 3-3Zm0 4v7h16V6ZM6 15.500a1.500 1.500 0 1 0 .01 0Zm14 0a1.500 1.500 0 1 0 .01 0Z" fill-rule="evenodd"/></svg>',
  van:'<svg viewBox="0 0 26 26" fill="currentColor" aria-hidden="true"><path d="M1 6h15l6 6 3 1v7h-3a3 3 0 0 1-6 0h-6a3 3 0 0 1-6 0H1Zm3 3v4h5V9Zm7 0v4h7l-4-4Z" fill-rule="evenodd"/></svg>',
  alt:'<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><circle cx="13" cy="13" r="10.500"/><path d="M13 7v6l4 3"/></svg>',
  taxi:'<svg viewBox="0 0 26 26" fill="currentColor" aria-hidden="true"><path d="M10 2h6v3h3l3 6 2 2v8h-3v3h-4v-3H9v3H5v-3H2v-8l2-2 3-6h3Zm-1 6-1.500 4h11L17 8ZM6.500 15a1.500 1.500 0 1 0 .01 0Zm13 0a1.500 1.500 0 1 0 .01 0Z" fill-rule="evenodd"/></svg>',
  no:'<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l14 14M20 6L6 20"/></svg>',
  unk:'<svg viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" aria-hidden="true"><path d="M8 9a5 5 0 1 1 7 5c-1.500.8-2 1.500-2 3M13 22.500v.01"/></svg>'};
const COLOR = { bus: '#0b57a4', rail: '#1c6e36', flex: '#b34300', ink: '#1d1a1b', grey: '#4c4c4c', plum: '#6d1a3f' };
const CAR_YEN = 253000;

// ---- language: T(Japanese, English)
let lang = 'ja';
const T = (ja, en) => lang === 'en' ? en : ja;
const DAYS = [['月', 'Mon'], ['火', 'Tue'], ['水', 'Wed'], ['木', 'Thu'], ['金', 'Fri'], ['土', 'Sat'], ['日', 'Sun']];
const LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const day = d => DAYS[d][lang === 'en' ? 1 : 0];
const hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const yen = n => T(`${n.toLocaleString('ja-JP')}円`, `¥${n.toLocaleString('en-US')}`);
const both = (ja, en) => lang === 'en' && en ? `${en} ${ja}` : ja; // the sign at the stop is in Japanese
const PLACE = { '地図で選んだ場所': 'Place picked on the map', '高崎市内（高崎駅まで調べます）': 'In Takasaki (checked as far as the station)', '軽井沢町内（軽井沢駅まで調べます）': 'In Karuizawa (checked as far as the station)' };
const placeName = s => lang === 'en' ? s.en || PLACE[s.n] || s.n : s.n;

// ---- the engine
const waiting = new Map(); let calls = 0, broken = null;
let worker = null;
try {
  worker = new Worker('worker.js', { type: 'module' });
  worker.onmessage = e => {
    if (e.data.failed) { broken = e.data.failed; waiting.forEach(w => w.no(Error(broken))); waiting.clear(); return; }
    const w = waiting.get(e.data.id); if (!w) return;
    waiting.delete(e.data.id); e.data.error ? w.no(Error(e.data.error)) : w.yes(e.data.result);
  };
  worker.onerror = e => { broken = e.message || 'worker'; waiting.forEach(w => w.no(Error(broken))); waiting.clear(); };
} catch (e) { broken = String(e); }
const check = trips => new Promise((yes, no) => {
  if (broken) return no(Error(broken));
  const id = ++calls; waiting.set(id, { yes, no });
  worker.postMessage({ id, trips: trips.map(t => ({ d: t.d, o: t.o.p, s: t.s.map(x => ({ p: x.p, a: x.a, b: x.b })) })) });
});

// ---- example week: a fictional person; the results are calculated like anyone else's
const home = { n: '出発地', p: [36.30612, 138.86431] };
const EXAMPLE = [
  { d: 1, o: home, s: [{ n: '碓氷病院', en: 'Usui Hospital', p: [36.3163, 138.85874], a: '10:15', b: '11:45' }, { n: 'ベイシアモール', en: 'Beisia Mall', p: [36.33361, 138.9245], a: '12:40', b: '13:40' }] },
  { d: 2, o: home, s: [{ n: '高崎駅', en: 'Takasaki Station', p: [36.32215, 139.01125], a: '14:00', b: '16:00' }] },
  { d: 3, o: home, s: [{ n: '東横野公民館', en: 'Higashi-Yokono Community Center', p: [36.29785, 138.87927], a: '13:30', b: '15:00' }] },
  { d: 5, o: home, s: [{ n: 'ベイシアモール', en: 'Beisia Mall', p: [36.33361, 138.9245], a: '17:00', b: '18:00' }] },
  { d: 6, o: home, s: [{ n: 'おぎのやドライブイン', en: 'Oginoya Drive-in', p: [36.33497, 138.73926], a: '12:00', b: '13:30' }] }];
const sets = { week: { trips: EXAMPLE, out: null }, mine: { trips: [], out: null } };
let set = 'week', at = 0, legAt = 0;
const cur = () => sets[set];

// ---- sentences
const modes = r => { const m = new Set(r.legs.flatMap(l => l.steps.map(s => s.mode))); m.delete('walk'); return m; };
const NAMES = { flex: ['あんなカー', 'Anna-car'], rail: ['電車', 'train'], bus: ['バス', 'bus'] };
const by = m => { const x = ['flex', 'bus', 'rail'].filter(k => m.has(k)).map(k => NAMES[k][lang === 'en' ? 1 : 0]); return x.length ? x.join(T('と', ' and ')) : null; };
const cap = s => lang === 'en' ? s[0].toUpperCase() + s.slice(1) : s;
const gate = r => T(r.gateways.map(g => g.name).join('・'), r.gateways.map(g => g.en).join(', '));
function look(r) { // card colour, icon, short tag, full answer
  const m = modes(r), w = by(m), need = r.booking ? T('予約制', 'Booking needed') : '';
  if (r.kind === 'hard') return ['no', 'taxi', T('タクシーなら', 'By taxi'), T('バス、電車、あんなカーでは難しい', 'Difficult by bus, train or Anna-car')];
  if (r.kind === 'unknown') return ['unk', 'unk', T('対象範囲外', 'Not covered'), T('対象範囲外の場所が含まれています', 'Includes a place outside the area covered')];
  if (r.kind === 'shift') return ['alt', 'alt', T(`時間変更で${w}`, `${cap(w)} at another time`), r.partial
    ? T(`時間を変えれば、${gate(r)}まで${w}で行けます`, `By ${w} as far as ${gate(r)}, at a different time`) + (need && T('（予約制）', ' (booking needed)'))
    : T(`時間を変えれば、${w}で行けます`, `By ${w}, at a different time`) + (need && T('（予約制）', ' (booking needed)')), need];
  if (r.kind === 'partial') return [r.booking ? 'van' : 'rail', r.booking ? 'van' : 'rail', T(`${gate(r)}まで${w}`, `${cap(w)} to ${gate(r).replace('Station', 'Sta.')}`),
    T(`${gate(r)}まで${w}で行けます`, `By ${w} as far as ${gate(r)}`) + (need && T('（予約制）', ' (booking needed)')), need];
  if (r.kind === 'flex') return ['van', 'van', w, T(`${w}で行けます（予約制）`, `By ${w} (booking needed)`), need];
  if (!w) return ['bus', 'bus', T('歩き', 'On foot'), T('歩いて行けます', 'You can walk')];
  const rail = m.has('rail') && !m.has('bus');
  return [rail ? 'rail' : 'bus', rail ? 'rail' : 'bus', w && cap(w), T(m.size > 1 ? `${w}で行けます` : `すべて${w}で行けます`, m.size > 1 ? `By ${w}` : `All by ${w}`)];
}
const legName = (k, n) => n === 2 || k === 0 ? (k === 0 ? T('行き', 'Going') : T('帰り', 'Return')) : k === n - 1 ? T('帰り', 'Return') : n > 3 ? T(`次へ ${k}`, `Next ${k}`) : T('次へ', 'Next');
function because(trip, why) {
  const n = trip.s.length, going = why.leg < n, to = going ? placeName(trip.s[why.leg]) : T('出発地', 'the start'), out = [];
  const where = why.leg === n ? T('帰り', 'the way back') : why.leg === 0 ? T('行き', 'the way there') : T(`${to}への移動`, `the way to ${to}`);
  if (why.bus === 'not_today' && why.flex === 'not_today') return [T(`${DAYS[trip.d][0]}曜は、利用できるバスとあんなカーがありません。`, `No bus or Anna-car can be used on ${LONG[trip.d]}s.`)];
  if (why.bus === 'no_stop') Object.entries(why.nearest).forEach(([end, s]) => out.push(T(
    `${end === 'from' ? (why.leg ? placeName(trip.s[why.leg - 1]) : '出発地') : to}から300m以内に、バス停と駅がありません（最寄りは${s.name}、${s.m.toLocaleString()}m）。`,
    `No bus stop or station within 300 m of ${end === 'from' ? (why.leg ? placeName(trip.s[why.leg - 1]) : 'the start') : to} (nearest: ${both(s.name, s.en)}, ${s.m.toLocaleString()} m).`)));
  else out.push({
    not_today: () => T(`${where}は、${DAYS[trip.d][0]}曜に走るバスがありません。`, `No bus runs on ${LONG[trip.d]}s for ${where}.`),
    no_route: () => T(`${where}は、乗り換え1回以内で利用できるバスと電車がありません。`, `No bus or train, with one change at most, for ${where}.`),
    first_too_late: () => T(`${where}は、最も早い便の到着が${hm(why.first)}です。`, `For ${where}, the first one arrives at ${hm(why.first)}.`),
    last_gone: () => T(`${where}にバスや電車を利用するには、${hm(why.last)}までに出発する必要があります。`, `For ${where}, you would have to leave by ${hm(why.last)}.`),
    gap: () => T(`${where}の時間帯に、利用できるバスと電車がありません。`, `No bus or train at the right time for ${where}.`) }[why.bus]());
  out.push({
    not_today: () => T('あんなカーは、日曜は運休です。', 'Anna-car does not run on Sundays.'),
    outside: () => '',
    no_stop: () => T('300m以内にあんなカーの乗り場がない場所が含まれます。', 'There is no Anna-car stop within 300 m at both ends either.'),
    two_areas: () => T('あんなカーのエリアをまたぐため、乗り継げません。', 'The two places are in Anna-car areas that do not connect.'),
    hours: () => T('あんなカーの運行時間（8時〜18時）にも合いません。', 'It does not fit Anna-car hours (8:00–18:00) either.') }[why.flex]());
  return out.filter(Boolean);
}
function notes(trip, r) { // paragraphs of plain text
  const p = [], first = x => hm(x[0][0]);
  if (r.kind === 'unknown') p.push(r.outside.includes(trip.s.length)
    ? T('出発地が安中市外です。安中市内の場所を選択してください。', 'The start is outside Annaka. Please choose a place in the city.')
    : T('対象範囲は、安中市内と、高崎駅・軽井沢駅から10km以内です。', 'The area covered is Annaka, and within 10 km of Takasaki or Karuizawa stations.'));
  if (r.why) p.push([...new Set(r.why.flatMap(w => because(trip, w)))].join(T('', ' ')));
  if (r.kind === 'shift') p.push(T(`${first(r.times)}に着く予定に変更すると、往復とも${by(modes(r))}を利用できます。滞在時間は変わりません。`, `If you arrive at ${first(r.times)}, ${by(modes(r))} works both ways. The time you stay is the same.`));
  if (r.other && r.other.flex_at) p.push(T(`あんなカーを利用すると、${first(r.other.flex_at)}に着くこともできます（予約制）。`, `With Anna-car you could arrive at ${first(r.other.flex_at)} (booking needed).`));
  if (r.legs.length) {
    const t = r.times || trip.s.map(s => [mins(s.a), mins(s.b)]), early = t[0][0] - r.legs[0].arrive - (r.gateways.length ? 20 : 0), late = r.legs[r.legs.length - 1].leave - t[t.length - 1][1];
    if (early >= 30) p.push(T(`行きは、予定の${early}分前に到着します。`, `You arrive ${early} minutes early.`));
    if (late >= 30) p.push(T(`帰りは、出発まで${late}分の待ち時間があります。`, `You wait ${late} minutes before leaving for home.`));
  }
  if (r.kind === 'partial' || r.partial) p.push(T(`${gate(r)}から先の経路は含みません。`, `Travel beyond ${gate(r)} is not included.`));
  if (r.far) p.push(T(`${r.far.map(s => `「${s.name}」まで${s.m}m`).join('、')}歩くと、バスと電車だけで行けます。`, `If you can walk ${r.far.map(s => `${s.m} m to ${both(s.name, s.en)}`).join(' and ')}, buses and trains alone would do.`));
  if (r.days && r.days.length && r.kind === 'hard') p.push(T(`${span(r.days, 0)}曜は、同じ時刻で行けます。`, `At the same time you could go on ${span(r.days, 1)}.`));
  return p;
}
function whenFull(trip, r) { // what else would do if the ride cannot be booked
  const p = [], first = x => hm(x[0][0]);
  if (r.kind === 'flex' && r.other) {
    if (r.other.bus) p.push(T(`${first(r.other.bus)}に着く予定に変更すると、予約の要らないバスや電車で行けます。`, `If you arrive at ${first(r.other.bus)} instead, you can go by bus or train without booking.`));
  }
  return p.join(T('', ' '));
}
const span = (ds, en) => { const run = ds.length > 2 && ds[ds.length - 1] - ds[0] === ds.length - 1, name = d => en ? LONG[d] : DAYS[d][0]; return run ? `${name(ds[0])}${en ? ' to ' : '〜'}${name(ds[ds.length - 1])}` : ds.map(name).join(en ? ', ' : '・'); };
const route = s => T(s.route, s.route_en) + (s.sign && s.mode === 'bus' ? T(`（${s.sign}行き）`, ` (for ${s.sign})`) : '');
function steps(trip, r, k) { // the timeline of one leg
  const L = r.legs[k], n = trip.s.length, li = (time, html, small, cls = '', about = '') =>
    `<li class="${cls}"><time>${time}${about ? `<small>${about}</small>` : ''}</time><i></i><div>${html}${small ? `<small>${small}</small>` : ''}</div></li>`;
  const from = k ? placeName(trip.s[k - 1]) : '', to = k < n ? placeName(trip.s[k]) : '';
  const S = L.steps, foot = s => s && s.mode === 'walk' ? T(`徒歩約${s.min}分（直線距離${s.m}m）`, `Walk about ${s.min} min (${s.m} m in a straight line)`) : '';
  const around = T('ごろ', 'about'), until = T('まで', 'by'), flexish = i => S[i] && S[i].mode === 'flex';
  const gone = r.gateways.length, startAt = k && gone && S[0].mode !== 'walk' && S[0].from === r.gateways[0].name;
  let h = '';
  if (!startAt && (!k || S[0].mode === 'walk')) h += li(hm(L.leave), k ? T(`${esc(from)}を出る`, `Leave ${esc(from)}`) : T('出発', 'Leave the start'), foot(S[0]), '', flexish(1) || flexish(0) ? around : '');
  S.forEach((s, i) => {
    if (s.mode === 'walk') return;
    const cls = s.mode === 'flex' ? 'ride van' : s.mode === 'rail' ? 'ride tr' : 'ride', mins = s.arrive - s.depart;
    h += li(hm(s.depart), T(`<b>${esc(s.from)}</b>で乗る`, `<b>${esc(both(s.from, s.from_en))}</b>: board`),
      s.mode === 'flex' ? T(`あんなカー・約${s.low}〜${s.high}分`, `Anna-car · about ${s.low}–${s.high} min`) : esc(route(s)) + T(`・${mins}分`, ` · ${mins} min`), cls, s.mode === 'flex' ? around : '');
    h += li(hm(s.arrive), T(`<b>${esc(s.to)}</b>で降りる`, `<b>${esc(both(s.to, s.to_en))}</b>: get off`), foot(S[i + 1]), '', s.mode === 'flex' ? until : '');
  });
  const last = S[S.length - 1], stopsAtGate = k < n && gone && last.mode !== 'walk' && last.to === r.gateways[r.gateways.length - 1].name;
  if (!stopsAtGate && (k === n || last.mode === 'walk')) h += li(hm(L.arrive), k < n ? T(`${esc(to)}に着く`, `Arrive at ${esc(to)}`) : T('出発地に戻る', 'Back at the start'), '', '', flexish(S.length - 1) || flexish(S.length - 2) ? until : '');
  return h;
}
// Ordinary taxi, upper official fare for the area with Annaka, from March 16, 2026: ¥600 to 1.237 km, then ¥100 each 239 m.
// Distance is the same guess as for driving: 1.3 times the straight line.
const taxiYen = trip => { const p = [trip.o, ...trip.s, trip.o].map(x => x.p); return p.slice(1).reduce((n, b, i) => n + 600 + 100 * Math.ceil(Math.max(0, metres(p[i], b) * 1.3 - 1237) / 239), 0); };
const taxi = trip => `<p class="bk tx">${T(`タクシーの料金は、${trip.s.length > 1 ? '全区間' : '往復'}で約${yen(taxiYen(trip))}が目安です。直線距離の1.3倍を走行距離として計算し、迎車料金や渋滞による加算は含みません。営業日と営業時間は、各社にご確認ください。`, `By taxi, ${trip.s.length > 1 ? 'the whole trip' : 'there and back'} would cost about ${yen(taxiYen(trip))}. The distance is taken as 1.3 times the straight line; pick-up charges and traffic are not included. Please check each company’s days and hours. `)}<a href="https://www.city.annaka.lg.jp/page/1909.html" target="_blank" rel="noopener">${T('タクシー会社の電話番号と利用券（安中市のページ）', 'Taxi companies and vouchers (Annaka City, Japanese)')}</a></p>`;
function headline(n, done) { // what works comes first; nothing is claimed that was not found
  if (!done) return T(['バスやあんなカーだけで', '行ける予定はありませんでした'], ['No trip works ', 'by bus, train or Anna-car alone']);
  if (done === n) return T([n > 1 ? `${n}件とも、` : 'この予定は、', 'バスやあんなカーで', '行けます'], [n > 1 ? `All ${n} trips work ` : 'This trip works ', 'by bus, train or Anna-car']);
  return T([`${n}件のうち${done}件は、`, 'バスやあんなカーで', '行けます'], [`${done} of ${n} trips work `, 'by bus, train or Anna-car']);
}
function rest(results, done) { // the other trips, and what they need
  const count = f => results.filter(f).length, part = r => r.kind === 'partial' || (r.kind === 'shift' && r.partial);
  const moved = count(r => r.kind === 'shift' && !r.partial), some = [[count(part), '駅まで行ける予定', 'as far as a station'], [count(r => r.kind === 'hard'), 'タクシーで行ける予定', 'by taxi'], [count(r => r.kind === 'unknown'), '対象範囲外の予定', 'outside the area covered']].filter(x => x[0]);
  return [moved && T(`${moved}件は、時間を変更した場合です。`, `${moved} of them at a different time.`), some.length && T(`${done ? 'ほかに、' : ''}${some.map(x => `${x[1]}が${x[0]}件`).join('、')}あります。`, `${done ? 'The others: ' : ''}${some.map(x => `${x[0]} ${x[2]}`).join(', ')}.`)].filter(Boolean).join(T('', ' '));
}
function facts(r) {
  const f = [], fare = r.fare;
  let v = (fare.pass ? 500 : fare.bus) + fare.flex + fare.jr, text = v ? yen(v) : '';
  if (fare.pass) text += T(fare.flex || fare.jr ? '（バス1日券を利用）' : '（1日券）', fare.flex || fare.jr ? ' (with a bus day pass)' : ' (day pass)');
  if (fare.unknown) text = text ? text + T('＋不明な運賃', ' + a fare not known') : T('要確認', 'Please check');
  if (v || fare.unknown) f.push([r.gateways && r.gateways.length ? T(`1日の運賃（${gate(r)}まで）`, `Fare for the day (to ${gate(r)})`) : T('1日の運賃', 'Fare for the day'), text]);
  const L = r.legs[legAt], mins = L.arrive - L.leave, flex = L.steps.some(s => s.mode === 'flex');
  f.push([T('移動の時間', 'Travel time'), flex ? T(`最大約${mins}分`, `up to about ${mins} min`) : T(`${mins}分`, `${mins} min`)]);
  f.push([T(r.kind === 'partial' ? '車なら（行き先まで）' : '車なら', r.kind === 'partial' ? 'By car (all the way)' : 'By car'), T(`約${r.drive[legAt]}分`, `about ${r.drive[legAt]} min`)]);
  return f;
}

// ---- maps
const base = id => {
  const m = L.map(id, { scrollWheelZoom: false, zoomControl: false, zoomSnap: .02 }).setView([36.327, 138.84], 12);
  m.attributionControl.setPrefix('<a target="_blank" rel="noopener" href="https://leafletjs.com/">Leaflet</a>');
  m.zoom = L.control.zoom({ position: 'bottomright' }).addTo(m);
  L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '<a target="_blank" rel="noopener" href="https://maps.gsi.go.jp/development/ichiran.html">国土地理院</a> | <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>' }).addTo(m);
  return m;
};
const dot = (g, p, c, small) => L.circleMarker(p, { radius: small ? 9 : 12, color: c, weight: 5, fillColor: small ? '#fff' : c, fillOpacity: 1, interactive: false }).addTo(g);
function labels(map, g, list) { // place each label where it covers no other label and no marker
  const taken = list.map(x => { const p = map.latLngToContainerPoint(x.p); return [p.x - 13, p.y - 13, p.x + 13, p.y + 13]; }), size = map.getSize();
  const hit = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  list.forEach(x => {
    const s = el('span', x.t); s.style.borderColor = x.c; s.style.visibility = 'hidden'; const box = el('div', null, 'lb leaflet-container'); box.style.position = 'absolute'; box.append(s); map.getContainer().append(box);
    const w = s.offsetWidth, h = s.offsetHeight; box.remove(); s.style.visibility = '';
    const c = map.latLngToContainerPoint(x.p); let best = null;
    [[-w / 2, -h - 18], [-w / 2, 18], [20, -h / 2], [-w - 20, -h / 2], [14, -h - 12], [14, 12], [-w - 14, -h - 12], [-w - 14, 12], [-w / 2, -h - 58], [-w / 2, 58]].forEach(([dx, dy], i) => {
      const r = [c.x + dx, c.y + dy, c.x + dx + w, c.y + dy + h];
      const cost = taken.reduce((n, b) => n + hit(r, b), 0) + 6 * (Math.max(0, 4 - r[0]) + Math.max(0, r[2] - size.x + 4)) * h + 6 * (Math.max(0, 4 - r[1]) + Math.max(0, r[3] - size.y + 4)) * w + i;
      if (!best || cost < best.cost) best = { cost, dx, dy, r };
    });
    taken.push(best.r); s.style.left = best.dx + 'px'; s.style.top = best.dy + 'px';
    L.marker(x.p, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'lb', html: s.outerHTML, iconSize: [0, 0] }) }).addTo(g);
  });
}
// ---- what is on the map before anything is chosen: the area that can be checked, and everyday places
const MARK = { // from which zoom, colour, picture, name; earlier kinds win where marks would overlap
  station: [10, '#1c6e36', '<path d="M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3l2 3h-3l-2-3h-4l-2 3H5l2-3a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm0 3v5h10V6Z" fill-rule="evenodd"/>', '駅', 'Station'],
  hospital: [10, '#b3132b', '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>', '病院・医院・歯科', 'Hospital, clinic, dentist'],
  shop: [10, '#8a5300', '<path d="M2 3h4l1 3h15l-3 9H8L5 5H2Zm7 14a2 2 0 1 0 .01 0Zm8 0a2 2 0 1 0 .01 0Z"/>', 'スーパー・食料品', 'Supermarket, food'],
  office: [10, '#3f4a5a', '<path d="M12 2l10 6v2H2V8Zm-8 10h3v6H4Zm6.500 0h3v6h-3Zm6.500 0h3v6h-3ZM2 19h20v3H2Z"/>', '役所', 'Public office'],
  drug: [13, '#7a2a8c', '<path d="M4 4h10v3H4Zm1 4h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Zm3 3v2H6v3h2v2h3v-2h2v-3h-2v-2ZM17 9h5v13h-5Z" fill-rule="evenodd"/>', '薬局・ドラッグストア', 'Pharmacy, drugstore'],
  school: [13, '#00607a', '<path d="M12 3l11 5-11 5L1 8Zm-6 9l6 3 6-3v5c-3 3-9 3-12 0Z"/>', '学校・こども園', 'School, nursery'],
  clinic: [13, '#b3132b', '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z"/>', '病院・医院・歯科', 'Hospital, clinic, dentist'],
  bank: [14, '#5b5b12', '<path d="M4 4h16v3H4Zm0 5h16v3h-6.500v9h-3v-9H4Z"/>', '郵便局・銀行', 'Post office, bank'],
  shop2: [14, '#a06a00', '<path d="M3 4h18l1 6H2Zm1 7h16v10h-6v-6h-4v6H4Z"/>', 'コンビニ', 'Convenience store'],
  store: [14, '#8a3f6d', '<path d="M8 8V7a4 4 0 0 1 8 0v1h4l1 13H3L4 8Zm2 0h4V7a2 2 0 0 0-4 0Z" fill-rule="evenodd"/>', '専門店・生活用品', 'Specialty shops, household goods'],
  bus: [14, COLOR.bus, '', 'バス停', 'Bus stop'],
  flex: [15, COLOR.flex, '', 'あんなカー乗降地点', 'Anna-car stop'] };
const ORDER = Object.keys(MARK);
let rings = null, lines = [], flexStops = [];
const LINE = { '北シャトル線': '#0b57a4', '南ループ線': '#0a8fb5', '松井田安中シャトル線': '#5b46b8', '碓氷線（バス）': '#7f8fa6', 'JR信越線': '#1c6e36' };
const LEGEND = [ // the order people read it in; ORDER is only for marks that overlap
  ['乗り場', 'Stops', ['station', 'bus', 'flex']],
  ['路線', 'Lines', ['JR信越線', '北シャトル線', '南ループ線', '松井田安中シャトル線', '碓氷線（バス）']],
  ['施設', 'Places', ['hospital', 'drug', 'shop', 'shop2', 'store', 'bank', 'office', 'school']]];
const metres = (a, b) => Math.hypot((a[0] - b[0]) * 111195, (a[1] - b[1]) * 111195 * Math.cos(a[0] * Math.PI / 180));
const inRings = p => rings.reduce((n, r) => n + r.reduce((k, a, i) => { const b = r[(i + 1) % r.length]; return k + ((a[0] > p[0]) !== (b[0] > p[0]) && p[1] < a[1] + (p[0] - a[0]) * (b[1] - a[1]) / (b[0] - a[0])); }, 0), 0) % 2 === 1;
const inArea = p => [0, .002, -.002].some(a => [0, .002, -.002].some(b => inRings([p[0] + a, p[1] + b]))); // the engine's EDGE
function reach(p) { // the same rule as the engine: 'in', 'takasaki', 'karuizawa' (as far as the station) or 'out'
  if (!rings || !places || inArea(p) || places.some(x => (x.k === 2 || x.k === 4) && metres(x.p, p) <= 300)) return 'in';
  const [d, n] = [['高崎駅', 'takasaki'], ['軽井沢駅', 'karuizawa']].map(([n, k]) => [metres(places.find(x => x.n === n).p, p), k]).sort((a, b) => a[0] - b[0])[0];
  return d <= 10000 ? n : 'out';
}
const CITY = [[36.27635, 138.64781], [36.41601, 138.95381]]; // corners of the city boundary, so that the first view is right before the data arrives
const cityView = m => m.fitBounds(CITY, { padding: [8, 8], animate: false });
function ground(m, pick) { // pick: what to do when a mark is pressed; without it, marks only show their names
  m.createPane('area').style.zIndex = 300; m.createPane('mark').style.zIndex = pick ? 450 : 350;
  const g = L.layerGroup().addTo(m);
  const area = L.layerGroup().addTo(m);
  m.setMinZoom(10);
  const net = L.layerGroup().addTo(m); let small = null;
  if (pick) { m.createPane('line').style.zIndex = 310; m.createPane('stop').style.zIndex = 320; small = L.canvas({ pane: 'stop' }); }
  const draw = () => {
    if (!rings || !places) return;
    if (!area.getLayers().length) {
      L.polygon([[[30, 130], [30, 146], [43, 146], [43, 130]], ...rings], { pane: 'area', stroke: false, fillColor: '#3a3438', fillOpacity: .34, fillRule: 'evenodd', interactive: false }).addTo(area);
      L.polygon(rings, { pane: 'area', color: COLOR.plum, weight: 3, fill: false, interactive: false }).addTo(area);
    }
    if (pick && !net.getLayers().length) {
      lines.forEach(l => L.polyline(l.line, { pane: 'line', color: LINE[l.name], weight: 4, opacity: 1, dashArray: l.exact ? null : '3 8', interactive: false }).addTo(net));
      flexStops.forEach(p => L.circleMarker(p, { pane: 'stop', renderer: small, stroke: false, fillColor: COLOR.flex, fillOpacity: .8, interactive: false }).addTo(net));
    }
    const near = m.getZoom(); net.eachLayer(l => l.setRadius && l.setRadius(near < 12 ? 1.6 : near < 13 ? 2.2 : near < 15 ? 3.4 : 0));
    g.clearLayers(); const z = m.getZoom(), view = m.getBounds().pad(.1), size = !pick || z < 13 ? 21 : 28, spots = [], names = [], put = [];
    const kind = x => x.mark || (x.k === 2 ? 'bus' : x.k === 1 ? 'flex' : '');
    const list = places.filter(x => !x.hide && x.k !== 3 && kind(x) && z >= MARK[kind(x)][0] && (pick || MARK[kind(x)][2]) && view.contains(x.p)).sort((a, b) => ORDER.indexOf(kind(a)) - ORDER.indexOf(kind(b)));
    for (const x of list) {
      const k = kind(x), [, c, pic] = MARK[k], q = m.latLngToContainerPoint(x.p), s = pic ? size : 14;
      if (spots.some(o => Math.abs(o[0] - q.x) < (o[2] + s) * .36 && Math.abs(o[1] - q.y) < (o[2] + s) * .36)) continue;
      spots.push([q.x, q.y, s]); put.push([x, c, pic, q, s]);
    }
    for (const [x, c, pic, q, s] of put) {
      const n = lang === 'en' && x.en ? both(x.n, x.en) : x.n, w = [...n].reduce((t, ch) => t + (ch < '\u0100' ? 8 : 14), 0) + 6, b = [q.x - w / 2, q.y + s / 2, q.x + w / 2, q.y + s / 2 + 19];
      const show = pick && z >= 15 && pic && !spots.some(o => b[0] < o[0] + o[2] / 2 && b[2] > o[0] - o[2] / 2 && b[1] + 2 < o[1] + o[2] / 2 && b[3] > o[1] - o[2] / 2) && !names.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]); if (show) names.push(b);
      const mk = L.marker(x.p, { pane: 'mark', keyboard: false, title: n, icon: L.divIcon({ className: 'mk' + (pic ? '' : ' dot') + (pick ? '' : ' quiet'), iconSize: [s, s], html: `<i style="background:${c}">${pic ? `<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">${pic}</svg>` : ''}</i>${show ? `<span>${esc(n)}</span>` : ''}` }) }).addTo(g);
      if (pick) mk.on('click', () => pick(x)); else mk.bindTooltip(esc(n), { direction: 'top' });
    }
    const L2 = m.getContainer().parentNode.querySelector('.legend');
    if (L2) {
      const mark = k => { const [from, c, pic, ja, en] = MARK[k], e = el('li', null, (pic ? '' : 'dot') + (z < from && k !== 'flex' ? ' off' : '')); e.innerHTML = `<i style="background:${c}">${pic ? `<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true">${pic}</svg>` : ''}</i>`; e.append(T(ja, en)); return e; };
      const line = n => { const e = el('li', null, 'ln'), i = el('i'); i.style.borderColor = LINE[n]; if (!lines.some(l => l.name === n && l.exact)) i.style.borderTopStyle = 'dashed'; e.append(i, T(n, (lines.find(l => l.name === n) || {}).en)); return e; };
      const group = (name, items) => { const e = el('li', null, 'grp'), u = el('ul'); u.append(...items); e.append(el('b', name), u); return e; };
      L2.replaceChildren(...LEGEND.map(([ja, en, keys]) => group(T(ja, en), keys.map(k => MARK[k] ? mark(k) : line(k)))),
        el('li', T('点線は、駅を直線で結んだものです。', 'Dashed lines join the stations in a straight line.') + (z < 14 ? T('薄い字の場所は、地図を拡大すると出ます。', ' Zoom in to see the faded kinds.') : ''), 'more'));
    }
  };
  m.on('moveend', draw); m.ground = draw; draw();
}
const hint = () => { const tap = matchMedia('(pointer: coarse)').matches; return T(`住所か施設名、または地図を${tap ? 'タップ' : 'クリック'}`, `Address, place, or ${tap ? 'tap' : 'click'} the map`); };
const redraw = () => [m1, m2].forEach(m => m && m.ground && m.ground());
let m1, g1, m2, g2;
function drawMap() {
  const trip = cur().trips[at], r = cur().out.results[at], n = trip.s.length;
  if (!m1) { m1 = base('map'); ground(m1); g1 = L.layerGroup().addTo(m1); }
  m1.invalidateSize({ pan: false }); g1.clearLayers();
  const pts = [], names = [], seen = new Set(), name = (p, t, c) => { const k = p.join(); if (!seen.has(k)) { seen.add(k); names.push({ p, t, c }); } };
  const ends = [trip.o, ...trip.s];
  if (r.legs.length) {
    r.legs.forEach((g, k) => { if (k !== legAt) g.steps.forEach(s => { if (s.mode !== 'walk') L.polyline(s.line, { color: COLOR[s.mode], weight: 5, opacity: .28, interactive: false }).addTo(g1); }); });
    const S = r.legs[legAt].steps;
    S.forEach(s => {
      pts.push(...s.line);
      if (s.mode === 'walk') { L.polyline(s.line, { color: COLOR.ink, weight: 6, dashArray: '1 10', interactive: false }).addTo(g1); return; }
      L.polyline(s.line, { color: '#fff', weight: 14, interactive: false }).addTo(g1);
      L.polyline(s.line, { color: COLOR[s.mode], weight: 9, dashArray: s.mode === 'bus' && s.exact ? null : '16 13', interactive: false }).addTo(g1);
    });
    const rides = S.filter(s => s.mode !== 'walk');
    rides.forEach((s, i) => {
      dot(g1, s.line[0], COLOR[s.mode], 1); dot(g1, s.line[s.line.length - 1], COLOR[s.mode], 1);
      name(s.line[0], (i ? T('乗り換え ', 'Change: ') : T('乗る ', 'Board: ')) + (lang === 'en' && s.from_en || s.from), COLOR[s.mode]);
      if (i === rides.length - 1) name(s.line[s.line.length - 1], T('降りる ', 'Get off: ') + (lang === 'en' && s.to_en || s.to), COLOR[s.mode]);
    });
    const a = ends[legAt], b = ends[(legAt + 1) % ends.length], partial = r.gateways.length > 0;
    [[a, legAt === 0], [b, legAt === n]].forEach(([x, start]) => { if (start || !partial) { dot(g1, x.p, start ? COLOR.ink : COLOR.plum); name(x.p, start ? T('出発地', 'Start') : placeName(x), start ? COLOR.ink : COLOR.plum); pts.push(x.p); } });
  } else ends.forEach((x, i) => { dot(g1, x.p, i ? COLOR.grey : COLOR.ink); name(x.p, i ? placeName(x) : T('出発地', 'Start'), i ? COLOR.grey : COLOR.ink); pts.push(x.p); });
  m1.fitBounds(pts, { padding: [innerWidth < 900 ? 60 : 90, 70], maxZoom: 16, animate: false });
  labels(m1, g1, names);
}

// ---- results
function drawWeek() {
  const { trips, out } = cur(), mine = set === 'mine';
  $('sample').hidden = mine;
  $('ready').hidden = !out;
  if (!out) {
    $('week').replaceChildren(); $('rest').textContent = ''; $('head').className = broken ? '' : 'busy';
    $('head').textContent = broken ? T('計算を開始できませんでした。ページを再読み込みしてください。', 'The calculation could not start. Please reload the page.') : T('調べています…', 'Checking…');
    return;
  }
  $('head').className = '';
  $('head').replaceChildren(...headline(trips.length, out.done).map(x => el('span', x))); $('rest').textContent = rest(out.results, out.done);
  $('week').replaceChildren(...DAYS.map((_, d) => {
    const c = el('div', null, 'day'); c.append(el('b', day(d)));
    const list = trips.map((t, i) => [t, i]).filter(([t]) => t.d === d).sort((a, b) => a[0].s[0].a < b[0].s[0].a ? -1 : 1);
    if (!list.length) { c.classList.add('off'); c.append(el('span', T('予定なし', 'No trips'), 'none')); }
    list.forEach(([t, i]) => {
      const [k, icon, tag, , small] = look(out.results[i]), b = el('button', null, 'card ' + k); b.dataset.i = i;
      b.setAttribute('aria-pressed', i === at);
      b.innerHTML = `<span class="t"><span>${t.s[0].a.replace(/^0/, '')}</span><strong>${esc(t.s.map(placeName).join(' → '))}</strong></span><span class="tag">${I[icon]}<span>${esc(tag)}${small ? `<small>${small}</small>` : ''}</span></span>`;
      c.append(b);
    });
    return c;
  }));
  drawTrip(); drawYear();
}
function drawTrip() {
  const trip = cur().trips[at], r = cur().out.results[at], [k, icon, , answer] = look(r), n = r.legs.length;
  document.querySelectorAll('.card').forEach(b => b.setAttribute('aria-pressed', +b.dataset.i === at));
  $('det').innerHTML = `<h2><span>${T(`${day(trip.d)}曜 `, `${day(trip.d)} `)}${trip.s[0].a.replace(/^0/, '')}　</span>${trip.s.map((s, i) => `<span>${esc(placeName(s))}${i < trip.s.length - 1 ? '&nbsp;→&nbsp;' : ''}</span>`).join('')}</h2><p class="ans c-${k}">${I[icon]}<span>${esc(answer)}</span></p>`
    + (notes(trip, r).length ? `<div class="msg">${notes(trip, r).map(p => `<p>${esc(p)}</p>`).join('')}</div>` : '')
    + (r.kind === 'hard' ? taxi(trip) : '')
    + (n ? `<div class="seg" role="group">${r.legs.map((_, i) => `<button data-w="${i}" aria-pressed="${i === legAt}">${legName(i, n)}</button>`).join('')}</div><ol class="trip">${steps(trip, r, legAt)}</ol>`
      + `<dl class="facts" style="grid-auto-flow:column;grid-template-rows:auto auto">${facts(r).map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '')
    + (r.booking ? `<p class="bk">${T('あんなカーは、予約制の乗合交通です。時刻表はなく、上の時刻は、ご希望の時刻から計算した目安です。予約は、電話、LINE、アプリで、7日前から乗車の20分前まで受け付けています。ご希望の時刻に空きがない場合は、前後の時刻をご検討ください。', 'Anna-car is a shared ride you book. It has no timetable: the times above are estimates from when you want to arrive or leave. Book by phone, LINE or app, from 7 days to 20 minutes before. If your time is taken, try an earlier or later one. ')}${esc(whenFull(trip, r))}<a href="https://www.city.annaka.lg.jp/page/15433.html" target="_blank" rel="noopener">${T('予約のしかた（安中市のページ）', 'How to book (Annaka City, Japanese)')}</a></p>` : '');
  drawMap();
}
function drawYear() {
  const { trips, out } = cur(), y = out.year, own = parseInt($('own').value, 10), car = own >= 0 ? own : CAR_YEN, sum = y.bus + y.flex + y.jr, top = Math.max(sum, car, 1);
  const w = v => (v / top * (innerWidth < 600 ? 45 : 72)).toFixed(1) + '%';
  const parts = [y.bus && T(`バス ${yen(y.bus)}${y.pass ? '（3か月券の1年分）' : ''}`, `Bus ${yen(y.bus)}${y.pass ? ' (three-month passes for a year)' : ''}`), y.flex && T(`あんなカー ${yen(y.flex)}`, `Anna-car ${yen(y.flex)}`), y.jr && T(`JR ${yen(y.jr)}`, `JR ${yen(y.jr)}`)].filter(Boolean);
  const guide = own >= 0 ? T('入力された金額', 'The amount you entered') : T('70歳以上の世帯の目安。車の購入費を除く。<br>出典：<a href="https://limo.media/articles/-/149015" target="_blank" rel="noopener">LIMO</a>（2025年の家計調査に基づく試算）', 'Typical for households aged 70 and over, without buying the car.<br>Source: <a href="https://limo.media/articles/-/149015" target="_blank" rel="noopener">LIMO</a>, estimated from the 2025 Family Income and Expenditure Survey');
  $('bars').innerHTML = `<div><b>${y.jr ? T('バス、電車、あんなカー', 'Bus, train, Anna-car') : T('バスとあんなカー', 'Bus and Anna-car')}</b><i><u class="b" style="width:${w(y.bus)}"></u><u class="v" style="width:${w(y.flex)}"></u><u class="r" style="width:${w(y.jr)}"></u><em>${y.counted.length ? yen(sum) + (y.left_out.some(i => out.results[i].kind === 'hard') ? `<span>${T('（タクシー代を除く）', ' (without taxi fares)')}</span>` : '') : T('計算できる予定がありません', 'No trip can be counted')}</em></i>${parts.length ? `<small>${parts.join(T('、', ', '))}</small>` : ''}</div>`
    + `<div><b>${T('車の維持費', 'Keeping a car')}</b><i><u class="c" style="width:${w(car)};padding:0"></u><em>${own >= 0 ? '' : T('約', 'about ')}${yen(car)}</em></i><small>${guide}</small></div>`;
  const reason = r => r.kind === 'hard' ? T('バスやあんなカーでは行けないため', 'not possible by bus or Anna-car') : r.kind === 'unknown' ? T('対象範囲外のため', 'outside the area covered') : r.kind === 'partial' || r.partial ? T('駅から先の運賃を計算していないため', 'fare beyond the station not calculated') : T('運賃が不明なため', 'fare not known');
  $('ynote').hidden = !y.left_out.length;
  $('ynote').innerHTML = `<b>${T('費用に含まない予定', 'Trips not included')}</b><ul>${y.left_out.map(i => `<li>${T(`${day(trips[i].d)}曜`, day(trips[i].d))} ${esc(trips[i].s.map(placeName).join(' → '))}<small>${reason(out.results[i])}</small></li>`).join('')}</ul>`;
}
async function open(name) { // show a set, calculating it the first time
  set = name; at = 0; legAt = 0; const s = cur(); drawWeek();
  if (!s.out) try { const out = await check(s.trips); if (sets[name] === s) s.out = out; } catch (e) { broken = broken || String(e); console.error(e); }
  if (set === name && !$('v-week').hidden) {
    if (s.out) { const best = s.trips.map((t, i) => [t.d, t.s[0].a, i]).sort()[0]; at = best[2]; }
    drawWeek();
  }
}
$('week').onclick = e => { const b = e.target.closest('.card'); if (b) { at = +b.dataset.i; legAt = 0; drawTrip(); if (innerWidth < 900) $('det').scrollIntoView(); } };
$('det').onclick = e => { const b = e.target.closest('[data-w]'); if (b) { legAt = +b.dataset.w; drawTrip(); $('det').querySelector(`[data-w="${legAt}"]`).focus({ preventScroll: true }); } };
$('own').oninput = () => cur().out && drawYear();

// ---- choosing a place: address, name or map; the search runs on this page
let places = null, loading = null;
const KANJI = [...'〇一二三四五六七八九'];
const plain = s => s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0304]/g, '').normalize('NFC').replace(/^群馬県/, '').replace(/^安中市(?=.)/, m => m).replace(/[\s　]/g, '').replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 96)).replace(/([1-9])丁目/g, (_, d) => KANJI[d] + '丁目').replace(/番地?の?|号$/g, '-').replace(/[‐−–—ー](?=\d)/g, '-').replace(/-+$/, '');
function loadPlaces() {
  const get = f => fetch(f).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
  loading = loading || Promise.all([get('places.json'), get('shops.json').catch(() => [])]).then(([list, shops]) => {
    list.push(['高崎市内（高崎駅まで調べます）', 36.3300, 139.0180, 5, 'takasaki'], ['軽井沢町内（軽井沢駅まで調べます）', 36.3480, 138.6300, 5, 'karuizawa']);
    places = list.map(p => ({ n: p[0], p: [p[1], p[2]], k: p[3], mark: p[5] || (p[3] === 4 ? 'station' : ''), key: plain(p[0]), sub: plain(p[4] || ''), en: p[3] === 4 ? p[4] : p[3] === 2 ? (p[4].split(' ').slice(1).join(' ') || null) : null }));
    addShops(shops);
  }).catch(e => { loading = null; throw e; });
  return loading;
}
function addShops(shops) { // OpenStreetMap shops; a shop that an Anna-car stop is named after is shown once, with the longer name
  const CHAINS = ['セブン', 'ローソン', 'ファミリーマート', 'コープ', 'ウ[エェ]ルシア', 'アオキ', 'スギ', 'カインズ', 'ベイシアマート', 'ベイシア', 'サンキ', 'しまむら', 'TSUTAYA', 'トライアル', 'ヤオコー', '郵便局', '信用組合', '群馬銀行', '東和銀行'].map(c => new RegExp(c));
  const chain = n => CHAINS.findIndex(c => c.test(n)), stopsNear = places.filter(x => x.k === 1 && x.mark), times = {};
  const added = shops.map(([n, y, x, mark, en]) => {
    const p = [y, x], c = chain(n), twin = c < 0 ? null : stopsNear.filter(s => !s.hide && chain(s.n) === c && metres(s.p, p) < 250).sort((a, b) => metres(a.p, p) - metres(b.p, p))[0];
    if (twin) { // the same stop name is often used on both sides of the road
      stopsNear.forEach(s => { if (s.n === twin.n && metres(s.p, p) < 250) s.hide = true; });
      if (!/郵便局|ヤオコー/.test(n)) n = twin.n.replace(/前$/, '').replace('ウェルシア', 'ウエルシア');
    }
    times[n] = (times[n] || 0) + 1; return { n, p, k: 6, mark, en: en || null };
  });
  const homes = places.filter(x => x.k === 3);
  added.forEach(s => { // the same chain more than once: say which part of the city
    if (times[s.n] > 1) { let best = null, d = 1e9; for (const h of homes) { const m = Math.abs(h.p[0] - s.p[0]) + Math.abs(h.p[1] - s.p[1]); if (m < d) { d = m; best = h; } } const town = best.n.replace(/[\d０-９].*$/, ''); s.n += `（${town}）`; if (s.en) s.en += ` (${town})`; }
    s.key = plain(s.n); s.sub = plain(s.en || '');
  });
  places.push(...added);
}
function find(text) {
  let q = plain(text).replace(/^安中市(?!役所|民|立)/, ''); if (!q) return [];
  const alt = q.match(/^([^\d-]+)([1-9])-(\d.*)$/), qs = [q]; if (alt) qs.push(`${alt[1]}${KANJI[alt[2]]}丁目${alt[3]}`);
  const hits = [];
  for (const x of places) if (!x.hide) for (const v of qs) {
    const i = x.key.indexOf(v), j = i < 0 && x.sub ? x.sub.indexOf(v) : -1;
    if (i >= 0 || j >= 0) { hits.push([(x.key === v ? 0 : i === 0 || j === 0 ? 1 : 2) * 1000 + (x.k === 3 ? 300 : 0) + x.key.length, x]); break; }
  }
  if (!hits.length && !/\d/.test(q)) for (const x of places) if (!x.hide && x.k !== 3 && x.key.length > 2 && q.includes(x.key)) hits.push([-x.key.length, x]); // 公立碓氷病院 finds 碓氷病院
  return hits.sort((a, b) => a[0] - b[0] || (a[1].n < b[1].n ? -1 : 1)).slice(0, 6).map(h => h[1]);
}
const KIND = { 1: ['施設・乗降地点', 'Place / Anna-car stop'], 2: ['バス停', 'Bus stop'], 3: ['住所', 'Address'], 4: ['駅', 'Station'], 5: ['市外', 'Outside Annaka'], 6: ['施設', 'Place'] };
let origin = { n: '', p: null }, stops = [];
const mins = t => +t.slice(0, 2) * 60 + +t.slice(3), pad = x => { x = Math.min(x, 1435); return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
const fresh = () => { const l = stops[stops.length - 1], a = l && l.b ? mins(l.b) + 30 : 600; return { n: '', p: null, a: pad(a), b: pad(a + 60) }; };
const spot = i => i ? stops[i - 1] : origin, input = i => i ? $('stops').children[i - 1].querySelector('.q') : $('q0');
function dots(fit) {
  if (!m2) return; g2.clearLayers(); const P = [], names = [];
  [origin, ...stops].forEach((s, i) => { if (!s.p) return; const c = i ? COLOR.plum : COLOR.ink; dot(g2, s.p, c); names.push({ p: s.p, t: i ? (stops.length > 1 ? i + ' ' : '') + placeName(s) : T('出発地', 'Start'), c }); P.push(s.p); });
  if (P.length > 1) L.polyline(P.length === stops.length + 1 ? [...P, P[0]] : P, { color: COLOR.plum, weight: 3, dashArray: '4 10', interactive: false }).addTo(g2);
  if (fit) P.length > 1 ? m2.fitBounds(P, { padding: [80, 90], maxZoom: 15, animate: false }) : P[0] ? m2.setView(P[0], 15, { animate: false }) : cityView(m2);
  labels(m2, g2, names);
}
function wire(q, i) {
  const box = q.parentNode.querySelector('.opts'), close = () => { box.replaceChildren(); q.setAttribute('aria-expanded', false); };
  q.onfocus = () => { loadPlaces().catch(() => {}); };
  const choose = x => { const s = spot(i); q.value = s.n = x.n; s.en = x.en; s.p = x.p; close(); tell(''); dots(1); };
  q.oninput = async () => {
    const s = spot(i); s.p = null; s.en = null; s.n = q.value; dots();
    if (!q.value.trim()) return close();
    try { await loadPlaces(); } catch { box.replaceChildren(el('p', T('場所の一覧を読み込めません。地図から選んでください。', 'The list of places could not be loaded. Please use the map.'), 'nohit')); return; }
    const hits = find(q.value);
    box.replaceChildren(...hits.map(x => { const b = el('button'); b.type = 'button'; b.setAttribute('role', 'option'); b.append(lang === 'en' && (x.en || PLACE[x.n]) ? (PLACE[x.n] || both(x.n, x.en)) : x.n); b.append(el('small', T(...KIND[x.k]))); b.onclick = () => choose(x); return b; }));
    if (!hits.length) box.append(el('p', T('見つかりません。別の書き方か、地図で選んでください。', 'Not found. Try another spelling, or pick it on the map.'), 'nohit'));
    q.setAttribute('aria-expanded', true);
  };
  q.onkeydown = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowDown') { const b = box.querySelector('button'); if (b) { e.preventDefault(); b.focus(); } } if (e.key === 'Enter') { const b = box.querySelector('button'); if (b) { e.preventDefault(); b.click(); } } };
  box.onkeydown = e => { const b = document.activeElement; if (e.key === 'ArrowDown' && b.nextElementSibling) { e.preventDefault(); b.nextElementSibling.focus(); } if (e.key === 'ArrowUp') { e.preventDefault(); (b.previousElementSibling || q).focus(); } if (e.key === 'Escape') { close(); q.focus(); } };
}
function form() {
  $('q0').placeholder = hint();
  $('q0').value = PLACE[origin.n] ? placeName(origin) : origin.n;
  $('stops').replaceChildren(...stops.map((s, k) => {
    const i = k + 1, d = el('div', null, 'stop');
    d.innerHTML = `<div class="hd"><label for="q${i}">${T('行き先', 'Destination')}${stops.length > 1 ? ' ' + i : ''}</label>${k ? `<button type="button" aria-label="${T(`行き先${i}を消す`, `Remove destination ${i}`)}">×</button>` : ''}</div><div class="f"><input class="q" id="q${i}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="o${i}" placeholder="${hint()}"><div class="opts" id="o${i}" role="listbox"></div></div><div class="tm"><label><input type="time" aria-label="${T('着く時刻', 'Arrival time')}">${T('に着く', 'arrive')}</label><label><input type="time" aria-label="${T('出る時刻', 'Leaving time')}">${T('に出る', 'leave')}</label></div>`;
    const q = d.querySelector('.q'), [a, b] = d.querySelectorAll('.tm input'); q.value = PLACE[s.n] ? placeName(s) : s.n; a.value = s.a; b.value = s.b; a.onchange = () => s.a = a.value; b.onchange = () => s.b = b.value;
    wire(q, i); if (k) d.querySelector('.hd button').onclick = () => { stops.splice(k, 1); form(); dots(1); }; return d;
  }));
  $('next').hidden = stops.length > 3;
}
let touched = false; // the reader has moved the map: do not fit it to the city again
let told = '';
const TOLD = {
  out: ['ここは安中市の外です。線で囲んだ市内か、高崎駅・軽井沢駅の近くを選んでください。', 'This is outside Annaka. Choose a place in the outlined city, or near Takasaki or Karuizawa Station.'],
  takasaki: ['安中市の外です。高崎駅までの行き方を調べます。', 'This is outside Annaka. We will check the way as far as Takasaki Station.'],
  karuizawa: ['安中市の外です。軽井沢駅までの行き方を調べます。', 'This is outside Annaka. We will check the way as far as Karuizawa Station.'] };
function tell(k) { told = k; $('tell').textContent = k ? T(...TOLD[k]) : ''; $('tell').hidden = !k; }
function onMap(p, x) { // a press on the map (p) or on a mark (x): ask which box it is for
  const r = reach(p); m2.closePopup(); if (r === 'out') return tell('out');
  tell(r === 'in' ? '' : r);
  const box = el('div', null, 'ask2'), first = [origin, ...stops].findIndex((s, i) => !s.p && (i || r === 'in'));
  box.append(el('b', x ? (lang === 'en' && x.en ? both(x.n, x.en) : x.n) : T('この場所を', 'Use this place as')));
  [origin, ...stops].forEach((_, i) => {
    if (!i && r !== 'in') return;
    const n = stops.length > 1 ? i : '', b = el('button', i ? T(`行き先${n}にする`, `Destination ${n}`.trim()) : T('出発地にする', 'Start'), i === first ? 'first' : ''); b.type = 'button';
    b.onclick = () => { const s = spot(i); s.p = p; s.n = x ? x.n : '地図で選んだ場所'; s.en = x ? x.en : null; input(i).value = placeName(s); input(i).parentNode.querySelector('.opts').replaceChildren(); m2.closePopup(); dots(); };
    box.append(b);
  });
  L.popup({ closeButton: true, autoPanPadding: [16, 16], minWidth: 190 }).setLatLng(p).setContent(box).openOn(m2);
}
const focusOn = i => input(i).focus({ preventScroll: innerWidth >= 900 });
const picked = () => [...$('days').children].filter(b => b.getAttribute('aria-pressed') === 'true').map(b => +b.dataset.d);
$('days').append(...DAYS.map((_, d) => { const b = el('button'); b.type = 'button'; b.dataset.d = d; b.setAttribute('aria-pressed', false); b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); return b; }));
const tabs = own => { $('nav').querySelector('[data-v=mine]').hidden = !own; };
function changed() { sets.mine = { trips: sets.mine.trips, out: null }; tabs(false); drawPlan(); }
function drawPlan() {
  const plan = sets.mine.trips;
  $('plan').replaceChildren(...DAYS.map((_, d) => {
    const c = el('div', null, 'day'), list = plan.filter(t => t.d === d).sort((a, b) => a.s[0].a < b.s[0].a ? -1 : 1); c.append(el('b', day(d)));
    if (!list.length) { c.classList.add('off'); const n = el('button', '＋', 'none'); n.setAttribute('aria-label', T(`${day(d)}曜に予定を追加`, `Add a trip on ${LONG[d]}`)); n.onclick = () => { [...$('days').children].forEach(k => k.setAttribute('aria-pressed', +k.dataset.d === d)); focusOn(origin.p ? 1 : 0); }; c.append(n); }
    list.forEach(t => {
      const i = el('div', null, 'it'), s = el('div'), x = el('button', '×');
      t.s.forEach(y => s.append(el('span', `${y.a}〜${y.b}`), el('b', placeName(y))));
      x.setAttribute('aria-label', T(`${day(d)}曜の${t.s[0].n}を消す`, `Remove ${placeName(t.s[0])} on ${LONG[d]}`)); x.onclick = () => { sets.mine.trips = plan.filter(y => y !== t); changed(); };
      i.append(s, x); c.append(i);
    });
    return c;
  }));
  $('hint').textContent = plan.length ? T('ほかの予定も入れると、一週間分をまとめて調べられます。', 'Add your other trips to check the whole week at once.') : T('まずは通院など、予定を一つ入れてみてください。', 'Start with one trip, such as a hospital visit.');
  $('run').disabled = !plan.length; $('run').textContent = plan.length ? T(`${plan.length}件をまとめて調べる`, `Check ${plan.length} trip${plan.length === 1 ? '' : 's'}`) : T('まとめて調べる', 'Check all trips');
}
let problem = '';
const PROBLEMS = { start: ['出発地を候補か地図から選んでください。', 'Choose a start from the list or the map.'], to: ['行き先を候補か地図から選んでください。', 'Choose a destination from the list or the map.'], time: ['時刻の順番を確かめてください。', 'Check the order of the times.'], day: ['曜日を選んでください。', 'Choose at least one day.'] };
const showProblem = () => $('err').textContent = problem ? T(...PROBLEMS[problem]) : '';
$('next').onclick = () => { stops.push(fresh()); form(); focusOn(stops.length); };
$('add').onclick = () => {
  const ds = picked(), q = [origin, ...stops].findIndex(s => !s.p), bad = stops.some((s, i) => !s.a || !s.b || s.b <= s.a || (i && s.a <= stops[i - 1].b));
  problem = q === 0 ? 'start' : q > 0 ? 'to' : bad ? 'time' : !ds.length ? 'day' : ''; showProblem();
  if (problem) { if (q >= 0) focusOn(q); return; }
  ds.forEach(d => sets.mine.trips.push({ d, o: { ...origin }, s: stops.map(s => ({ ...s })) }));
  stops = []; stops = [fresh()]; form(); [...$('days').children].forEach(b => b.setAttribute('aria-pressed', false)); changed(); dots();
};
$('run').onclick = () => { tabs(true); show('mine'); };

// ---- pages and language
function show(v) {
  document.body.dataset.v = v; const page = v === 'mine' ? 'week' : v;
  document.querySelectorAll('.view').forEach(s => s.hidden = s.id !== 'v-' + page);
  document.querySelectorAll('#nav button[data-v]').forEach(b => b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  scrollTo(0, 0);
  if (page === 'week') open(v);
  if (v === 'form') {
    if (!m2) {
      m2 = base('map2'); ground(m2, x => onMap(x.p, x)); g2 = L.layerGroup().addTo(m2);
      new ResizeObserver(() => { m2.invalidateSize({ animate: false }); if (!touched && !origin.p && !stops.some(s => s.p)) cityView(m2); dots(); }).observe($('map2')); m2.on('dragstart', () => { touched = true; }); m2.zoom.getContainer().addEventListener('click', () => { touched = true; }); m2.on('zoomend', () => dots());
      m2.on('click', e => onMap([e.latlng.lat, e.latlng.lng]));
    }
    m2.invalidateSize(); dots(1);
  }
}
let info = null;
const ymd = s => `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`;
function sources() {
  if (!info) return;
  const from = (id, url, ja, en, x) => { const by4 = `<a href="https://creativecommons.org/licenses/by/4.0/${T('deed.ja', '')}" target="_blank" rel="noopener">CC BY 4.0</a>`, name = `<a href="${url}" target="_blank" rel="noopener">${T(ja, en)}</a>`;
    $(id).innerHTML = T(`${name}（版${esc(x.version)}、${ymd(x.to)}まで有効、${by4}）を加工して作成`, `${name} (version ${esc(x.version)}, valid to ${ymd(x.to)}, ${by4}), edited.`); };
  from('src-flex', 'https://ckan.odpt.org/dataset/monet_annaka_ai_shinkotsu', '公共交通オープンデータセンター', 'Public Transportation Open Data Center', info.flex);
  from('src-bus', 'https://gtfs-data.jp/', 'GTFSデータリポジトリ', 'GTFS Data Repository', info.bus);
}
function setLang(l) {
  lang = l; document.documentElement.lang = l; $('lang').textContent = l === 'en' ? '日本語' : 'English'; $('lang').lang = l === 'en' ? 'ja' : 'en';
  document.title = T('免許返納くらしナビ', 'Life Without Driving');
  document.querySelectorAll('[data-en]').forEach(e => { if (e.dataset.ja === undefined) e.dataset.ja = e.textContent; e.textContent = l === 'en' ? e.dataset.en : e.dataset.ja; });
  [...$('days').children].forEach((b, d) => b.textContent = day(d));
  [m1, m2].forEach(m => m && m.getContainer().querySelectorAll('.leaflet-control-zoom a').forEach((a, i) => { a.title = i ? T('小さく', 'Zoom out') : T('大きく', 'Zoom in'); a.setAttribute('aria-label', a.title); }));
  form(); drawPlan(); showProblem(); tell(told); sources(); redraw(); dots(); if (!$('v-week').hidden) drawWeek();
}
document.querySelectorAll('button[data-v]').forEach(b => b.onclick = () => show(b.dataset.v));
$('foot').onclick = () => { show('help'); $('note').scrollIntoView(); $('note').focus({ preventScroll: true }); };
// The contact address is put together only when the button is pressed, so that programs collecting addresses do not find it in the files.
$('mail').onclick = () => {
  const to = [128, 112, 114, 60, 131, 116, 121, 77, 67, 63, 59, 61, 110, 121, 112, 127].map((c, i) => String.fromCharCode(c - 11 - i % 5)).reverse().join(''), a = document.createElement('a');
  a.textContent = to; a.href = 'mailto:' + to + '?subject=' + encodeURIComponent(T('免許返納くらしナビについて', 'About the Life Without Driving site')); $('mail').replaceWith(a); a.focus();
};
$('lang').onclick = () => setLang(lang === 'en' ? 'ja' : 'en');
stops = [fresh()]; wire($('q0'), 0); show('form'); setLang('ja');
Promise.all([fetch('map.json').then(r => r.json()).then(x => { rings = x.rings; lines = x.lines; flexStops = x.flex; }), loadPlaces()]).then(() => { redraw(); }).catch(() => {});
fetch('sources.json').then(r => r.json()).then(x => { info = x; sources(); }).catch(() => {});
})();
