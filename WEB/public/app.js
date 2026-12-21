// Julie web client. Plain ES modules, no build step. All text is inserted as text nodes (never innerHTML), so user content cannot inject markup.
const root = document.getElementById('app');
const state = { me: null };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const h = (tag, attrs, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, v);
  }
  for (const kid of kids.flat(Infinity)) { if (kid == null || kid === false) continue; el.append(kid instanceof Node ? kid : document.createTextNode(String(kid))); }
  return el;
};
const can = (p) => !!state.me && state.me.permissions.includes(p);

// ── Icons: a small hand-built line-icon set (no external icon font) ──
const svgNS = 'http://www.w3.org/2000/svg';
function icon(name) {
  const paths = {
    dashboard: 'M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6V11h-6v9zm0-16v5h6V4h-6z',
    courses: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V4H6.5A2.5 2.5 0 0 0 4 6.5v13z',
    goal: 'M12 2v4m0 12v4m10-10h-4M6 12H2m15.07-7.07-2.83 2.83M9.76 14.24l-2.83 2.83m0-10.14 2.83 2.83m7.48 7.48 2.83 2.83M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
    timetable: 'M7 2v3m10-3v3M3.5 9h17M5 5h14a1.5 1.5 0 0 1 1.5 1.5V19A1.5 1.5 0 0 1 19 20.5H5A1.5 1.5 0 0 1 3.5 19V6.5A1.5 1.5 0 0 1 5 5z',
    ai: 'M12 2.5 14 8l5.5 2L14 12l-2 5.5L10 12l-5.5-2L10 8l2-5.5zM19 16.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9.9-2.1z',
    bell: 'M12 2.5a5.5 5.5 0 0 0-5.5 5.5v3.1c0 .6-.22 1.2-.63 1.64L4.5 14.3c-.9.98-.2 2.6 1.14 2.6h12.72c1.34 0 2.04-1.62 1.14-2.6l-1.37-1.56a2.4 2.4 0 0 1-.63-1.64V8A5.5 5.5 0 0 0 12 2.5zM9.5 19.5a2.5 2.5 0 0 0 5 0',
    news: 'M4 5h12a2 2 0 0 1 2 2v12l-3-2-3 2-3-2-3 2V7a2 2 0 0 1 2-2zm1 4h8m-8 3.5h8M17 5v2',
    plans: 'M4 10h16M7 15h3M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z',
    teach: 'M3 7.5 12 3l9 4.5-9 4.5-9-4.5zm4.5 2.75V15c0 1.5 2 3 4.5 3s4.5-1.5 4.5-3V10.25M21 7.5v6',
    admin: 'M12 2.5 19 5v6c0 5-3 8.2-7 9.5-4-1.3-7-4.5-7-9.5V5l7-2.5zM9.5 12l1.8 1.8L14.8 10',
    developer: 'm8 9-4 3.5L8 16m8-7 4 3.5-4 3.5M14 6.5l-4 11',
    profile: 'M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm-7.5 8.5a7.5 7.5 0 0 1 15 0',
    logout: 'M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3m4-4 4-4-4-4m4 4H9',
    menu: 'M4 6.5h16M4 12h16M4 17.5h16',
    close: 'M6 6l12 12M18 6 6 18',
    flame: 'M12 2.5c1 3 .5 4.5-1 6-2 2-3 3.5-3 6a4 4 0 0 0 8 0c0-1-.3-1.8-1-2.5.3 1.5-.3 2.5-1.3 2.5-1.3 0-1.7-1.2-1-2.3 1.3-2 1.8-3.7 1-5.2 1.8.6 3.3 2.4 3.3 5a5 5 0 0 1-10 0c0-4 2.5-6 3-9.5z',
    plus: 'M12 5v14M5 12h14',
    trash: 'M4 7h16M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7m2 0v12.5A1.5 1.5 0 0 1 15.5 21h-7A1.5 1.5 0 0 1 7 19.5V7h10z',
    download: 'M12 3v12m0 0 4-4m-4 4-4-4M4 19.5h16',
    link: 'M9.5 14.5 14.5 9.5m-5-2.3 1-1a4 4 0 0 1 5.66 5.66l-1 1m-7.32 0-1 1A4 4 0 0 0 7.5 19.5l1-1',
    check: 'm5 13 4 4L19 7',
    mark: 'M8 5.5h8.5M12.5 5.5v9.2a4 4 0 0 1-4 4H7',
    home: 'M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4',
    send: 'M22 2 11 13M22 2l-7 20-4-9-9-4 20-7z',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    eyeoff: 'M3 3l18 18M10.6 5.2A9.8 9.8 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.3 6.4A17 17 0 0 0 2 12s4 7 10 7c1.7 0 3.2-.5 4.5-1.2M9.9 9.9a3 3 0 0 0 4.2 4.2',
    chevron: 'm9 6 6 6-6 6',
    back: 'M15 6l-6 6 6 6',
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2m12 0h2M12 4v2m0 12v2M6.3 6.3l1.4 1.4m8.6 8.6 1.4 1.4m0-11.4-1.4 1.4M7.7 16.3l-1.4 1.4',
    users: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    key: 'M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4',
    crown: 'M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z',
    coins: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zm8 3v6c0 1.7-3.6 3-8 3s-8-1.3-8-3V6m16 6v6c0 1.7-3.6 3-8 3s-8-1.3-8-3v-6',
    server: 'M4 4h16a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zm0 10h16a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1zM7 7.5h.01M7 17.5h.01',
    database: 'M12 3c4.4 0 8 1.3 8 3v12c0 1.7-3.6 3-8 3s-8-1.3-8-3V6c0-1.7 3.6-3 8-3zM4 12c0 1.7 3.6 3 8 3s8-1.3 8-3M4 6c0 1.7 3.6 3 8 3s8-1.3 8-3',
    cloud: 'M18 18H7a5 5 0 1 1 .9-9.9A6 6 0 0 1 19.5 10 4 4 0 0 1 18 18z',
    megaphone: 'M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12',
    file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 13h6M9 17h6',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
    calculator: 'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01',
    flask: 'M9 3h6M10 3v6L4.5 19a1.5 1.5 0 0 0 1.3 2.2h12.4a1.5 1.5 0 0 0 1.3-2.2L14 9V3M7.5 14h9',
    atom: 'M12 12h.01M20.2 20.2c2-2-.8-7.5-6.2-12.9S4 1.8 3.8 3.8c-2 2 .8 7.5 6.2 12.9s9.9 5.7 10.2 3.5zM3.8 20.2c-2-2 .8-7.5 6.2-12.9s9.9-5.7 10.2-3.5c2 2-.8 7.5-6.2 12.9S4 22.4 3.8 20.2z',
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
    dna: 'M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9M9 6.5h6M9 17.5h6',
    columns: 'M4 21h16M5 10h14M6 10v8M10 10v8M14 10v8M18 10v8M12 3l8 5H4z',
    moon: 'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z',
    bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
    flag: 'M5 21V4m0 0h11l-2 4 2 4H5',
    checkcircle: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm-4 9 3 3 5-6',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8h.01',
    refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
    shield: 'M12 2.5 19 5v6c0 5-3 8.2-7 9.5-4-1.3-7-4.5-7-9.5V5l7-2.5z',
    mail: 'M4 6.5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm0 0 8 6.5 8-6.5',
    lock: 'M7 10.5V8a5 5 0 0 1 10 0v2.5M5.5 10.5h13A1.5 1.5 0 0 1 20 12v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-7a1.5 1.5 0 0 1 1.5-1.5z',
  };
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none'); svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.8'); svg.setAttribute('stroke-linecap', 'round'); svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(svgNS, 'path'); p.setAttribute('d', paths[name] || ''); svg.append(p);
  return svg;
}
function ring(pct, size = 64, strokeAccent) {
  const r = (size - 7) / 2, c = 2 * Math.PI * r;
  const wrap = h('div', { class: 'ring-wrap', style: `width:${size}px;height:${size}px` });
  const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('viewBox', `0 0 ${size} ${size}`); svg.setAttribute('width', size); svg.setAttribute('height', size);
  const track = document.createElementNS(svgNS, 'circle'); track.setAttribute('class', 'ring-track'); track.setAttribute('stroke-width', '6'); track.setAttribute('cx', size / 2); track.setAttribute('cy', size / 2); track.setAttribute('r', r);
  const fill = document.createElementNS(svgNS, 'circle'); fill.setAttribute('class', 'ring-fill'); fill.setAttribute('stroke-width', '6'); fill.setAttribute('cx', size / 2); fill.setAttribute('cy', size / 2); fill.setAttribute('r', r);
  fill.setAttribute('stroke-dasharray', String(c)); fill.setAttribute('stroke-dashoffset', String(c * (1 - pct / 100)));
  if (strokeAccent) fill.style.stroke = strokeAccent;
  svg.append(track, fill); wrap.append(svg, h('div', { class: 'ring-label' }, `${Math.round(pct)}%`));
  return wrap;
}
const initials = (name) => name.replace(/\(.*?\)/g, '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
// Light jewel tones: this accent is only drawn on the always-dark sidebar
const ROLE_ACCENT = { STUDENT: '#8EA6FF', TEACHER: '#B79CF0', ADMIN: '#F08A93', DEVELOPER: '#3FCB95' };
const primaryRole = () => { const order = ['ADMIN', 'TEACHER', 'DEVELOPER', 'STUDENT']; return order.find((r) => state.me?.roles.includes(r)) || 'STUDENT'; };
const fmt = (s) => (s ? new Date(s).toLocaleString() : '—');
const day = (s) => (s ? new Date(s).toLocaleDateString() : '—');

let toastTimer;
function toast(msg, bad) {
  const t = document.getElementById('toast'); t.textContent = msg; t.className = 'show';
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.className = ''), bad ? 5000 : 2500);
}
class ApiError extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }
async function api(method, path, body) {
  const res = await fetch(path, { method, credentials: 'same-origin', headers: { 'X-Requested-With': 'julie', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
  const text = await res.text(); const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    if (res.status === 401 && state.me && path !== '/api/auth/login') { state.me = null; go('#/login'); }
    throw new ApiError(res.status, data?.error?.code, data?.error?.message || 'Request failed');
  }
  return data;
}
const act = (fn, done) => async (ev) => {
  ev?.preventDefault?.(); const btn = ev?.submitter || ev?.currentTarget; if (btn && 'disabled' in btn) btn.disabled = true;
  try { await fn(ev); if (done) done(); } catch (e) { toast(e.message, true); } finally { if (btn && 'disabled' in btn) btn.disabled = false; }
};
const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
const paragraphs = (text) => String(text || '').split(/\n{2,}/).map((p) => h('p', {}, p));
const field = (label, control) => h('div', {}, h('label', {}, label), control);
const inp = (name, type = 'text', extra = {}) => h('input', { name, type, ...extra });
const val = (form, name) => form.elements[name]?.value?.trim();
const progressBar = (pct, label) => h('div', {}, h('progress', { value: pct, max: 100, 'aria-label': label || 'Progress' }), h('div', { class: 'small muted' }, `${pct}%`));
const empty = (msg, ...more) => h('div', { class: 'empty' }, msg, ...more);
const tag = (t, kind) => h('span', { class: 'tag ' + (kind || '') }, t);
const notice = (msg, kind) => h('div', { class: 'notice ' + (kind || '') }, msg);

// ── Shell ──
const NAV_ICON = { '#/': 'dashboard', '#/courses': 'courses', '#/goals': 'goal', '#/timetable': 'timetable', '#/tutor': 'ai', '#/notifications': 'bell', '#/news': 'news', '#/plans': 'plans', '#/teach': 'teach', '#/admin': 'admin', '#/developer': 'developer', '#/profile': 'profile' };
// ── Auth ──
// ── Student ──
function resourceIcon(type) { return icon(type === 'FILE' ? 'download' : 'link'); }
async function resourcesList(courseId, canManage) {
  const r = await api('GET', `/api/courses/${courseId}/resources`);
  const list = h('ul', { class: 'list' });
  const draw = (items) => list.replaceChildren(...(items.length ? items.map((x) => h('li', { class: 'row between' },
    h('span', { class: 'row', style: 'gap:8px' }, resourceIcon(x.type), x.type === 'FILE' ? h('a', { href: `/api/resources/${x.id}/download` }, x.title) : h('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.title),
      x.description && h('div', { class: 'small muted' }, x.description), x.type === 'FILE' && h('div', { class: 'small muted' }, `${x.fileName} · ${(x.sizeBytes / 1024).toFixed(0)} KB`)),
    canManage && h('button', { class: 'danger', onclick: act(async () => { if (!confirm('Delete this resource?')) return; await api('DELETE', `/api/resources/${x.id}`); draw((await api('GET', `/api/courses/${courseId}/resources`)).items); }) }, 'Delete'))) : [empty('No resources yet.')]));
  draw(r.items);
  return list;
}
function resourceForms(courseId, onChange) {
  const linkForm = h('form', { class: 'row', onsubmit: act(async (e) => { await api('POST', `/api/courses/${courseId}/resources`, { type: 'LINK', title: val(e.target, 'title'), url: val(e.target, 'url') }); e.target.reset(); toast('Link added'); onChange(); }) },
    inp('title', 'text', { placeholder: 'Title', required: true, maxlength: 160, 'aria-label': 'Link title' }), inp('url', 'url', { placeholder: 'https://…', required: true, 'aria-label': 'Link URL' }), h('button', { type: 'submit' }, icon('plus'), 'Add link'));
  const fileForm = h('form', { class: 'stack', onsubmit: act(async (e) => {
    const file = e.target.elements.file.files[0]; if (!file) return toast('Choose a file first', true);
    if (file.size > 25 * 1024 * 1024) return toast('File is too large (max 25 MB)', true);
    const buf = await file.arrayBuffer(); const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
    await api('POST', `/api/courses/${courseId}/resources`, { type: 'FILE', title: val(e.target, 'title') || file.name, filename: file.name, mime: file.type || 'application/octet-stream', data: b64 });
    e.target.reset(); toast('File uploaded'); onChange();
  }) }, h('div', { class: 'row' }, inp('title', 'text', { placeholder: 'Title (optional)', maxlength: 160, 'aria-label': 'File title' }), h('input', { type: 'file', name: 'file', 'aria-label': 'Choose file', accept: '.pdf,.png,.jpg,.jpeg,.webp,.mp3,.mp4' })),
    h('p', { class: 'small muted' }, 'PDF, PNG, JPEG, WebP, MP3 or MP4. Max 25 MB.'), h('button', { type: 'submit' }, icon('plus'), 'Upload file'));
  return h('div', { class: 'stack' }, h('strong', {}, 'Add a resource'), linkForm, fileForm);
}

async function course(id) {
  const c = await api('GET', `/api/courses/${id}`);
  return [
    h('p', { class: 'small' }, h('a', { href: '#/courses' }, '← Courses')), h('h1', {}, c.title),
    h('div', {}, c.subject && tag(c.subject), c.level && tag(c.level), c.isPremium && tag('Premium', 'warn'), c.status !== 'PUBLISHED' && tag(c.status, 'bad'), c.enrolled && tag('Enrolled', 'ok')),
    h('p', {}, c.description || ''),
    h('div', { class: 'row' }, !c.enrolled && can('enrollment:self') && c.status === 'PUBLISHED' && h('button', { class: 'primary', onclick: act(async () => { await api('POST', `/api/courses/${id}/enroll`); toast('Enrolled'); render(); }) }, 'Enroll'),
      c.enrolled && can('enrollment:self') && h('button', { onclick: act(async () => { await api('DELETE', `/api/courses/${id}/enroll`); toast('Left course'); render(); }) }, 'Leave course'),
      c.canManage && h('a', { class: 'btn', href: `#/teach/${id}` }, 'Manage this course')),
    c.enrolled && progressBar(c.progress.percent, 'Course progress'),
    c.announcements.length > 0 && [h('h2', {}, 'Announcements'), h('ul', { class: 'list' }, c.announcements.map((a) => h('li', {}, h('strong', {}, a.title), h('div', { class: 'small muted' }, fmt(a.createdAt)), h('p', {}, a.body))))],
    h('h2', {}, 'Lessons'),
    c.lessons.length ? h('ul', { class: 'list' }, c.lessons.map((l) => h('li', { class: 'row between' }, h('span', {}, h('a', { href: `#/lesson/${l.id}` }, `${l.position}. ${l.title}`), l.summary && h('div', { class: 'small muted' }, l.summary)),
      h('span', {}, l.status !== 'PUBLISHED' && tag(l.status, 'bad'), l.isPreview && tag('Preview'), l.completed && tag('Done', 'ok'))))) : empty('No lessons yet.'),
    h('h2', {}, 'Quizzes'),
    c.quizzes.length ? h('ul', { class: 'list' }, c.quizzes.map((q) => h('li', { class: 'row between' }, h('span', {}, h('strong', {}, q.title), h('div', { class: 'small muted' }, `${q.questionCount} questions · pass at ${q.passingScorePct}%` + (q.timeLimitSeconds ? ` · ${Math.round(q.timeLimitSeconds / 60)} min` : ''))),
      q.status !== 'PUBLISHED' && tag(q.status, 'bad'), can('quiz:attempt') && q.status === 'PUBLISHED' && (c.enrolled ? h('a', { class: 'btn', href: `#/quiz/${q.id}` }, 'Start quiz') : tag('Enroll to take'))))) : empty('No quizzes yet.'),
    (c.enrolled || c.canManage) && [h('h2', {}, 'Resources'), await resourcesList(id, c.canManage)],
  ];
}

async function lesson(id) {
  const l = await api('GET', `/api/lessons/${id}`);
  const body = l.locked === 'ENROLLMENT' ? notice(h('span', {}, 'Enroll in the course to read this lesson. ', h('a', { href: `#/course/${l.courseId}` }, 'Go to course')), 'warn')
    : l.locked === 'PREMIUM' ? notice(h('span', {}, 'This lesson needs premium access. ', h('a', { href: '#/plans' }, 'See plans')), 'warn')
    : h('div', { class: 'lesson-text' }, paragraphs(l.content || 'This lesson has no content yet.'));
  return [h('p', { class: 'small' }, h('a', { href: `#/course/${l.courseId}` }, `← ${l.courseTitle}`)), h('h1', {}, l.title), l.summary && h('p', { class: 'muted' }, l.summary), body,
    !l.locked && h('div', { class: 'row' },
      can('progress:self') && (l.completed ? tag('Completed', 'ok') : h('button', { class: 'primary', onclick: act(async () => { const r = await api('POST', `/api/lessons/${id}/complete`); toast(r.xpAwarded ? `+${r.xpAwarded} XP` : 'Completed'); render(); }) }, 'Mark complete')),
      can('ai:use') && h('a', { class: 'btn', href: `#/tutor/${id}` }, 'Ask Julie about this lesson'))];
}

async function quiz(id) {
  const meta = await api('GET', `/api/quizzes/${id}`);
  if (meta.manage) return [h('h1', {}, meta.quiz.title), notice('You manage this course, so you see the full answer key. Students never receive it.'), h('ol', {}, meta.quiz.questions.map((q) => h('li', {}, q.prompt, h('ul', {}, q.options.map((o) => h('li', {}, o.text, o.isCorrect && ' ✓'))))))];
  const a = await api('POST', `/api/quizzes/${id}/attempts`);
  const form = h('form', { onsubmit: act(async () => {
    const answers = a.quiz.questions.map((q) => q.type === 'SHORT_ANSWER' ? { questionId: q.id, textAnswer: form.elements['t' + q.id].value } : { questionId: q.id, selectedOptionIds: [...form.querySelectorAll(`[name="q${q.id}"]:checked`)].map((x) => x.value) });
    const r = await api('POST', `/api/attempts/${a.attemptId}/submit`, { answers });
    root.replaceChildren(shell(resultView(a, r, id), '#/courses'));
  }) },
    a.quiz.questions.map((q, i) => h('fieldset', { class: 'q', style: null }, h('legend', {}, `${i + 1}. ${q.prompt} `, h('span', { class: 'small muted' }, `(${q.points} pt${q.points > 1 ? 's' : ''}${q.type === 'MULTIPLE_CHOICE' ? ', select all that apply' : ''})`)),
      q.type === 'SHORT_ANSWER' ? inp('t' + q.id, 'text', { maxlength: 2000, 'aria-label': 'Your answer' })
        : q.options.map((o) => h('label', { class: 'check' }, h('input', { type: q.type === 'MULTIPLE_CHOICE' ? 'checkbox' : 'radio', name: 'q' + q.id, value: o.id }), o.text)))),
    h('button', { class: 'primary', type: 'submit' }, 'Submit answers'));
  return [h('h1', {}, a.quiz.title), a.quiz.description && h('p', { class: 'muted' }, a.quiz.description), a.timeLimitSeconds && notice(`Time limit: ${Math.round(a.timeLimitSeconds / 60)} min (enforced by the server, measured from when you started).`), form];
}
function resultView(a, r, quizId) {
  const byQ = new Map(r.questions.map((x) => [x.questionId, x]));
  return [h('h1', {}, r.passed ? 'Passed' : 'Not passed yet'), h('div', { class: 'stat' }, `${r.percentage}%`), h('p', { class: 'muted' }, `${r.score} of ${r.maxScore} points`),
    r.xpAwarded > 0 && notice(`+${r.xpAwarded} XP earned. You are level ${r.level.level} (${r.level.title}).`),
    r.questions[0] && 'isCorrect' in r.questions[0] ? [h('h2', {}, 'Review'), a.quiz.questions.map((q, i) => { const x = byQ.get(q.id); return h('div', { class: 'q' }, h('div', {}, `${i + 1}. ${q.prompt} `, tag(x.isCorrect ? 'Correct' : 'Incorrect', x.isCorrect ? 'ok' : 'bad')), x.explanation && h('p', { class: 'small muted' }, x.explanation)); })] : notice('Your teacher has chosen not to reveal answers for this quiz.'),
    h('div', { class: 'row' }, h('a', { class: 'btn', href: `#/quiz/${quizId}` }, 'Try again'), h('a', { class: 'btn', href: '#/' }, 'Dashboard'))];
}

async function goals() {
  const g = await api('GET', '/api/goals');
  const taskRow = (t) => h('li', { class: 'row between' }, h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: t.status === 'DONE' || null, onchange: act(async (e) => { await api('PATCH', `/api/tasks/${t.id}`, { status: e.target.checked ? 'DONE' : 'TODO' }); render(); }) }), t.title), t.dueAt && h('span', { class: 'small muted' }, `due ${day(t.dueAt)}`));
  const goalForm = h('form', { class: 'panel stack', onsubmit: act(async (e) => { await api('POST', '/api/goals', { title: val(e.target, 'title'), targetDate: val(e.target, 'targetDate') || undefined }); render(); }) }, h('strong', {}, 'New goal'), field('Title', inp('title', 'text', { required: true, maxlength: 200 })), field('Target date (optional)', inp('targetDate', 'date')), h('button', { class: 'primary', type: 'submit' }, icon('plus'), 'Add goal'));
  const taskForm = h('form', { class: 'panel stack', onsubmit: act(async (e) => { await api('POST', '/api/tasks', { title: val(e.target, 'title'), goalId: val(e.target, 'goalId') || undefined, dueAt: e.target.elements.dueAt.value ? new Date(e.target.elements.dueAt.value).toISOString() : undefined }); render(); }) },
    h('strong', {}, 'New task'), field('Title', inp('title', 'text', { required: true, maxlength: 200 })),
    field('Goal (optional)', h('select', { name: 'goalId' }, h('option', { value: '' }, 'No goal'), g.goals.filter((x) => x.status === 'ACTIVE').map((x) => h('option', { value: x.id }, x.title)))),
    field('Due (optional)', inp('dueAt', 'datetime-local')), h('button', { class: 'primary', type: 'submit' }, icon('plus'), 'Add task'));
  return [h('h1', {}, 'Goals & tasks'), h('div', { class: 'grid' }, goalForm, taskForm),
    h('h2', {}, 'Goals'), g.goals.length ? g.goals.map((x) => h('div', { class: 'panel stack', 'data-goal': x.id }, h('div', { class: 'row between' }, h('strong', {}, x.title), h('span', {}, tag(x.status, x.status === 'COMPLETED' ? 'ok' : ''), x.targetDate && tag(`by ${x.targetDate}`))),
      x.tasks.length ? h('ul', { class: 'list' }, x.tasks.map(taskRow)) : h('div', { class: 'small muted' }, 'No tasks yet.'),
      x.status === 'ACTIVE' && h('div', {}, h('button', { onclick: act(async () => { const r = await api('PATCH', `/api/goals/${x.id}`, { status: 'COMPLETED' }); toast(r.xpAwarded ? `Goal complete! +${r.xpAwarded} XP` : 'Goal complete'); render(); }) }, 'Mark goal complete')))) : empty('No goals yet. Add your first one above.'),
    g.looseTasks.length > 0 && [h('h2', {}, 'Other tasks'), h('ul', { class: 'list panel' }, g.looseTasks.map(taskRow))]];
}

async function notifications() {
  const r = await api('GET', '/api/notifications?pageSize=50');
  return [h('div', { class: 'row between' }, h('h1', {}, 'Notifications'), r.items.some((n) => !n.read) && h('button', { onclick: act(async () => { await api('POST', '/api/notifications/read-all'); render(); }) }, 'Mark all read')),
    r.items.length ? h('ul', { class: 'list panel' }, r.items.map((n) => h('li', { class: 'row between' }, h('span', {}, n.read ? h('span', {}, n.title) : h('strong', {}, n.title), n.body && h('div', { class: 'small muted' }, n.body), h('div', { class: 'small muted' }, fmt(n.createdAt))),
      !n.read && h('button', { onclick: act(async () => { await api('POST', `/api/notifications/${n.id}/read`); render(); }) }, 'Mark read')))) : empty('Nothing here yet. Notifications appear when you finish quizzes, get announcements, or your access changes.')];
}

// ── Teacher ──
async function teach() {
  const r = await api('GET', '/api/teacher/courses');
  const f = h('form', { class: 'panel stack', onsubmit: act(async (e) => { const c = await api('POST', '/api/courses', { title: val(e.target, 'title'), subject: val(e.target, 'subject') || undefined, description: val(e.target, 'description') || undefined, isPremium: e.target.elements.isPremium.checked }); go(`#/teach/${c.id}`); }) },
    h('strong', {}, 'New course'), field('Title', inp('title', 'text', { required: true, minlength: 3, maxlength: 160 })), field('Subject', inp('subject', 'text', { maxlength: 100 })), field('Description', h('textarea', { name: 'description', maxlength: 5000 })),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'isPremium' }), 'Premium (non-preview lessons need paid access)'), h('button', { class: 'primary', type: 'submit' }, icon('plus'), 'Create draft'));
  return [h('h1', {}, 'Teaching'), r.items.length ? h('div', { class: 'grid' }, r.items.map((c) => h('div', { class: 'panel stack' }, h('a', { href: `#/teach/${c.id}` }, h('strong', {}, c.title)), h('div', {}, tag(c.status, c.status === 'PUBLISHED' ? 'ok' : 'warn'), c.isPremium && tag('Premium')), h('div', { class: 'small muted' }, `${c.lessons} lesson${c.lessons === 1 ? '' : 's'} · ${c.enrollments} student${c.enrollments === 1 ? '' : 's'}`)))) : empty('No courses yet. Create your first one below.'), h('h2', {}, 'Create'), f];
}

function quizBuilder(courseId) {
  const qs = []; const list = h('div', { class: 'stack' });
  const addQ = () => {
    const box = h('div', { class: 'panel stack' }); const opts = h('div', {});
    const state = { type: h('select', { name: 'type' }, ['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'TRUE_FALSE', 'SHORT_ANSWER'].map((t) => h('option', { value: t }, t.replace('_', ' ').toLowerCase()))), prompt: h('input', { placeholder: 'Question', maxlength: 2000, 'aria-label': 'Question' }), points: h('input', { type: 'number', min: 1, max: 100, value: 1, 'aria-label': 'Points' }), explanation: h('input', { placeholder: 'Explanation shown after submission (optional)', maxlength: 2000, 'aria-label': 'Explanation' }), rows: [] };
    const addOpt = (text = '') => { const r = { text: h('input', { value: text, maxlength: 500, placeholder: 'Option / accepted answer', 'aria-label': 'Option text' }), ok: h('input', { type: 'checkbox', 'aria-label': 'Correct' }) }; state.rows.push(r); opts.append(h('div', { class: 'row' }, r.text, h('label', { class: 'check' }, r.ok, 'correct'))); };
    state.type.addEventListener('change', () => { if (state.type.value === 'TRUE_FALSE') { state.rows.length = 0; opts.replaceChildren(); addOpt('True'); addOpt('False'); } });
    addOpt(); addOpt(); box.append(state.type, state.prompt, h('div', { class: 'row' }, h('label', { class: 'small' }, 'Points'), state.points), state.explanation, opts, h('button', { type: 'button', onclick: () => addOpt() }, 'Add option'));
    qs.push(state); list.append(box);
  };
  addQ();
  const form = h('form', { class: 'stack', onsubmit: act(async (e) => {
    const questions = qs.map((q) => ({ type: q.type.value, prompt: q.prompt.value.trim(), points: Number(q.points.value) || 1, explanation: q.explanation.value.trim() || undefined, options: q.rows.filter((r) => r.text.value.trim()).map((r) => ({ text: r.text.value.trim(), isCorrect: r.ok.checked })) }));
    await api('POST', `/api/courses/${courseId}/quizzes`, { title: val(e.target, 'title'), passingScorePct: Number(e.target.elements.passing.value), timeLimitSeconds: e.target.elements.minutes.value ? Number(e.target.elements.minutes.value) * 60 : undefined, status: e.target.elements.publish.checked ? 'PUBLISHED' : 'DRAFT', revealAnswers: e.target.elements.reveal.checked, questions });
    toast('Quiz created'); render();
  }) }, field('Quiz title', inp('title', 'text', { required: true, maxlength: 200 })),
    h('div', { class: 'row' }, field('Pass mark %', inp('passing', 'number', { value: 60, min: 0, max: 100 })), field('Time limit (minutes, optional)', inp('minutes', 'number', { min: 1, max: 240 }))),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'reveal', checked: true }), 'Reveal correct answers after submission'), h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'publish' }), 'Publish now'),
    list, h('div', { class: 'row' }, h('button', { type: 'button', onclick: addQ }, 'Add question'), h('button', { class: 'primary', type: 'submit' }, 'Create quiz')),
    h('p', { class: 'small muted' }, 'Short-answer questions: every option listed is an accepted answer (case-insensitive exact match). Questions cannot be edited after creation so past grades stay valid.'));
  return form;
}

async function teachCourse(id) {
  const c = await api('GET', `/api/courses/${id}`);
  if (!c.canManage) return [notice('You do not have permission to manage this course.', 'bad')];
  const edit = h('form', { class: 'panel stack', onsubmit: act(async (e) => { await api('PATCH', `/api/courses/${id}`, { title: val(e.target, 'title'), description: val(e.target, 'description'), subject: val(e.target, 'subject'), status: e.target.elements.status.value, isPremium: e.target.elements.isPremium.checked }); toast('Saved'); render(); }) },
    field('Title', inp('title', 'text', { value: c.title, required: true, maxlength: 160 })), field('Subject', inp('subject', 'text', { value: c.subject || '' })), field('Description', h('textarea', { name: 'description' }, c.description || '')),
    field('Status', h('select', { name: 'status' }, ['DRAFT', 'PUBLISHED', 'ARCHIVED'].map((s) => h('option', { value: s, selected: s === c.status || null }, s)))),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'isPremium', checked: c.isPremium || null }), 'Premium course'), h('button', { class: 'primary', type: 'submit' }, 'Save course'));
  const lessonForm = h('form', { class: 'panel stack', onsubmit: act(async (e) => { await api('POST', `/api/courses/${id}/lessons`, { title: val(e.target, 'title'), summary: val(e.target, 'summary') || undefined, content: e.target.elements.content.value || undefined, isPreview: e.target.elements.isPreview.checked, status: e.target.elements.publish.checked ? 'PUBLISHED' : 'DRAFT' }); toast('Lesson added'); render(); }) },
    h('strong', {}, 'Add lesson'), field('Title', inp('title', 'text', { required: true, maxlength: 200 })), field('Summary', inp('summary', 'text', { maxlength: 500 })), field('Content (blank line = new paragraph)', h('textarea', { name: 'content' })),
    h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'isPreview' }), 'Free preview (readable without premium or enrolment)'), h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'publish' }), 'Publish now'), h('button', { class: 'primary', type: 'submit' }, icon('plus'), 'Add lesson'));
  const annForm = h('form', { class: 'panel stack', onsubmit: act(async (e) => { await api('POST', `/api/courses/${id}/announcements`, { title: val(e.target, 'title'), body: val(e.target, 'body') }); toast('Announcement sent to enrolled students'); render(); }) },
    h('strong', {}, 'Announce to students'), field('Title', inp('title', 'text', { required: true, maxlength: 160 })), field('Message', h('textarea', { name: 'body', required: true, maxlength: 4000 })), h('button', { type: 'submit' }, 'Send'));
  const res = await api('GET', `/api/courses/${id}/results`);
  return [h('p', { class: 'small' }, h('a', { href: '#/teach' }, '← Teaching')), h('h1', {}, c.title), h('div', {}, tag(c.status, c.status === 'PUBLISHED' ? 'ok' : 'warn'), h('a', { class: 'small', href: `#/course/${id}` }, ' Student view')), edit,
    h('h2', {}, 'Lessons'), c.lessons.length ? h('ul', { class: 'list panel' }, c.lessons.map((l) => h('li', { class: 'row between' }, h('span', {}, `${l.position}. ${l.title} `, tag(l.status, l.status === 'PUBLISHED' ? 'ok' : 'warn'), l.isPreview && tag('Preview')),
      h('button', { onclick: act(async () => { await api('PATCH', `/api/lessons/${l.id}`, { status: l.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }); render(); }) }, l.status === 'PUBLISHED' ? 'Unpublish' : 'Publish')))) : empty('No lessons yet.'), lessonForm,
    h('h2', {}, 'Quizzes'), c.quizzes.length ? h('ul', { class: 'list panel' }, c.quizzes.map((q) => h('li', { class: 'row between' }, h('span', {}, q.title, ' ', tag(q.status, q.status === 'PUBLISHED' ? 'ok' : 'warn'), h('span', { class: 'small muted' }, ` ${q.questionCount} questions`)),
      h('span', { class: 'row' }, h('a', { class: 'btn', href: `#/quiz/${q.id}` }, 'View key'), h('a', { class: 'btn', href: `#/quiz-review/${q.id}` }, 'Review short answers'), h('button', { onclick: act(async () => { await api('PATCH', `/api/quizzes/${q.id}`, { status: q.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' }); render(); }) }, q.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'))))) : empty('No quizzes yet.'),
    h('h3', {}, 'Create a quiz'), quizBuilder(id), h('h2', {}, 'Announcements'), annForm,
    h('h2', {}, 'Resources'), await resourcesList(id, true), resourceForms(id, () => render()),
    h('h2', {}, 'Student progress'), res.items.length ? h('div', { class: 'tablewrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['Student', 'Progress', 'Quiz best scores'].map((x) => h('th', {}, x)))), h('tbody', {}, res.items.map((s) => h('tr', {}, h('td', {}, s.name, h('div', { class: 'small muted' }, s.email)), h('td', {}, `${s.progress.completedLessons}/${s.progress.totalLessons} (${s.progress.percent}%)`), h('td', {}, s.quizzes.map((q) => h('div', {}, `${q.title}: ${q.best == null ? 'not attempted' : q.best + '%'}`)))))))) : empty('No students enrolled yet.')];
}

async function quizReview(quizId) {
  const r = await api('GET', `/api/quizzes/${quizId}/short-answers`);
  const rows = h('div', { class: 'stack' });
  const draw = (items) => rows.replaceChildren(...(items.length ? items.map((x) => h('div', { class: 'panel row between' },
    h('span', {}, h('strong', {}, x.student), ` — ${x.prompt}`, h('div', {}, `Answer: “${x.answer ?? ''}”`), h('div', { class: 'small' }, x.autoCorrect ? tag('Auto-graded correct', 'ok') : tag('Auto-graded incorrect', 'warn'))),
    h('span', { class: 'row' }, h('button', { onclick: act(async () => { await api('POST', `/api/attempts/${x.attemptId}/answers/${x.questionId}/override`, { isCorrect: true }); toast('Marked correct'); const n = await api('GET', `/api/quizzes/${quizId}/short-answers`); draw(n.items); }) }, 'Mark correct'),
      h('button', { onclick: act(async () => { await api('POST', `/api/attempts/${x.attemptId}/answers/${x.questionId}/override`, { isCorrect: false }); toast('Marked incorrect'); const n = await api('GET', `/api/quizzes/${quizId}/short-answers`); draw(n.items); }) }, 'Mark incorrect')))) : [empty('No short-answer submissions yet.')]));
  draw(r.items);
  return [h('h1', {}, 'Review short answers'), h('p', { class: 'small muted' }, 'Overriding a grade recalculates the score and pass/fail for that attempt.'), rows];
}

// ── Timetable ──
// ── News ──
// ── Admin ──
// ── Developer ──
// ── Router ──

// ===================== shared helpers, charts, illustrations =====================
const timeAgo = (iso) => { const s = (Date.now() - new Date(iso).getTime()) / 1000; if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m ago`; if (s < 86400) return `${Math.floor(s / 3600)}h ago`; return `${Math.floor(s / 86400)}d ago`; };
const money = (cents, cur = 'USD') => new Intl.NumberFormat(undefined, { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(cents / 100);
const firstName = () => state.me.displayName.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0];
const fmtTime = (m) => { const h12 = ((Math.floor(m / 60) + 11) % 12) + 1; return `${String(h12).padStart(2, '0')}:${String(m % 60).padStart(2, '0')} ${m < 720 || m === 1440 ? 'AM' : 'PM'}`; };
const PALETTES = [['#3B76FF', '#7A5CFF'], ['#00B3A4', '#2B8CFF'], ['#FF8A3D', '#FF4D6A'], ['#8A5CFF', '#FF5CAB'], ['#18B26B', '#0FA3B1'], ['#FFB020', '#FF7A00']];
const hashStr = (s) => { let x = 0; for (const c of String(s)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const palette = (s) => PALETTES[hashStr(s) % PALETTES.length];
const subjectIcon = (name = '') => { const n = name.toLowerCase(); if (/math|alg|calc/.test(n)) return 'calculator'; if (/chem/.test(n)) return 'flask'; if (/phys/.test(n)) return 'atom'; if (/bio|life/.test(n)) return 'dna'; if (/geo|earth/.test(n)) return 'globe'; if (/hist/.test(n)) return 'columns'; if (/sci/.test(n)) return 'flask'; if (/art|cre|relig/.test(n)) return 'bulb'; return 'courses'; };
const thumb = (seed, iconName, small) => { const [a, b] = palette(seed); return h('div', { class: 'thumb' + (small ? ' sm' : ''), style: `--a:${a};--b:${b}` }, icon(iconName)); };
function svgEl(tagName, attrs = {}, ...kids) { const el = document.createElementNS(svgNS, tagName); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); kids.flat().filter((k) => k != null && k !== false).forEach((k) => el.append(k)); return el; }
function lineChart(values, { w = 320, h: ht = 120 } = {}) {
  const max = Math.max(1, ...values), pad = 8, n = values.length; const x = (i) => pad + (n <= 1 ? 0 : (i * (w - 2 * pad)) / (n - 1)), y = (v) => ht - 14 - (v / max) * (ht - 30);
  return svgEl('svg', { viewBox: `0 0 ${w} ${ht}`, role: 'img', 'aria-label': 'Trend chart' }, svgEl('line', { x1: pad, y1: ht - 14, x2: w - pad, y2: ht - 14, stroke: '#7A8CC0', 'stroke-opacity': '.25' }),
    n > 1 && svgEl('polyline', { points: values.map((v, i) => `${x(i)},${y(v)}`).join(' '), fill: 'none', stroke: '#7A8CFF', 'stroke-width': '2.2', 'stroke-linejoin': 'round' }), ...values.map((v, i) => svgEl('circle', { cx: x(i), cy: y(v), r: '2.6', fill: '#9AA8FF' })));
}
function donut(parts, size = 92) {
  const r = size / 2 - 9, c = 2 * Math.PI * r, total = parts.reduce((s, p) => s + p.value, 0) || 1; let off = 0;
  const svg = svgEl('svg', { viewBox: `0 0 ${size} ${size}`, width: size, height: size, role: 'img', 'aria-label': 'Plan share' }, svgEl('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: '#7A8CC0', 'stroke-opacity': '.2', 'stroke-width': '12' }));
  parts.forEach((p) => { const len = (p.value / total) * c; svg.append(svgEl('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: p.color, 'stroke-width': '12', 'stroke-dasharray': `${len} ${c - len}`, 'stroke-dashoffset': String(-off), transform: `rotate(-90 ${size / 2} ${size / 2})` })); off += len; });
  return svg;
}
const barsEl = (values, labels, heightPx = 130) => { const max = Math.max(1, ...values); return h('div', { class: 'bars', style: `height:${heightPx}px` }, values.map((v, i) => h('div', { class: 'col', title: `${labels[i]}: ${v}` }, h('i', { style: `height:${Math.max(3, (v / max) * 100)}%` }), h('span', {}, labels[i])))); };
const barLine = (pct, gold) => h('div', { class: 'bar-line' + (gold ? ' gold' : '') }, h('i', { style: `width:${Math.max(2, Math.min(100, pct))}%` }));
function robot() {
  return svgEl('svg', { viewBox: '0 0 120 120', class: 'robot', role: 'img', 'aria-label': 'Julie, the AI tutor' },
    svgEl('rect', { x: 58, y: 14, width: 4, height: 13, fill: '#3B8BFF' }), svgEl('circle', { cx: 60, cy: 12, r: 5, fill: '#3B8BFF' }),
    svgEl('rect', { x: 12, y: 44, width: 15, height: 32, rx: 7, fill: '#2B58FF' }), svgEl('rect', { x: 93, y: 44, width: 15, height: 32, rx: 7, fill: '#2B58FF' }),
    svgEl('rect', { x: 24, y: 26, width: 72, height: 62, rx: 24, fill: '#EAF1FF' }), svgEl('rect', { x: 34, y: 40, width: 52, height: 32, rx: 14, fill: '#0B1634' }),
    svgEl('circle', { cx: 49, cy: 56, r: 6, fill: '#35E0FF' }), svgEl('circle', { cx: 71, cy: 56, r: 6, fill: '#35E0FF' }),
    svgEl('path', { d: 'M52 66q8 5 16 0', stroke: '#35E0FF', 'stroke-width': '2.5', fill: 'none', 'stroke-linecap': 'round' }),
    svgEl('rect', { x: 38, y: 92, width: 44, height: 22, rx: 11, fill: '#EAF1FF' }), svgEl('path', { d: 'M60 96l7 3v5c0 3-3 5-7 6-4-1-7-3-7-6v-5z', fill: '#2B58FF' }));
}
function bookArt() {
  return svgEl('svg', { viewBox: '0 0 260 150', class: 'book', role: 'img', 'aria-label': 'Open book' },
    svgEl('defs', {}, svgEl('linearGradient', { id: 'bkg', x1: '0', y1: '0', x2: '1', y2: '1' }, svgEl('stop', { offset: '0', 'stop-color': '#5BB0FF' }), svgEl('stop', { offset: '1', 'stop-color': '#1F4FFF' }))),
    svgEl('path', { d: 'M130 38C96 20 50 18 16 32v82c34-14 80-12 114 8z', fill: 'url(#bkg)' }), svgEl('path', { d: 'M130 38c34-18 80-20 114-6v82c-34-14-80-12-114 8z', fill: 'url(#bkg)', 'fill-opacity': '.82' }),
    svgEl('path', { d: 'M130 38v84', stroke: '#CFE4FF', 'stroke-opacity': '.6', 'stroke-width': '1.5' }), svgEl('path', { d: 'M24 120c34-12 76-10 106 6 30-16 72-18 106-6', fill: 'none', stroke: '#8CC4FF', 'stroke-opacity': '.5', 'stroke-width': '2' }));
}
function logoImg(cls = 'brand-logo') { return h('img', { class: cls, src: '/logo.svg', alt: '', width: 38, height: 38 }); }
const wordmark = () => h('span', { class: 'wordmark' }, 'JULIE');
const darkOn = () => document.documentElement.getAttribute('data-theme') !== 'light';
function toggleTheme(btn) { const next = darkOn() ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', next); try { localStorage.setItem('julie_theme', next); } catch { /* private mode */ } btn?.setAttribute('aria-checked', String(next === 'dark')); }
const pageHead = (title, sub, ...right) => h('div', { class: 'welcome-bar' }, h('div', {}, h('h1', {}, title), sub && h('p', { class: 'muted', style: 'margin:0' }, sub)), right.length ? h('div', { class: 'row' }, right) : null);
const cardEl = (title, viewAll, ...kids) => h('section', { class: 'card' }, h('div', { class: 'card-head' }, h('h3', {}, title), viewAll && h('a', { class: 'view-all', href: viewAll[1] }, viewAll[0])), ...kids);
const dataTable = (heads, rows) => rows.length ? h('div', { class: 'tablewrap' }, h('table', {}, h('thead', {}, h('tr', {}, heads.map((x) => h('th', {}, x)))), h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c) => h('td', {}, c))))))) : empty('Nothing recorded yet.');
const statusRows = (items) => items.map((s) => h('div', { class: `status-row ${s.status === 'ok' ? '' : s.status}` }, h('div', { class: 'ico' }, icon({ api: 'server', database: 'database', storage: 'cloud', ai: 'ai', payments: 'plans' }[s.key] || 'server')), h('div', {}, h('b', {}, s.label), h('span', { class: 'd' }, s.detail)), h('span', { class: 'tick' }, icon(s.status === 'ok' ? 'checkcircle' : 'info'))));

// ===================== app shell =====================
const NAV = {
  student: [['progress:self', '#/', 'Dashboard', 'dashboard'], ['course:read', '#/courses', 'Courses', 'courses'], ['goal:self', '#/goals', 'Goals & Tasks', 'goal'], ['timetable:self', '#/timetable', 'Timetable', 'timetable'], ['progress:self', '#/progress', 'My Progress', 'chart'], ['ai:use', '#/tutor', 'Julie AI', 'ai']],
  teach: [['course:manage_own', '#/teach', 'Teach', 'teach']],
  admin: [['analytics:read', '#/admin', 'Overview', 'dashboard'], ['user:read_any', '#/admin/users', 'User Management', 'users'], ['subscription_plan:manage', '#/admin/subscriptions', 'Subscriptions', 'plans'], ['analytics:read', '#/admin/analytics', 'Revenue & Analytics', 'chart'], ['news:manage', '#/admin/content', 'Content Management', 'news'], ['course:manage_any', '#/admin/courses', 'Courses & Resources', 'courses'], ['analytics:read', '#/admin/ai', 'AI Tutor (Mentor AI)', 'ai'], ['feature_flag:manage', '#/admin/flags', 'Feature Management', 'flag'], ['release:manage', '#/admin/releases', 'App Updates & Releases', 'bolt'], ['user:read_any', '#/admin/developers', 'Developer Management', 'developer'], ['security:read', '#/admin/security', 'Security Center', 'shield'], ['audit:read', '#/admin/logs', 'Reports & Logs', 'file'], ['payment:read', '#/admin/payments', 'Payment Accounts', 'coins'], ['settings:manage', '#/admin/settings', 'System Settings', 'settings'], ['notification:broadcast', '#/admin/notify', 'Send Notification', 'megaphone']],
  dev: [['developer:app_manage', '#/developer', 'Overview', 'dashboard'], ['developer:app_manage', '#/developer/apps', 'My Applications', 'cloud'], ['api_key:manage_own', '#/developer/keys', 'API Keys', 'key'], ['developer:app_manage', '#/developer/usage', 'Usage & Analytics', 'chart'], ['release:read', '#/developer/releases', 'App Updates', 'bolt'], ['feature_flag:read', '#/developer/flags', 'Feature Flags', 'flag'], ['developer:app_manage', '#/developer/logs', 'Logs & Monitoring', 'file'], ['developer:app_manage', '#/developer/performance', 'Performance', 'server'], ['docs:read', '#/developer/docs', 'API Documentation', 'developer']],
  account: [['notification:self', '#/notifications', 'Notifications', 'bell'], [null, '#/news', 'News', 'news'], ['subscription:self', '#/plans', 'Plans & Payments', 'plans'], [null, '#/profile', 'Profile', 'profile'], [null, '#/settings', 'Settings', 'settings']],
};
function shell(content, current) {
  const picks = (list) => list.filter(([perm]) => !perm || can(perm));
  const groups = [['', picks(NAV.student)], ['Teaching', picks(NAV.teach)], ['Administration', can('user:read_any') ? picks(NAV.admin) : []], ['Developer', picks(NAV.dev)], ['Account', picks(NAV.account)]].filter(([, items]) => items.length);
  const all = groups.flatMap(([, items]) => items);
  const area = current.startsWith('#/admin') ? 'admin' : current.startsWith('#/developer') ? 'dev' : '';
  const closeNav = () => document.body.classList.remove('nav-open');
  const role = primaryRole();
  const sidebar = h('aside', { class: 'sidebar' },
    h('a', { class: 'brand-block', href: '#/', onclick: closeNav }, logoImg(), h('div', {}, wordmark(), h('div', { class: 'tagline-mini' }, 'LEARN · GROW · SUCCEED'))),
    h('nav', { class: 'main', 'aria-label': 'Main' }, groups.map(([label, items], gi) => [gi > 0 && groups.length > 1 ? h('div', { class: 'nav-label' }, label) : null, ...items.map(([, href, text, ic]) => h('a', { href, 'aria-current': href === current ? 'page' : null, onclick: closeNav }, icon(ic), text))])),
    h('div', { class: 'sidebar-foot' },
      h('div', { class: 'theme-row' }, h('span', { class: 'row', style: 'gap:8px' }, icon('moon'), 'Dark Mode'), h('button', { class: 'switch', role: 'switch', 'aria-checked': String(darkOn()), 'aria-label': 'Dark mode', onclick: (e) => toggleTheme(e.currentTarget) })),
      h('button', { class: 'ghost', onclick: act(async () => { await api('POST', '/api/auth/logout'); state.me = null; go('#/login'); }) }, icon('logout'), 'Sign out')));
  const badge = h('span', { class: 'badge', style: 'display:none' });
  const bell = can('notification:self') ? h('a', { class: 'bell', href: '#/notifications', 'aria-label': 'Notifications' }, icon('bell'), badge) : null;
  if (bell) api('GET', '/api/notifications?unread=1&pageSize=1').then((r) => { if (r.total > 0) { badge.textContent = r.total > 99 ? '99+' : String(r.total); badge.style.display = 'flex'; } }).catch(() => {});
  const center = area
    ? h('div', { class: 'top-center centered' }, h('div', { class: 'top-title' }, area === 'admin' ? 'Julie Admin Dashboard' : 'Julie Developer Dashboard'), h('div', { class: 'top-sub' }, area === 'admin' ? 'Full control. Real-time insights.' : 'Build. Deploy. Monitor. Improve.'))
    : h('div', { class: 'top-center' }, h('div', { class: 'top-title' }, (all.find((i) => i[1] === current) || [0, 0, 'Julie'])[2]));
  const topbar = h('header', { class: 'top' },
    h('button', { class: 'hamburger', 'aria-label': 'Open menu', onclick: () => document.body.classList.toggle('nav-open') }, icon('menu')),
    h('a', { class: 'mobile-logo', href: '#/' }, h('img', { src: '/logo.svg', alt: '' }), wordmark()), center,
    h('div', { class: 'top-right' }, bell, h('a', { class: 'user-chip', href: '#/profile', style: 'text-decoration:none;color:inherit', 'aria-label': 'Your profile' }, h('div', { class: 'user-meta' }, h('div', { class: 'user-name' }, state.me.displayName.replace(/\(.*?\)/g, '').trim()), h('div', { class: 'user-role' }, role.charAt(0) + role.slice(1).toLowerCase())), h('span', { class: 'avatar', 'aria-hidden': 'true' }, initials(state.me.displayName)))));
  const tabs = [['#/', 'Home', 'home'], ['#/search', 'Search', 'search'], ['#/courses', 'Courses', 'courses'], ['#/timetable', 'Schedule', 'timetable'], ['#/profile', 'Profile', 'profile']];
  const tabbar = can('progress:self') ? h('div', { class: 'tabbar', role: 'navigation', 'aria-label': 'Quick navigation' }, tabs.map(([href, label, ic]) => h('a', { href, 'aria-current': href === current ? 'page' : null }, icon(ic), label))) : null;
  return h('div', { class: 'app-shell' }, sidebar, h('div', { class: 'shell-overlay', onclick: closeNav }), h('div', { class: 'content-col' }, state.config?.banner ? h('div', { class: 'banner', role: 'status' }, state.config.banner) : null, topbar, h('main', { id: 'main' }, content)), tabbar);
}

// ===================== welcome + auth =====================
const markSeen = () => { try { localStorage.setItem('julie_seen', '1'); } catch { /* private mode */ } };
function welcomeView() {
  return h('div', { class: 'auth-page' }, h('div', { class: 'welcome' },
    h('img', { class: 'big', src: '/logo.svg', alt: '', width: 150, height: 150 }), wordmark(), h('span', { class: 'tagline-mini' }, 'LEARN · GROW · SUCCEED'),
    h('h1', {}, 'Welcome to Julie'), h('p', {}, 'Turn goals into progress, one step at a time.'), bookArt(),
    h('a', { class: 'btn primary block', href: '#/register', onclick: markSeen }, 'Get started'),
    h('p', { class: 'small', style: 'margin-top:14px;text-align:center' }, 'Already have an account? ', h('a', { href: '#/login', onclick: markSeen }, 'Sign in'))));
}
function validatedField(name, type, placeholder, iconName, opts, test) {
  const input = inp(name, type, { placeholder, required: true, autocomplete: opts.autocomplete, minlength: opts.minlength, 'aria-label': placeholder });
  const msg = h('div', { class: 'field-msg' }); const trail = h('div', { class: 'trail' }); const wrap = h('div', { class: 'field' }, icon(iconName), input, trail, msg);
  if (type === 'password') { const eye = h('button', { type: 'button', 'aria-label': 'Show or hide password', onclick: () => { const show = input.type === 'password'; input.type = show ? 'text' : 'password'; eye.replaceChildren(icon(show ? 'eyeoff' : 'eye')); } }, icon('eye')); trail.append(eye); }
  const check = () => {
    const v = input.value;
    if (!v) { wrap.className = 'field'; if (type !== 'password') trail.replaceChildren(); msg.textContent = ''; return; }
    const err = test(v); wrap.className = 'field ' + (err ? 'invalid' : 'valid'); msg.textContent = err || '';
    if (type !== 'password') trail.replaceChildren(h('span', { class: 'state' }, icon(err ? 'close' : 'check')));
  };
  input.addEventListener('input', check); input.addEventListener('blur', check);
  return wrap;
}
function authView(mode) {
  const reg = mode === 'register';
  const nameField = reg ? validatedField('displayName', 'text', 'Full name', 'profile', { autocomplete: 'name' }, (v) => (v.trim().length < 1 ? 'Enter your name' : '')) : null;
  const emailField = validatedField('email', 'email', 'Email address', 'mail', { autocomplete: 'email' }, (v) => (EMAIL_RE.test(v) ? '' : 'Enter a valid email address'));
  const pwField = validatedField('password', 'password', reg ? 'Password (10+ characters)' : 'Password', 'lock', { autocomplete: reg ? 'new-password' : 'current-password', minlength: reg ? 10 : 1 }, (v) => (reg && v.length < 10 ? 'At least 10 characters' : ''));
  const submitBtn = h('button', { class: 'primary block', type: 'submit', style: 'margin-top:16px;padding:13px' }, reg ? 'Create account' : 'Login');
  const errBox = h('div', {});
  const form = h('form', { onsubmit: act(async (e) => {
    errBox.replaceChildren(); submitBtn.disabled = true; const label = submitBtn.textContent; submitBtn.replaceChildren(h('span', { class: 'btn-spinner' }), reg ? 'Creating account…' : 'Signing in…');
    try {
      const body = { email: val(e.target, 'email'), password: e.target.elements.password.value, remember: e.target.elements.remember.checked };
      if (reg) body.displayName = val(e.target, 'displayName');
      state.me = await api('POST', reg ? '/api/auth/register' : '/api/auth/login', body); markSeen(); go('#/');
    } catch (err) { errBox.replaceChildren(notice(err.message, 'bad')); submitBtn.disabled = false; submitBtn.replaceChildren(label); }
  }) }, nameField, emailField, pwField, h('label', { class: 'check', style: 'margin-top:14px' }, h('input', { type: 'checkbox', name: 'remember', checked: true }), 'Remember me'), errBox, submitBtn);
  return h('div', { class: 'auth-page' }, h('div', { class: 'auth' },
    h('div', { class: 'auth-logo' }, h('img', { src: '/logo.svg', alt: '', width: 76, height: 76 }), wordmark()),
    h('h1', {}, reg ? 'Create your account' : 'Welcome Back!'), h('p', { class: 'sub' }, reg ? 'Start your learning journey with Julie.' : 'Sign in to continue your learning journey'), form,
    h('p', { class: 'small', style: 'text-align:center;margin-top:18px' }, reg ? 'Already have an account? ' : "Don't have an account? ", h('a', { href: reg ? '#/login' : '#/register' }, reg ? 'Sign in' : 'Sign up'))));
}

// ===================== student screens =====================
function nextClass(items) {
  const now = new Date(); const mins = now.getHours() * 60 + now.getMinutes();
  for (let off = 0; off < 7; off++) { const day = (now.getDay() + off) % 7; const list = items.filter((x) => x.dayOfWeek === day && (off > 0 || x.endMinute > mins)).sort((a, b) => a.startMinute - b.startMinute); if (list.length) return { entry: list[0], off, now: off === 0 && list[0].startMinute <= mins }; }
  return null;
}
const FULL_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const ttCard = (x, tagEl) => h('div', { class: 'tt-card', style: `--accent:${palette(x.courseTitle || x.title)[0]}` }, h('div', { class: 'tt-icon' }, icon(subjectIcon(x.courseTitle || x.title))), h('div', { class: 'tt-main' }, h('b', {}, x.title), h('span', {}, `${fmtTime(x.startMinute)} - ${fmtTime(x.endMinute)}`), x.location && h('span', {}, x.location)), tagEl);

async function dashboard() {
  const [d, g, subj, tt] = await Promise.all([api('GET', '/api/dashboard'), api('GET', '/api/goals'), api('GET', '/api/subjects'), can('timetable:self') ? api('GET', '/api/timetable') : Promise.resolve({ items: [] })]);
  const m = d.me, lv = m.level, acc = m.access;
  const tasks = [...g.looseTasks, ...g.goals.flatMap((x) => x.tasks)].filter((t) => t.status !== 'CANCELLED');
  const done = tasks.filter((t) => t.status === 'DONE').length; const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
  const mine = new Set(d.courses.map((c) => c.subject).filter(Boolean)); const nc = nextClass(tt.items); const first = d.courses.find((c) => c.nextLesson);
  const tasksCard = h('section', { class: 'card task-card' }, h('div', { class: 'head' }, h('h3', { style: 'margin:0' }, 'Your Tasks'), h('span', { class: 'done-chip' }, icon('checkcircle'), `${done}/${tasks.length} Completed`)), h('progress', { value: pct, max: 100, 'aria-label': 'Tasks completed' }),
    h('div', { class: 'foot' }, h('span', {}, tasks.length ? `${done} of ${tasks.length} tasks completed` : 'No tasks yet'), h('b', {}, `${pct}%`)), tasks.length === 0 && h('p', { class: 'small' }, h('a', { href: '#/goals' }, 'Add a goal or task')));
  const continueCard = first ? h('section', { class: 'card row between' }, h('div', {}, h('div', { class: 'label' }, 'Continue learning'), h('b', {}, first.nextLesson.title), h('div', { class: 'small muted' }, first.title)), h('a', { class: 'btn primary', href: `#/lesson/${first.nextLesson.id}` }, icon('courses'), 'Continue')) : h('section', { class: 'card row between' }, h('div', {}, h('div', { class: 'label' }, 'Get started'), h('b', {}, d.courses.length ? 'You are all caught up' : 'Pick your first course')), h('a', { class: 'btn primary', href: '#/courses' }, 'Browse courses'));
  const subjectsCard = cardEl('Subjects Overview', ['View all', '#/courses'], subj.items.length ? h('div', { class: 'tile-grid' }, subj.items.slice(0, 8).map((s) => h('a', { class: 'tile' + (mine.has(s.name) ? ' on' : ''), href: `#/courses?subject=${encodeURIComponent(s.name)}` }, icon(subjectIcon(s.name)), s.name))) : h('p', { class: 'small muted' }, 'No subjects have been added yet.'));
  const ttCardEl = cardEl('My Timetable', ['View all', '#/timetable'], nc ? ttCard(nc.entry, h('span', { class: 'tag info' }, nc.off === 0 ? (nc.now ? 'Now' : 'Upcoming') : FULL_DAYS[nc.entry.dayOfWeek])) : h('p', { class: 'small muted' }, 'Nothing scheduled yet. ', h('a', { href: '#/timetable' }, 'Add a class')));
  const stat = (accent, ic, label, big, sub) => h('div', { class: 'stat-card', style: `--accent:${accent}` }, h('div', { class: 'stat-icon' }, icon(ic)), h('div', {}, h('div', { class: 'label' }, label), h('div', { class: 'stat' }, big), sub && h('div', { class: 'small muted' }, sub)));
  const levelCard = h('div', { class: 'stat-card', style: '--accent:var(--brand)' }, ring(lv.progressPct, 58, 'var(--brand)'), h('div', {}, h('div', { class: 'label' }, 'Level'), h('div', { class: 'stat' }, `${lv.level} · ${lv.title}`), h('div', { class: 'small muted' }, `${lv.totalXp} XP` + (lv.xpForNextLevel ? ` — ${lv.xpForNextLevel - lv.xpIntoLevel} to next level` : ' — top level'))));
  return [h('div', { class: 'greeting' }, h('h1', {}, `Hello, ${firstName()}!`), h('p', {}, "Let's keep learning today.")),
    h('div', { class: 'grid' }, h('div', { class: 'stack' }, tasksCard, continueCard, subjectsCard), h('div', { class: 'stack' }, ttCardEl, levelCard, stat('var(--ember)', 'flame', 'Study streak', `${m.streak.currentDays} day${m.streak.currentDays === 1 ? '' : 's'}`, `Longest: ${m.streak.longestDays} days`), stat('var(--emerald)', 'plans', 'Access', acc.planCode || (acc.source === 'GRANT' ? 'Admin grant' : 'Free'), acc.hasPremiumAccess ? (acc.neverExpires ? 'Premium, no expiry' : `Premium until ${day(acc.expiresAt)}`) : 'Free access')))];
}

async function courses() {
  const subject = new URLSearchParams(location.hash.split('?')[1] || '').get('subject') || '';
  const r = await api('GET', `/api/courses?pageSize=100${subject ? '&subject=' + encodeURIComponent(subject) : ''}`);
  let tab = 'all', q = ''; const list = h('div', { class: 'stack' });
  const tabs = h('div', { class: 'subtabs', role: 'tablist' });
  const draw = () => {
    tabs.replaceChildren(...[['all', 'All Courses'], ['mine', 'My Courses'], ['done', 'Completed']].map(([k, label]) => h('button', { role: 'tab', 'aria-selected': String(tab === k), onclick: () => { tab = k; draw(); } }, label)));
    const items = r.items.filter((c) => (tab === 'all' || (tab === 'mine' && c.enrolled) || (tab === 'done' && c.enrollmentStatus === 'COMPLETED')) && (!q || `${c.title} ${c.subject || ''}`.toLowerCase().includes(q)));
    list.replaceChildren(...(items.length ? items.map((c) => h('div', { class: 'course-row' }, thumb(c.subject || c.title, subjectIcon(c.subject || c.title), true),
      h('div', { class: 'meta' }, h('a', { href: `#/course/${c.id}` }, c.title), h('span', { class: 'small muted' }, c.teacher ? c.teacher.replace(/\(.*?\)/g, '').trim() : (c.subject || '')), c.isPremium && tag('Premium', 'warn'), c.enrolled && h('div', { class: 'pct' }, barLine(c.progress), h('span', {}, `${c.progress}%`))),
      c.enrollmentStatus === 'COMPLETED' ? tag('Completed', 'ok') : c.enrolled ? h('a', { class: 'pill-go', href: `#/course/${c.id}` }, 'Continue') : (can('enrollment:self') ? h('button', { onclick: act(async () => { await api('POST', `/api/courses/${c.id}/enroll`); toast('Enrolled'); r.items.find((x) => x.id === c.id).enrolled = true; r.items.find((x) => x.id === c.id).progress = 0; draw(); }) }, 'Enroll') : null))) : [empty(q ? 'No courses match your search.' : tab === 'all' ? 'No published courses yet.' : 'Nothing here yet.')]));
  };
  draw();
  return [h('div', { class: 'welcome-bar' }, h('h1', {}, subject ? `Courses · ${subject}` : 'Courses'), h('a', { class: 'btn ghost', href: '#/search', 'aria-label': 'Search' }, icon('search'))), tabs,
    h('input', { type: 'search', placeholder: 'Filter courses', 'aria-label': 'Filter courses', style: 'margin-bottom:12px', oninput: (e) => { q = e.target.value.trim().toLowerCase(); draw(); } }), list];
}

async function tutor(lessonId) {
  const hist = await api('GET', '/api/ai/history'); let convo = hist.conversationId;
  const log = h('div', { class: 'chat', 'aria-live': 'polite' }); const usage = h('div', { class: 'small muted', style: 'text-align:center;margin-top:8px' }); const starters = h('div', {});
  const showUsage = (u) => { usage.textContent = u.dailyLimit === null ? `${u.usedToday} messages today (unlimited)` : `${u.usedToday} of ${u.dailyLimit} messages used today`; };
  const add = (role, content) => { log.append(h('div', { class: 'msg ' + role.toLowerCase() }, content)); log.scrollTop = log.scrollHeight; };
  showUsage(hist.usage); hist.messages.forEach((mm) => add(mm.role, mm.content));
  const send = async (message) => {
    starters.replaceChildren(); add('USER', message);
    try { const r = await api('POST', '/api/ai/chat', { message, conversationId: convo, lessonId }); convo = r.conversationId; add('ASSISTANT', r.reply); showUsage(r.usage); }
    catch (err) { log.append(h('div', { class: 'notice bad' }, err.message)); }
  };
  if (!hist.messages.length) { add('ASSISTANT', `Hello, ${firstName()}!\nWhat do you want to learn today?`); starters.append(...['Explain photosynthesis', 'How does the human heart work?', 'Help me understand fractions'].map((t) => h('button', { class: 'suggest', onclick: () => send(t) }, t))); }
  const form = h('form', { class: 'composer', onsubmit: (e) => { e.preventDefault(); const v = e.target.elements.message.value.trim(); if (!v) return; e.target.reset(); send(v); } }, h('input', { name: 'message', placeholder: 'Ask me anything…', maxlength: 2000, required: true, 'aria-label': 'Message', autocomplete: 'off' }), h('button', { type: 'submit', 'aria-label': 'Send' }, icon('send')));
  return [h('div', { class: 'tutor-head' }, robot(), h('h2', {}, 'Julie'), h('div', { class: 'muted small' }, 'AI Learning Assistant'), hist.configured && h('div', { class: 'online' }, h('i'), 'Online')),
    lessonId && notice('Julie can see the lesson you opened this from, so you can ask about it directly.'),
    !hist.configured && notice('Julie AI is not configured on this server yet, so messages cannot be answered. An administrator needs to set AI_PROVIDER, AI_API_KEY and AI_MODEL.', 'warn'),
    h('div', { class: 'card' }, log, starters), usage, h('div', { style: 'margin-top:12px' }, form), h('p', { class: 'small faint', style: 'text-align:center' }, 'Julie explains and guides. She will not just hand over answers to quizzes.')];
}

async function timetable() {
  const [r, dash] = await Promise.all([api('GET', '/api/timetable'), api('GET', '/api/dashboard')]); const myCourses = dash.courses;
  const SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; let sel = new Date(); sel.setHours(0, 0, 0, 0); const box = h('div', {});
  const monday = (d) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const draw = () => {
    const start = monday(sel); const days = Array.from({ length: 7 }, (_, i) => { const x = new Date(start); x.setDate(start.getDate() + i); return x; });
    const isToday = sel.toDateString() === new Date().toDateString(); const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const shift = (n) => () => { sel = new Date(sel); sel.setDate(sel.getDate() + n); draw(); };
    const entries = r.items.filter((x) => x.dayOfWeek === sel.getDay()).sort((a, b) => a.startMinute - b.startMinute);
    box.replaceChildren(
      h('div', { class: 'row between' }, h('button', { class: 'icon-btn', 'aria-label': 'Previous week', onclick: shift(-7) }, icon('back')), h('b', {}, sel.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })), h('button', { class: 'icon-btn', 'aria-label': 'Next week', onclick: shift(7) }, icon('chevron'))),
      h('div', { class: 'week' }, days.map((d) => h('button', { class: 'wd' + (d.toDateString() === sel.toDateString() ? ' on' : ''), 'aria-label': d.toDateString(), onclick: () => { sel = d; draw(); } }, h('span', {}, SHORT[d.getDay()]), h('b', {}, d.getDate())))),
      h('div', { class: 'stack' }, entries.length ? entries.map((x) => ttCard(x, h('span', { class: 'row', style: 'gap:6px' }, isToday && h('span', { class: 'tag ' + (x.endMinute <= nowMin ? '' : x.startMinute <= nowMin ? 'ok' : 'info') }, x.endMinute <= nowMin ? 'Done' : x.startMinute <= nowMin ? 'Now' : 'Upcoming'),
        h('button', { class: 'danger icon-btn', 'aria-label': 'Remove entry', onclick: act(async () => { await api('DELETE', `/api/timetable/${x.id}`); render(); }) }, icon('trash'))))) : [empty(`Nothing scheduled for ${FULL_DAYS[sel.getDay()]}.`)]));
  };
  draw();
  const form = h('form', { class: 'card stack', style: 'margin-top:20px', onsubmit: act(async (e) => {
    const [sh, sm] = e.target.elements.start.value.split(':').map(Number); const [eh, em] = e.target.elements.end.value.split(':').map(Number);
    await api('POST', '/api/timetable', { title: val(e.target, 'title'), dayOfWeek: Number(e.target.elements.day.value), startMinute: sh * 60 + sm, endMinute: eh * 60 + em, courseId: e.target.elements.course.value || undefined, location: val(e.target, 'location') || undefined }); render();
  }) }, h('strong', {}, 'Add to timetable'), h('div', { class: 'row' }, field('Day', h('select', { name: 'day' }, FULL_DAYS.map((d, i) => h('option', { value: i }, d)))), field('Start', inp('start', 'time', { required: true })), field('End', inp('end', 'time', { required: true }))),
    field('Title', inp('title', 'text', { required: true, maxlength: 120 })), field('Course (optional)', h('select', { name: 'course' }, h('option', { value: '' }, 'None'), myCourses.map((c) => h('option', { value: c.id }, c.title)))), field('Location (optional)', inp('location', 'text', { maxlength: 120 })), h('button', { class: 'primary', type: 'submit' }, icon('plus'), 'Add'));
  return [h('h1', {}, 'My Timetable'), box, form];
}

async function news() {
  const [cats, r] = await Promise.all([fetch('/api/news/categories').then((x) => x.json()), fetch('/api/news?pageSize=50').then((x) => x.json())]);
  let cat = ''; const list = h('div', { class: 'stack' }); const chips = h('div', { class: 'chips' });
  const draw = () => {
    chips.replaceChildren(...[{ slug: '', name: 'All' }, ...cats.items].map((c) => h('button', { class: 'chip', 'aria-pressed': String(cat === c.slug), onclick: () => { cat = c.slug; draw(); } }, c.name)));
    const items = r.items.filter((n) => !cat || n.category === cat);
    list.replaceChildren(...(items.length ? items.map((n) => h('article', { class: 'news-card' }, h('div', { class: 'body' }, h('div', { class: 'cat-label', style: `--c:${palette(n.category || 'news')[0]}` }, n.categoryName || 'News'), h('h3', {}, n.title), n.summary && h('p', { class: 'small muted', style: 'margin:0 0 4px' }, n.summary), h('div', { class: 'when' }, n.publishedAt ? timeAgo(n.publishedAt) : '')), thumb(n.category || n.title, 'news'))) : [empty('No news yet.')]));
  };
  draw();
  return [h('h1', {}, 'News & Learning Updates'), chips, list];
}

async function progress() {
  const p = await api('GET', '/api/progress');
  return [h('h1', {}, 'My Progress'), h('div', { class: 'grid' },
    h('section', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Overall Progress'), h('div', { style: 'display:flex;justify-content:center;margin:8px 0' }, (() => { const r = ring(p.overall.percent, 150, 'var(--brand)'); r.querySelector('.ring-label').replaceChildren(h('span', { style: 'font-size:1.8rem' }, `${p.overall.percent}%`), h('small', {}, 'Completed')); return r; })()),
      h('div', { class: 'mini-stats' }, h('div', {}, h('span', {}, 'Courses'), h('b', {}, p.courses)), h('div', {}, h('span', {}, 'Completed'), h('b', {}, p.completedCourses)), h('div', {}, h('span', {}, 'Quizzes passed'), h('b', {}, p.quizzesPassed))),
      h('p', { class: 'small muted', style: 'text-align:center' }, `${p.overall.completedLessons} of ${p.overall.totalLessons} lessons in your courses`)),
    h('div', { class: 'stack' }, h('section', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Weekly Activity'), barsEl(p.week.map((d) => d.count), p.week.map((d) => d.label)), h('p', { class: 'small muted' }, 'Lessons completed and quizzes submitted per day.')),
      h('section', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'XP This Week'), h('div', { class: 'stat' }, `${p.xpWeek} XP`), h('div', { class: 'chart-box' }, lineChart(p.xpLast7.map((x) => x.xp), { h: 90 })), h('p', { class: 'small muted' }, 'Time spent is not tracked, so this shows the XP you earned over the last 7 days.'))))];
}

async function plans() {
  const [p, mine] = await Promise.all([api('GET', '/api/subscriptions/plans'), api('GET', '/api/subscriptions/mine')]); const a = mine.access;
  const planName = p.items.find((x) => x.code === a.planCode)?.name || (a.source === 'GRANT' ? 'Admin-granted access' : 'Free');
  const benefits = [a.hasPremiumAccess ? 'Access to all courses, including premium' : 'Access to free courses and lesson previews', a.aiDailyMessageLimit === null ? 'Julie AI: unlimited messages' : `Julie AI: ${a.aiDailyMessageLimit} messages a day (${mine.aiUsedToday} used today)`, a.neverExpires ? 'No expiry' : `Valid until ${day(a.expiresAt)}`];
  return [h('h1', {}, 'Payments & Subscription'), h('div', { class: 'grid' }, h('div', { class: 'stack' },
    h('section', { class: 'card' }, h('div', { class: 'label' }, 'Current Plan'), h('div', { class: 'row between', style: 'margin-top:8px' }, h('div', {}, h('div', { class: 'stat' }, planName), h('div', { class: 'small muted' }, `Source: ${a.source.toLowerCase()}`)), h('span', { class: 'row' }, a.hasPremiumAccess ? tag('Premium', 'ok') : tag('Free tier'), tag('Active', 'ok')))),
    h('section', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Plan Benefits'), h('ul', { class: 'check-list' }, benefits.map((b) => h('li', {}, icon('check'), b)))),
    mine.trialAvailable && h('div', { class: 'notice' }, h('div', {}, 'Try premium free for 7 days.'), h('div', { style: 'margin-top:8px' }, h('button', { class: 'gold', onclick: act(async () => { await api('POST', '/api/subscriptions/trial'); toast('Trial started'); render(); }) }, 'Start free trial')))),
    h('div', { class: 'stack' }, h('section', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Payment Methods'), [['MTN', 'MTN Mobile Money', '#FFC42E'], ['Airtel', 'Airtel Money', '#FF3B3B'], ['Card', 'Visa / Mastercard', '#5B8CFF']].map(([logo, label, color]) => h('div', { class: 'pay-row' }, h('div', { class: 'pay-logo', style: `background:${color};color:#111` }, logo), h('div', { style: 'flex:1' }, label), p.paymentsConfigured ? tag('Available', 'ok') : tag('Not connected'))),
      !p.paymentsConfigured && h('p', { class: 'small muted' }, 'Online payment is not connected on this server yet. An administrator can grant access, and the free trial works.')))),
    h('h2', {}, 'Available plans'), h('div', { class: 'grid' }, p.items.filter((x) => x.code !== 'TRIAL').map((x) => h('div', { class: 'card stack' }, h('strong', {}, x.name), h('div', { class: 'stat' }, x.priceCents ? `${(x.priceCents / 100).toFixed(2)} ${x.currency}` : 'Free'), h('div', { class: 'small muted' }, x.interval === 'NONE' ? 'No billing' : `per ${x.interval.toLowerCase()}`, ` · ${x.aiDailyLimit ?? 'unlimited'} AI messages/day`),
      x.priceCents > 0 && h('button', { class: 'primary', onclick: act(async () => { const rr = await api('POST', '/api/payments/checkout', { planCode: x.code }); toast(rr.message, true); }) }, 'Purchase'))))];
}

const BADGE_STYLE = { starter: ['#FFB020', '#FF8A00', 'star'], first_steps: ['#35C8FF', '#2B58FF', 'courses'], consistent: ['#3B76FF', '#2B3FE0', 'shield'], quiz_ace: ['#8A5CFF', '#FF5CAB', 'trophy'], finisher: ['#18B26B', '#0FA3B1', 'checkcircle'], curious: ['#FF8A3D', '#FF4D6A', 'ai'] };
async function profile() {
  state.me = await api('GET', '/api/auth/me'); const [b] = await Promise.all([api('GET', '/api/badges')]); const m = state.me, lv = m.level; let all = false; const grid = h('div', { class: 'badge-grid' });
  const drawBadges = () => { const items = all ? b.items : b.items.filter((x) => x.earned).slice(0, 6); grid.replaceChildren(...(items.length ? items.map((x) => { const [c1, c2, ic] = BADGE_STYLE[x.key] || ['#FFB020', '#FF8A00', 'star']; return h('div', { class: 'badge-tile' + (x.earned ? '' : ' locked'), style: `--a:${c1};--b:${c2}` }, h('div', { class: 'ico' }, icon(x.earned ? ic : 'lock')), h('b', {}, x.name), h('span', {}, x.description)); }) : [empty('No badges yet. Complete a lesson to earn your first.')])); };
  drawBadges();
  return [h('h1', {}, 'My Profile'), h('div', { class: 'card profile-top' }, h('span', { class: 'avatar' }, initials(m.displayName)), h('div', { style: 'flex:1;min-width:0' }, h('h2', { style: 'margin:0' }, m.displayName.replace(/\(.*?\)/g, '').trim()), h('div', {}, h('span', { class: 'lvl-chip' }, icon('star'), `Level ${lv.level} · ${lv.title}`)), h('div', { class: 'small muted' }, lv.xpForNextLevel ? `XP ${lv.xpIntoLevel} / ${lv.xpForNextLevel}` : `${lv.totalXp} XP`), barLine(lv.progressPct, true), h('div', { style: 'margin-top:8px' }, m.roles.map((r) => tag(r, `role-${r.toLowerCase()}`))))),
    h('div', { class: 'grid', style: 'margin-top:16px' }, h('div', { class: 'stat-card', style: '--accent:var(--ember)' }, h('div', { class: 'stat-icon' }, icon('flame')), h('div', {}, h('div', { class: 'label' }, 'Study Streak'), h('div', { class: 'stat' }, `${m.streak.currentDays} day${m.streak.currentDays === 1 ? '' : 's'}`))), h('div', { class: 'stat-card', style: '--accent:var(--brand)' }, h('div', { class: 'stat-icon' }, icon('shield')), h('div', {}, h('div', { class: 'label' }, 'Badges'), h('div', { class: 'stat' }, `${b.earned} earned`)))),
    h('div', { class: 'row between', style: 'margin-top:22px' }, h('h2', { style: 'margin:0' }, 'Badges'), h('a', { class: 'view-all', href: '#/profile', onclick: (e) => { e.preventDefault(); all = !all; e.target.textContent = all ? 'Show less' : 'View all'; drawBadges(); } }, 'View all')), h('div', { style: 'margin-top:12px' }, grid),
    h('div', { style: 'margin-top:20px' }, h('a', { class: 'btn', href: '#/settings' }, icon('settings'), 'Settings'))];
}

async function settings() {
  const m = state.me; const prefs = can('notification:self') ? (await api('GET', '/api/notification-preferences')).items : []; const holder = h('div', {}); let open = '';
  const panels = {
    personal: () => h('form', { class: 'card stack', onsubmit: act(async (e) => { state.me = await api('PATCH', '/api/profile', { displayName: val(e.target, 'displayName'), timezone: val(e.target, 'timezone') }); toast('Saved'); render(); }) }, field('Display name', inp('displayName', 'text', { value: m.displayName, required: true, maxlength: 80 })), field('Time zone (used for streak days)', inp('timezone', 'text', { value: m.timezone, placeholder: Intl.DateTimeFormat().resolvedOptions().timeZone })), h('p', { class: 'small muted' }, `Signed in as ${m.email}`), h('button', { class: 'primary', type: 'submit' }, 'Save')),
    password: () => h('form', { class: 'card stack', onsubmit: act(async (e) => { await api('POST', '/api/auth/change-password', { currentPassword: e.target.elements.current.value, newPassword: e.target.elements.next.value }); e.target.reset(); toast('Password changed. Other devices were signed out.'); }) }, field('Current password', inp('current', 'password', { required: true, autocomplete: 'current-password' })), field('New password (10+ characters)', inp('next', 'password', { required: true, minlength: 10, autocomplete: 'new-password' })), h('button', { class: 'primary', type: 'submit' }, 'Change password')),
    notify: () => h('div', { class: 'card' }, prefs.map((x) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: x.enabled || null, onchange: act(async (e) => { await api('PATCH', `/api/notification-preferences/${x.category}`, { enabled: e.target.checked }); }) }), x.category.charAt(0) + x.category.slice(1).toLowerCase()))),
  };
  const rows = [['personal', 'Personal Information', 'profile'], ['password', 'Change Password', 'lock'], can('notification:self') && ['notify', 'Notification Settings', 'bell']].filter(Boolean);
  const draw = () => holder.replaceChildren(...[h('div', { class: 'settings-group' }, 'Account'), ...rows.flatMap(([k, label, ic]) => [h('button', { class: 'srow', 'aria-expanded': String(open === k), onclick: () => { open = open === k ? '' : k; draw(); } }, icon(ic), h('span', { class: 'grow' }, label), icon('chevron')), open === k ? h('div', { style: 'margin:-2px 0 10px' }, panels[k]()) : null]),
    h('div', { class: 'settings-group' }, 'Security'), h('button', { class: 'srow', onclick: act(async () => { const r = await api('POST', '/api/auth/logout-others'); toast(r.signedOut ? `Signed out of ${r.signedOut} other session${r.signedOut === 1 ? '' : 's'}` : 'No other sessions were active'); }) }, icon('logout'), h('span', { class: 'grow' }, 'Sign out of other devices')),
    h('div', { class: 'settings-group' }, 'Other'), h('div', { class: 'srow' }, icon('moon'), h('span', { class: 'grow' }, 'Dark Mode'), h('button', { class: 'switch', role: 'switch', 'aria-checked': String(darkOn()), 'aria-label': 'Dark mode', onclick: (e) => toggleTheme(e.currentTarget) }))].filter(Boolean));
  draw(); return [h('h1', {}, 'Settings'), holder];
}

async function search() {
  const out = h('div', { class: 'stack' }); let timer;
  const group = (title, items, render1) => items.length ? h('section', { class: 'card' }, h('h3', { style: 'margin-top:0' }, title), h('ul', { class: 'list' }, items.map((x) => h('li', {}, render1(x))))) : null;
  const run = async (q) => { if (q.length < 2) { out.replaceChildren(h('p', { class: 'muted small' }, 'Type at least two characters to search courses, lessons and news.')); return; }
    const r = await api('GET', `/api/search?q=${encodeURIComponent(q)}`); const parts = [group('Courses', r.courses, (c) => h('a', { href: `#/course/${c.id}` }, c.title, c.subject && h('span', { class: 'small muted' }, ` · ${c.subject}`))), group('Lessons', r.lessons, (l) => h('a', { href: `#/lesson/${l.id}` }, l.title, h('span', { class: 'small muted' }, ` · ${l.courseTitle}`))), group('News', r.news, (n) => h('a', { href: '#/news' }, n.title))].filter(Boolean);
    out.replaceChildren(...(parts.length ? parts : [empty(`No results for “${q}”.`)])); };
  const input = h('input', { type: 'search', placeholder: 'Search courses, lessons and news', 'aria-label': 'Search', autofocus: true, oninput: (e) => { clearTimeout(timer); timer = setTimeout(() => run(e.target.value.trim()).catch((err) => toast(err.message, true)), 250); } });
  run(''); return [h('h1', {}, 'Search'), input, h('div', { style: 'margin-top:14px' }, out)];
}

// ===================== admin console =====================
async function usersTab() {
  const wrap = h('div', { class: 'stack' }); const detail = h('div', {}); let q = ''; const list = h('div', {});
  const loadList = async () => { const r = await api('GET', `/api/admin/users?pageSize=50${q ? '&q=' + encodeURIComponent(q) : ''}`);
    list.replaceChildren(dataTable(['Name', 'Email', 'Roles', 'Status', ''], r.items.map((u) => [u.displayName, u.email, u.roles.map((x) => tag(x, `role-${x.toLowerCase()}`)), tag(u.status, u.status === 'ACTIVE' ? 'ok' : 'bad'), h('button', { onclick: act(async () => { await openUser(u.id); }) }, 'Manage')]))); };
  async function openUser(uid) {
    const u = await api('GET', `/api/admin/users/${uid}`); const ROLES = ['STUDENT', 'TEACHER', 'ADMIN', 'DEVELOPER']; const reload = async () => { await loadList(); await openUser(uid); };
    detail.replaceChildren(h('div', { class: 'panel stack', style: 'margin-top:16px' }, h('h3', {}, `${u.displayName} — ${u.email}`),
      h('div', {}, 'Roles: ', u.roles.map((r) => h('span', { class: `tag role-${r.toLowerCase()}` }, r, ' ', h('button', { class: 'danger icon-btn', 'aria-label': `Remove ${r}`, onclick: act(async () => { if (!confirm(`Remove ${r} from ${u.email}?`)) return; await api('DELETE', `/api/admin/users/${uid}/roles/${r}`); await reload(); }) }, icon('close'))))),
      h('form', { class: 'row', onsubmit: act(async (e) => { await api('POST', `/api/admin/users/${uid}/roles`, { role: e.target.elements.role.value, reason: val(e.target, 'reason') || undefined }); toast('Role granted'); await reload(); }) }, h('select', { name: 'role', 'aria-label': 'Role' }, ROLES.filter((r) => !u.roles.includes(r)).map((r) => h('option', { value: r }, r))), h('input', { name: 'reason', placeholder: 'Reason (optional)', 'aria-label': 'Reason' }), h('button', { type: 'submit' }, 'Grant role')),
      h('div', {}, 'Account: ', tag(u.status, u.status === 'ACTIVE' ? 'ok' : 'bad'), ' ', h('button', { onclick: act(async () => { const next = u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'; if (!confirm(`Set ${u.email} to ${next}?`)) return; await api('PATCH', `/api/admin/users/${uid}/status`, { status: next }); await reload(); }) }, u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate')),
      h('div', { class: 'small muted' }, `Effective access: ${u.access.source} · ${u.access.hasPremiumAccess ? 'premium' : 'free'} · ${u.access.neverExpires ? 'no expiry' : 'until ' + fmt(u.access.expiresAt)}`),
      h('h3', {}, 'Access grants'), u.grants.length ? h('ul', { class: 'list' }, u.grants.map((g) => h('li', { class: 'row between' }, h('span', {}, tag(g.type), g.revokedAt ? tag('revoked', 'bad') : tag('active', 'ok'), ` ${g.reason}`, h('div', { class: 'small muted' }, `${g.expiresAt ? 'until ' + fmt(g.expiresAt) : 'no expiry'}${g.revokeReason ? ' · revoked: ' + g.revokeReason : ''}`)), !g.revokedAt && h('button', { class: 'danger', onclick: act(async () => { const reason = prompt('Reason for revoking?'); if (!reason || reason.length < 3) return; await api('POST', `/api/admin/grants/${g.id}/revoke`, { reason }); await reload(); }) }, 'Revoke')))) : h('div', { class: 'small muted' }, 'No grants.'),
      can('access_grant:manage') && h('form', { class: 'stack', onsubmit: act(async (e) => { const t = e.target.elements.type.value; await api('POST', `/api/admin/users/${uid}/grants`, { type: t, reason: val(e.target, 'reason'), expiresAt: t === 'TIMED' ? new Date(e.target.elements.expiresAt.value).toISOString() : undefined }); toast('Access granted'); await reload(); }) },
        h('strong', {}, 'Grant access'), h('div', { class: 'row' }, h('select', { name: 'type', 'aria-label': 'Grant type' }, h('option', { value: 'TIMED' }, 'Timed'), h('option', { value: 'UNLIMITED' }, 'Unlimited')), inp('expiresAt', 'datetime-local', { 'aria-label': 'Expires' })), inp('reason', 'text', { placeholder: 'Reason (required)', required: true, minlength: 3, maxlength: 300, 'aria-label': 'Reason' }), h('button', { type: 'submit' }, 'Grant'))));
  }
  wrap.append(h('form', { class: 'row', onsubmit: act(async (e) => { q = val(e.target, 'q'); await loadList(); }) }, h('input', { name: 'q', type: 'search', placeholder: 'Search users', 'aria-label': 'Search users', style: 'flex:1;min-width:200px' }), h('button', { type: 'submit' }, 'Search')), list, detail);
  await loadList(); return wrap;
}
async function plansTab() {
  const p = await api('GET', '/api/admin/plans'); const wrap = h('div', { class: 'grid' });
  wrap.append(...p.items.map((x) => h('form', { class: 'panel stack', onsubmit: act(async (e) => { await api('PATCH', `/api/admin/plans/${x.code}`, { priceCents: Math.round(Number(e.target.elements.price.value) * 100), aiDailyLimit: e.target.elements.limit.value === '' ? null : Number(e.target.elements.limit.value), isActive: e.target.elements.active.checked }); toast('Plan saved'); }) },
    h('strong', {}, `${x.name} (${x.code})`), field('Price (USD)', inp('price', 'number', { min: 0, step: '0.01', value: (x.priceCents / 100).toFixed(2) })), field('AI messages/day (blank = unlimited)', inp('limit', 'number', { min: 0, value: x.aiDailyLimit ?? '' })), h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'active', checked: x.isActive || null }), 'Active'), h('button', { type: 'submit' }, 'Save'))));
  return wrap;
}
async function newsTab() {
  const list = h('div', { class: 'stack' });
  const load = async () => { const r = await api('GET', '/api/admin/news'); list.replaceChildren(...(r.items.length ? r.items.map((n) => h('div', { class: 'panel row between' }, h('span', {}, h('strong', {}, n.title), ' ', tag(n.status, n.status === 'PUBLISHED' ? 'ok' : 'warn')), h('button', { onclick: act(async () => { await api('PATCH', `/api/admin/news/${n.id}`, { status: n.status === 'PUBLISHED' ? 'ARCHIVED' : 'PUBLISHED' }); await load(); }) }, n.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'))) : [empty('No articles yet.')])); };
  await load();
  const form = h('form', { class: 'panel stack', onsubmit: act(async (e) => { await api('POST', '/api/admin/news', { title: val(e.target, 'title'), body: val(e.target, 'body'), status: e.target.elements.publish.checked ? 'PUBLISHED' : 'DRAFT' }); e.target.reset(); toast('Article saved'); await load(); }) },
    h('strong', {}, 'New article'), field('Title', inp('title', 'text', { required: true, maxlength: 160 })), field('Body', h('textarea', { name: 'body', required: true })), h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'publish' }), 'Publish now'), h('button', { type: 'submit' }, 'Save'));
  return h('div', { class: 'stack' }, list, form);
}
async function flagsTab() {
  const list = h('div', { class: 'stack' });
  const load = async () => { const r = await api('GET', '/api/admin/feature-flags'); list.replaceChildren(...(r.items.length ? r.items.map((f) => h('div', { class: 'panel row between' }, h('span', {}, h('strong', {}, f.key), f.description && h('div', { class: 'small muted' }, f.description), h('div', { class: 'small muted' }, `${f.rollout_percent}% rollout`)), h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: !!f.enabled || null, onchange: act(async (e) => { await api('PATCH', `/api/admin/feature-flags/${f.key}`, { enabled: e.target.checked }); }) }), 'Enabled'))) : [empty('No flags yet.')])); };
  await load();
  const form = h('form', { class: 'row', onsubmit: act(async (e) => { await api('POST', '/api/admin/feature-flags', { key: val(e.target, 'key'), description: val(e.target, 'description') || undefined }); e.target.reset(); await load(); }) }, inp('key', 'text', { placeholder: 'flag_key', required: true, pattern: '[a-z0-9_.\\-]+', 'aria-label': 'Flag key' }), inp('description', 'text', { placeholder: 'Description (optional)', 'aria-label': 'Description' }), h('button', { type: 'submit' }, icon('plus'), 'Create flag'));
  return h('div', { class: 'stack' }, list, form);
}
async function auditTab() { const r = await api('GET', '/api/admin/audit-logs?pageSize=100'); return dataTable(['When', 'Actor', 'Action', 'Target', 'Details'], r.items.map((l) => [fmt(l.createdAt), l.actor, l.action, `${l.entityType} ${l.entityId || ''}`, JSON.stringify(l.metadata)])); }
async function securityTab() { const r = await api('GET', '/api/admin/security-events?pageSize=100'); return dataTable(['When', 'Type', 'Severity', 'IP', 'Details'], r.items.map((l) => [fmt(l.createdAt), l.type, tag(l.severity, l.severity === 'HIGH' ? 'bad' : ''), l.ip || '—', JSON.stringify(l.metadata)])); }

async function releasesPage() {
  const r = await api('GET', '/api/releases'); const manage = can('release:manage');
  const form = manage && h('form', { class: 'card stack', style: 'margin-top:16px', onsubmit: act(async (e) => { await api('POST', '/api/releases', { version: val(e.target, 'version'), notes: val(e.target, 'notes') || undefined }); toast('Release published'); render(); }) },
    h('strong', {}, 'Create new release'), h('div', { class: 'row' }, field('Version (e.g. 1.2.0)', inp('version', 'text', { required: true, pattern: 'v?\\d+\\.\\d+\\.\\d+', maxlength: 20 }))), field('Release notes', h('textarea', { name: 'notes', maxlength: 2000 })), h('button', { class: 'gold', type: 'submit' }, icon('plus'), 'Publish release'));
  return [pageHead('App Updates & Releases', r.current ? `Current version v${r.current.version}` : null), dataTable(['Version', 'Released', 'Notes'], r.items.map((x, i) => [h('span', {}, `v${x.version} `, i === 0 && tag('Latest', 'ok')), fmt(x.releasedAt), x.notes || '—'])), form];
}

async function adminOverview() {
  const o = await api('GET', '/api/admin/overview'); const cur = o.revenue.currency; const fm = (c) => money(c, cur);
  const revDelta = o.revenue.lastMonth > 0 ? Math.round(((o.revenue.thisMonth - o.revenue.lastMonth) / o.revenue.lastMonth) * 100) : null;
  const box = (label, big, ic, color, deltaText, up) => h('div', { class: 'statbox' }, h('div', {}, h('div', { class: 'label' }, label), h('div', { class: 'big' }, big), h('div', { class: 'delta ' + (up === true ? 'up' : up === false ? 'down' : '') }, deltaText)), h('div', { class: 'ico', style: `--c:${color}` }, icon(ic)));
  const PLAN_COLORS = { DAILY: '#6C7CFF', WEEKLY: '#9B6CFF', MONTHLY: '#3B76FF', TRIAL: '#35C8FF' };
  let subTab = 'active';
  const subList = h('div', {}); const subTabs = h('div', { class: 'mini-tabs' });
  const drawSubs = () => { subTabs.replaceChildren(...[['active', 'Active'], ['ended', 'Ended'], ['all', 'All']].map(([k, label]) => h('button', { 'aria-pressed': String(subTab === k), onclick: () => { subTab = k; drawSubs(); } }, label)));
    const items = o.subscriptions.recent.filter((s) => subTab === 'all' || s.state === subTab);
    subList.replaceChildren(...(items.length ? items.map((s) => h('div', { class: 'sub-row' }, h('span', { class: 'avatar', style: 'width:28px;height:28px;font-size:.7rem' }, s.email[0].toUpperCase()), h('div', { class: 'grow' }, h('b', {}, s.email), h('span', {}, s.plan)), h('span', {}, s.priceCents ? money(s.priceCents, s.currency) : 'Free'), tag(s.state === 'active' ? 'Active' : 'Ended', s.state === 'active' ? 'ok' : 'bad'))) : [h('p', { class: 'small muted' }, 'No subscriptions in this view.')])); };
  drawSubs();
  const qa = [['Add Developer', '#/admin/users', 'developer', '#2FD6A3'], ['Add Content', '#/admin/content', 'news', '#B06CFF'], ['Send Notification', '#/admin/notify', 'megaphone', '#FFC23D'], ['Manage Plans', '#/admin/subscriptions', 'plans', '#4D8BFF'], ['View Reports', '#/admin/analytics', 'chart', '#FF6B7A'], ['Security Center', '#/admin/security', 'shield', '#4D8BFF'], ['System Logs', '#/admin/logs', 'file', '#FF6B7A'], ['App Settings', '#/admin/settings', 'settings', '#8FA3C7'], ['App Releases', '#/admin/releases', 'bolt', '#35C8FF']];
  const maxSubj = Math.max(1, ...o.topSubjects.map((s) => s.count));
  return [h('div', { class: 'welcome-bar' }, h('div', {}, h('h1', {}, `Welcome back, ${firstName()}!`), h('p', { class: 'muted', style: 'margin:0' }, "Here's what's happening in Julie today."))),
    h('div', { class: 'dash' },
      box('Total Users', o.users.total.toLocaleString(), 'users', '#8FA3C7', `+${o.users.newThisMonth} this month`, o.users.newThisMonth > 0 ? true : undefined),
      box('Active Users', o.users.active30d.toLocaleString(), 'profile', '#4D8BFF', 'signed in within 30 days'),
      box('Subscriptions', o.subscriptions.active.toLocaleString(), 'crown', '#FFC23D', `${o.subscriptions.expiringSoon} ending within 7 days`),
      box(`Total Revenue (${cur})`, fm(o.revenue.total), 'coins', '#FFC23D', revDelta === null ? `${fm(o.revenue.thisMonth)} this month` : `${revDelta >= 0 ? '▲' : '▼'} ${Math.abs(revDelta)}% vs last month`, revDelta === null ? undefined : revDelta >= 0),
      cardEl('System Overview', null, ...statusRows(o.system), h('p', { class: 'small muted', style: 'margin:6px 0 0' }, `App version v${o.version.version}`)),
      cardEl('Revenue Overview', ['Details', '#/admin/analytics'], o.revenue.total ? h('div', {}, barsEl(o.revenue.series.map((s) => s.cents / 100), o.revenue.series.map((s) => s.label), 120), h('div', { class: 'donut-row' }, donut(o.planShare.map((s) => ({ value: s.count, color: PLAN_COLORS[s.code] || '#6C7CFF' }))), h('div', { class: 'legend' }, o.planShare.length ? o.planShare.map((s) => h('div', {}, h('i', { style: `background:${PLAN_COLORS[s.code] || '#6C7CFF'}` }), `${s.code.charAt(0)}${s.code.slice(1).toLowerCase()} plan`, h('b', {}, s.count))) : h('span', { class: 'muted' }, 'No active subscriptions')))) : empty('No payments recorded yet. Revenue appears here once a payment provider is connected.')),
      cardEl('Recent Activities', ['View All', '#/admin/logs'], ...(o.activities.length ? o.activities.map((a) => h('div', { class: 'act-row' }, h('div', { class: 'ico' }, icon('bolt')), h('div', { class: 'grow' }, h('b', {}, a.title), h('span', {}, a.detail)), h('time', {}, timeAgo(a.at)))) : [h('p', { class: 'small muted' }, 'Nothing has happened yet.')])),
      cardEl('Quick Actions', null, h('div', { class: 'qa-grid' }, qa.map(([label, href, ic, color]) => h('a', { class: 'qa', href, style: `--c:${color}` }, icon(ic), label)))),
      cardEl('Subscriptions', ['View All', '#/admin/users'], subTabs, h('div', { class: 'nums' }, h('div', {}, h('span', {}, 'Active'), h('b', {}, o.subscriptions.active)), h('div', {}, h('span', {}, 'Ending soon'), h('b', {}, o.subscriptions.expiringSoon)), h('div', {}, h('span', {}, 'Ended'), h('b', {}, o.subscriptions.ended))), subList),
      cardEl('Top Subjects', ['View All', '#/admin/courses'], ...(o.topSubjects.length ? o.topSubjects.map((s) => h('div', { class: 'bl' }, h('div', { class: 'top' }, h('b', {}, s.subject), h('span', {}, s.count.toLocaleString())), barLine((s.count / maxSubj) * 100))) : [h('p', { class: 'small muted' }, 'No enrolments yet.')])),
      cardEl('Top Content', ['View All', '#/admin/courses'], ...(o.topContent.length ? o.topContent.map((c) => h('div', { class: 'act-row' }, h('div', { class: 'ico' }, icon('file')), h('div', { class: 'grow' }, h('b', {}, c.title), h('span', {}, `Lesson${c.subject ? ' · ' + c.subject : ''}`)), h('time', {}, `${c.completions} done`))) : [h('p', { class: 'small muted' }, 'No lessons completed yet.')])),
      cardEl('Payment Accounts', ['Manage', '#/admin/payments'], ...(o.paymentAccounts.length ? o.paymentAccounts.map((p) => h('div', { class: 'pay-row' }, h('div', { class: 'pay-logo', style: 'background:#5B8CFF;color:#fff' }, p.provider.slice(0, 3).toUpperCase()), h('div', { style: 'flex:1' }, h('b', {}, p.provider), h('div', { class: 'small muted' }, `${p.succeeded} of ${p.payments} succeeded`)), tag('Active', 'ok'))) : [h('p', { class: 'small muted' }, o.paymentsConfigured ? 'Webhook configured. No payments yet.' : 'No payment provider is connected yet. Payments will appear here once the webhook is configured.')])))];
}

async function adminSection(section) {
  switch (section) {
    case 'overview': return adminOverview();
    case 'users': return [pageHead('User Management'), await usersTab()];
    case 'subscriptions': return [pageHead('Subscriptions', 'Plan pricing and limits. Access grants are managed per user in User Management.'), await plansTab()];
    case 'analytics': { const [o, a] = await Promise.all([api('GET', '/api/admin/overview'), api('GET', '/api/admin/analytics')]); const stat = (l, v) => h('div', { class: 'stat-card' }, h('div', {}, h('div', { class: 'label' }, l), h('div', { class: 'stat' }, String(v))));
      return [pageHead('Revenue & Analytics'), h('section', { class: 'card' }, h('h3', { style: 'margin-top:0' }, `Revenue, last 6 months (${o.revenue.currency})`), barsEl(o.revenue.series.map((s) => s.cents / 100), o.revenue.series.map((s) => s.label), 150)),
        h('div', { class: 'grid stats', style: 'margin-top:16px' }, stat('Users', a.users.total), stat('Published courses', a.courses.published), stat('Enrolments', a.courses.enrollments), stat('Lessons completed', a.learning.lessonCompletions), stat('Quiz attempts', a.learning.quizAttempts), stat('Avg quiz score', a.learning.averageQuizPercent == null ? '—' : Math.round(a.learning.averageQuizPercent) + '%'), stat('Active subscriptions', a.subscriptions.active), stat('Successful payments', a.subscriptions.payments)),
        h('h2', {}, 'Events, last 7 days'), a.eventsLast7Days.length ? h('div', { class: 'card' }, a.eventsLast7Days.map((e) => h('div', { class: 'row between small' }, e.name, h('b', {}, e.count)))) : empty('No events yet.')]; }
    case 'content': return [pageHead('Content Management', 'News and learning updates shown to everyone.'), await newsTab()];
    case 'courses': { const [subj, cs] = await Promise.all([api('GET', '/api/subjects'), api('GET', '/api/teacher/courses')]);
      const form = h('form', { class: 'row', onsubmit: act(async (e) => { await api('POST', '/api/subjects', { name: val(e.target, 'name') }); toast('Subject added'); render(); }) }, inp('name', 'text', { placeholder: 'New subject name', required: true, maxlength: 100, 'aria-label': 'Subject name' }), h('button', { type: 'submit' }, icon('plus'), 'Add subject'));
      return [pageHead('Courses & Resources'), h('h2', {}, 'Subjects'), h('div', { class: 'row', style: 'margin-bottom:10px' }, subj.items.map((s) => tag(s.name, 'info'))), form, h('h2', {}, 'All courses'), dataTable(['Course', 'Status', 'Lessons', 'Students', ''], cs.items.map((c) => [c.title, tag(c.status, c.status === 'PUBLISHED' ? 'ok' : 'warn'), c.lessons, c.enrollments, h('a', { class: 'btn', href: `#/teach/${c.id}` }, 'Manage')]))]; }
    case 'ai': { const s = await api('GET', '/api/admin/ai-stats'); const stat = (l, v) => h('div', { class: 'stat-card' }, h('div', {}, h('div', { class: 'label' }, l), h('div', { class: 'stat' }, String(v))));
      return [pageHead('AI Tutor (Mentor AI)'), !s.configured && notice('The AI provider is not configured. Set AI_PROVIDER, AI_API_KEY and AI_MODEL to switch Julie on.', 'warn'), h('div', { class: 'grid stats' }, stat('Provider', s.provider || 'Not configured'), stat('Messages today', s.messagesToday), stat('Messages total', s.messagesTotal), stat('Students who asked', s.users)), h('section', { class: 'card', style: 'margin-top:16px' }, h('h3', { style: 'margin-top:0' }, 'Messages per day, last 7 days'), barsEl(s.daily.map((d) => d.count), s.daily.map((d) => d.day.slice(5)), 130))]; }
    case 'flags': return [pageHead('Feature Management'), await flagsTab()];
    case 'releases': return releasesPage();
    case 'developers': { const r = await api('GET', '/api/admin/developers'); return [pageHead('Developer Management', 'Users who hold the Developer role. Roles are granted in User Management.'), dataTable(['Name', 'Email', 'Status', 'Applications', 'Active keys'], r.items.map((d) => [d.name, d.email, tag(d.status, d.status === 'ACTIVE' ? 'ok' : 'bad'), d.activeApps, d.activeKeys]))]; }
    case 'security': return [pageHead('Security Center', 'Failed sign-ins, denied requests and rate-limit hits.'), await securityTab()];
    case 'logs': return [pageHead('Reports & Logs', 'Append-only audit trail of sensitive actions.'), await auditTab()];
    case 'payments': { const r = await api('GET', '/api/admin/payments'); return [pageHead('Payment Accounts'), !r.items.length && notice('No payments recorded yet. Payments are created by checkout and confirmed by the signed provider webhook.'), dataTable(['When', 'User', 'Plan', 'Amount', 'Status', 'Provider'], r.items.map((p) => [fmt(p.createdAt), p.email, p.planCode, money(p.amountCents, p.currency), tag(p.status, p.status === 'SUCCEEDED' ? 'ok' : p.status === 'FAILED' ? 'bad' : ''), p.provider]))]; }
    case 'settings': { const s = await api('GET', '/api/admin/settings');
      return [pageHead('System Settings'), h('form', { class: 'card stack', onsubmit: act(async (e) => { const r = await api('PATCH', '/api/admin/settings', { registrationOpen: e.target.elements.open.checked, banner: e.target.elements.banner.value }); state.config = r; toast('Settings saved'); }) },
        h('label', { class: 'check' }, h('input', { type: 'checkbox', name: 'open', checked: s.registrationOpen || null }), 'Allow new sign-ups'), field('Site-wide banner (leave blank for none)', inp('banner', 'text', { value: s.banner, maxlength: 200 })), h('button', { class: 'primary', type: 'submit' }, 'Save settings'))]; }
    case 'notify': return [pageHead('Send Notification', 'Delivered to each recipient’s notification list.'), h('form', { class: 'card stack', onsubmit: act(async (e) => { const r = await api('POST', '/api/admin/notifications/broadcast', { title: val(e.target, 'title'), body: val(e.target, 'body'), audience: e.target.elements.audience.value }); e.target.reset(); toast(`Sent to ${r.sent} user${r.sent === 1 ? '' : 's'}`); }) },
      field('Audience', h('select', { name: 'audience' }, [['ALL', 'Everyone'], ['STUDENT', 'Students'], ['TEACHER', 'Teachers'], ['DEVELOPER', 'Developers']].map(([v, l]) => h('option', { value: v }, l)))), field('Title', inp('title', 'text', { required: true, maxlength: 120 })), field('Message', h('textarea', { name: 'body', required: true, maxlength: 500 })), h('button', { class: 'primary', type: 'submit' }, icon('megaphone'), 'Send'))];
    default: return [notice('That admin page does not exist.', 'bad')];
  }
}
const admin = (section = 'overview') => adminSection(section);

// ===================== developer console =====================
async function developerOverview() {
  const o = await api('GET', '/api/developer/overview'); const u = o.usage; const delta = u.previousMonth > 0 ? Math.round(((u.total - u.previousMonth) / u.previousMonth) * 100) : null; const pf = o.performance;
  const up = pf.uptimeSeconds >= 3600 ? `${Math.floor(pf.uptimeSeconds / 3600)}h ${Math.floor((pf.uptimeSeconds % 3600) / 60)}m` : `${Math.max(1, Math.floor(pf.uptimeSeconds / 60))}m`;
  const tools = [['API Documentation', '#/developer/docs', 'file', '#8A7CFF'], ['API Keys', '#/developer/keys', 'key', '#4D8BFF'], ['Usage & Analytics', '#/developer/usage', 'chart', '#FFC23D'], ['Changelog', '#/developer/releases', 'bolt', '#35C8FF']];
  const hl = [['lock', 'Secure Authentication', 'Passwords are hashed with scrypt, sessions are server-side and sign-in is rate limited.', '#4D8BFF'], ['users', 'Role-Based Access', 'Explicit roles for students, teachers, admins and developers. No role implies another.', '#4D8BFF'], ['key', 'Hashed API Keys', 'Keys are stored as HMAC hashes, shown once, scoped, revocable and rotatable.', '#FFC23D'], ['chart', 'Real-time Monitoring', 'System status and request metrics on this dashboard come from the running server.', '#34D27B'], ['shield', 'Data Protection', 'Strict CSP, CSRF header checks, parameterised SQL and validated uploads.', '#FFC23D'], ['file', 'Audit & Logs', 'Sensitive actions are written to an append-only audit trail.', '#8A7CFF']];
  return [pageHead(`Welcome back, ${firstName()}!`, 'Your applications, API usage and platform status.'), h('div', { class: 'dash' },
    cardEl('My Applications', ['View All', '#/developer/apps'], ...(o.apps.length ? o.apps.map((a) => h('div', { class: 'status-row' }, h('div', { class: 'ico' }, icon('cloud')), h('div', {}, h('b', {}, a.name), h('span', { class: 'd' }, `${a.environment.charAt(0)}${a.environment.slice(1).toLowerCase()} · ${a.activeKeys} key${a.activeKeys === 1 ? '' : 's'}`)), tag('Active', 'ok'))) : [h('p', { class: 'small muted' }, 'No applications yet.')]), h('a', { class: 'btn block', href: '#/developer/apps', style: 'margin-top:8px' }, icon('plus'), 'New Application')),
    cardEl('API Usage (This Month)', ['Details', '#/developer/usage'], h('div', { class: 'label' }, 'Total requests'), h('div', { class: 'row' }, h('span', { class: 'stat' }, u.total.toLocaleString()), delta !== null && h('span', { class: 'delta ' + (delta >= 0 ? 'up' : 'down') }, `${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}%`)), h('div', { class: 'chart-box' }, lineChart(u.series.map((s) => s.count), { h: 100 })), h('div', { class: 'label', style: 'margin-top:8px' }, 'Top endpoints'), ...(u.topEndpoints.length ? u.topEndpoints.map((e) => h('div', { class: 'bl' }, h('div', { class: 'top small' }, h('code', {}, e.path), h('span', {}, `${e.percent}% · ${e.count}`)), barLine(e.percent))) : [h('p', { class: 'small muted' }, 'No API-key requests yet.')])),
    cardEl('System Status', null, ...statusRows(o.system)),
    cardEl('Recent Logs', ['View All', '#/developer/logs'], ...(o.logs.length ? o.logs.map((l) => h('div', { class: 'log-row' }, h('div', { class: 'grow' }, h('code', {}, `${l.method} ${l.path}`), h('div', { class: 'small', style: `color:var(--${l.status < 400 ? 'emerald' : 'coral'})` }, l.status)), h('time', {}, timeAgo(l.at)))) : [h('p', { class: 'small muted' }, 'No requests logged yet. Calls made with an API key appear here.')])),
    cardEl('App Updates', ['View All', '#/developer/releases'], h('div', { class: 'label' }, 'Current version'), h('div', { class: 'row' }, h('span', { class: 'stat' }, `v${o.releases.current.version}`), tag('Latest', 'ok')), o.releases.current.released_at && h('div', { class: 'small muted' }, `Released ${day(o.releases.current.released_at)}`), can('release:manage') && h('a', { class: 'btn primary block', href: '#/developer/releases', style: 'margin:10px 0' }, 'Create New Release'), o.releases.previous.length > 0 && h('div', { class: 'label' }, 'Previous versions'), ...o.releases.previous.map((r) => h('div', { class: 'row between small', style: 'padding:4px 0' }, `v${r.version}`, h('span', { class: 'muted' }, day(r.releasedAt))))),
    cardEl('Feature Flags', ['View All', '#/developer/flags'], ...(o.flags.length ? o.flags.map((f) => h('div', { class: 'flag-row' }, h('span', { class: 'grow' }, f.key), h('span', { class: 'state ' + (f.enabled ? 'on' : 'off') }, f.enabled ? 'Enabled' : 'Disabled'), h('span', { class: 'mini-switch' + (f.enabled ? ' on' : ''), 'aria-hidden': 'true' }))) : [h('p', { class: 'small muted' }, 'No feature flags yet.')])),
    cardEl('Performance (since restart)', ['Details', '#/developer/performance'], h('div', { class: 'perf' }, h('div', {}, h('span', {}, 'Avg response time'), h('b', {}, `${pf.avgMs}ms`)), h('div', {}, h('span', {}, 'Uptime'), h('b', {}, up)), h('div', {}, h('span', {}, 'Error rate'), h('b', {}, `${pf.errorRatePct}%`)), h('div', {}, h('span', {}, 'Throughput'), h('b', {}, `${pf.perMinute}/min`)))),
    cardEl('Developer Tools', null, h('div', { class: 'tools-grid' }, tools.map(([label, href, ic, color]) => h('a', { class: 'tool', href, style: `--c:${color}` }, icon(ic), label)))),
    h('section', { class: 'card span-4' }, h('h3', { class: 'gold-title' }, 'How Julie protects your platform'), h('div', { class: 'highlights' }, hl.map(([ic, title, text, color]) => h('div', { class: 'hl', style: `--c:${color}` }, icon(ic), h('div', {}, h('b', {}, title), h('span', {}, text)))))))];
}
async function devApps() {
  const r = await api('GET', '/api/developer/apps');
  const form = h('form', { class: 'card stack', style: 'margin-top:16px', onsubmit: act(async (e) => { await api('POST', '/api/developer/apps', { name: val(e.target, 'name'), description: val(e.target, 'description') || undefined, environment: e.target.elements.environment.value }); toast('Application created'); render(); }) },
    h('strong', {}, 'New application'), field('Name', inp('name', 'text', { required: true, minlength: 2, maxlength: 80 })), field('Environment', h('select', { name: 'environment' }, ['DEVELOPMENT', 'STAGING', 'PRODUCTION'].map((v) => h('option', { value: v }, v.charAt(0) + v.slice(1).toLowerCase())))), field('Description (optional)', inp('description', 'text', { maxlength: 300 })), h('button', { class: 'primary', type: 'submit' }, icon('plus'), 'Create application'));
  return [pageHead('My Applications', 'Group API keys by the app that uses them.'), dataTable(['Application', 'Environment', 'Active keys', 'Status', ''], r.items.map((a) => [h('span', {}, a.name, a.description && h('div', { class: 'small muted' }, a.description)), a.environment.charAt(0) + a.environment.slice(1).toLowerCase(), a.activeKeys, tag(a.status, a.status === 'ACTIVE' ? 'ok' : ''), h('button', { onclick: act(async () => { await api('PATCH', `/api/developer/apps/${a.id}`, { status: a.status === 'ACTIVE' ? 'ARCHIVED' : 'ACTIVE' }); render(); }) }, a.status === 'ACTIVE' ? 'Archive' : 'Restore')])), form];
}
async function devKeys() {
  const [r, apps] = await Promise.all([api('GET', '/api/developer/keys'), api('GET', '/api/developer/apps')]); const out = h('div', {}); const listEl = h('ul', { class: 'list panel' });
  const showKey = (k) => out.replaceChildren(h('div', { class: 'notice warn' }, h('strong', {}, 'Copy your key now — it will not be shown again.'), h('div', { class: 'keybox' }, k.key)));
  const rows = (items) => items.length ? items.map((k) => h('li', { class: 'row between' }, h('span', {}, h('strong', {}, k.name), ' ', tag(k.status, k.status === 'ACTIVE' ? 'ok' : 'bad'), k.appName && tag(k.appName, 'info'), h('div', { class: 'small muted' }, `${k.masked} · ${k.scopes.join(', ')} · ${k.requests7d} request${k.requests7d === 1 ? '' : 's'} (7d) · last used ${fmt(k.lastUsedAt)}`)),
    k.status === 'ACTIVE' && h('span', { class: 'row' }, h('button', { onclick: act(async () => { const n = await api('POST', `/api/developer/keys/${k.id}/rotate`, {}); showKey(n); await refresh(); }) }, 'Rotate'), h('button', { class: 'danger', onclick: act(async () => { if (!confirm('Revoke this key? Apps using it will stop working.')) return; await api('DELETE', `/api/developer/keys/${k.id}`); await refresh(); }) }, 'Revoke')))) : [empty('No API keys yet.')];
  const refresh = async () => { const t = await api('GET', '/api/developer/keys'); listEl.replaceChildren(...rows(t.items)); }; listEl.replaceChildren(...rows(r.items));
  const form = h('form', { class: 'card stack', style: 'margin-top:16px', onsubmit: act(async (e) => { const k = await api('POST', '/api/developer/keys', { name: val(e.target, 'name'), scopes: ['courses:read'], expiresInDays: e.target.elements.days.value ? Number(e.target.elements.days.value) : undefined, appId: e.target.elements.app.value || undefined }); showKey(k); e.target.reset(); await refresh(); }) },
    h('strong', {}, 'Create API key'), field('Name', inp('name', 'text', { required: true, maxlength: 80 })), field('Application (optional)', h('select', { name: 'app' }, h('option', { value: '' }, 'None'), apps.items.filter((a) => a.status === 'ACTIVE').map((a) => h('option', { value: a.id }, a.name)))), field('Expires in (days, optional)', inp('days', 'number', { min: 1, max: 365 })), h('p', { class: 'small muted' }, 'Scope: courses:read (read-only list of published courses).'), h('button', { class: 'primary', type: 'submit' }, icon('plus'), 'Create key'));
  return [pageHead('API Keys'), out, listEl, form, h('h2', {}, 'Using the API'), h('div', { class: 'card' }, h('p', {}, 'Send the key as a Bearer token:'), h('pre', { class: 'keybox' }, `curl -H "Authorization: Bearer <your key>" ${location.origin}/api/v1/courses?pageSize=20`), h('p', { class: 'small muted' }, 'Keys are stored as hashes, limited to 60 requests/minute, and every request is counted and logged.'))];
}
async function devUsage() {
  const o = await api('GET', '/api/developer/overview'); const u = o.usage;
  return [pageHead('Usage & Analytics', 'Requests made with your API keys this month.'), h('div', { class: 'grid' }, h('section', { class: 'card' }, h('div', { class: 'label' }, 'Total requests'), h('div', { class: 'stat' }, u.total.toLocaleString()), h('div', { class: 'small muted' }, `Previous month: ${u.previousMonth.toLocaleString()}`), h('div', { class: 'chart-box' }, lineChart(u.series.map((s) => s.count), { h: 140 }))), h('section', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Top endpoints'), ...(u.topEndpoints.length ? u.topEndpoints.map((e) => h('div', { class: 'bl' }, h('div', { class: 'top' }, h('code', {}, e.path), h('span', {}, `${e.percent}% · ${e.count}`)), barLine(e.percent))) : [h('p', { class: 'small muted' }, 'No API-key requests yet.')])))];
}
async function devFlags() { const r = await api('GET', '/api/feature-flags'); return [pageHead('Feature Flags', can('feature_flag:manage') ? null : 'Read-only. Administrators change flags.'), dataTable(['Flag', 'Description', 'Status'], r.items.map((f) => [h('code', {}, f.key), f.description || '—', tag(f.enabled ? 'Enabled' : 'Disabled', f.enabled ? 'ok' : '')])), can('feature_flag:manage') && h('p', {}, h('a', { href: '#/admin/flags' }, 'Manage flags in the admin console'))]; }
async function devLogs() { const r = await api('GET', '/api/developer/logs'); return [pageHead('Logs & Monitoring', 'The 100 most recent requests made with your API keys.'), dataTable(['When', 'Key', 'Request', 'Status', 'Time'], r.items.map((l) => [fmt(l.at), l.key, h('code', {}, `${l.method} ${l.path}`), tag(String(l.status), l.status < 400 ? 'ok' : 'bad'), `${l.ms}ms`]))]; }
async function devPerformance() {
  const o = await api('GET', '/api/developer/overview'); const pf = o.performance; const up = Math.floor(pf.uptimeSeconds / 60);
  return [pageHead('Performance', 'Measured by the running server since it last restarted. Nothing here is estimated.'), h('section', { class: 'card' }, h('div', { class: 'perf' }, h('div', {}, h('span', {}, 'Requests handled'), h('b', {}, pf.requests.toLocaleString())), h('div', {}, h('span', {}, 'Avg response time'), h('b', {}, `${pf.avgMs}ms`)), h('div', {}, h('span', {}, 'Error rate (5xx)'), h('b', {}, `${pf.errorRatePct}%`)), h('div', {}, h('span', {}, 'Throughput'), h('b', {}, `${pf.perMinute}/min`)), h('div', {}, h('span', {}, 'Uptime'), h('b', {}, up >= 60 ? `${Math.floor(up / 60)}h ${up % 60}m` : `${up}m`)))), h('h2', {}, 'Status'), ...statusRows(o.system)];
}
async function devDocs() {
  const r = await api('GET', '/api/developer/docs'); const groups = {}; r.items.forEach((x) => { const k = x.path.split('/')[2] || 'root'; (groups[k] ||= []).push(x); });
  return [pageHead('API Documentation', 'Generated from the routes this server is actually running.'), h('div', { class: 'card' }, h('h3', { style: 'margin-top:0' }, 'Code snippets'), h('p', { class: 'small muted' }, 'Public API (Bearer key):'), h('pre', { class: 'keybox' }, `curl -H "Authorization: Bearer <your key>" ${location.origin}/api/v1/courses?page=1&pageSize=20`), h('p', { class: 'small muted' }, 'Payment webhook (your provider calls this):'), h('pre', { class: 'keybox' }, 'POST /api/payments/webhook\nx-julie-timestamp: <unix seconds>\nx-julie-signature: HMAC-SHA256 hex of "<timestamp>.<raw body>" with PAYMENT_WEBHOOK_SECRET')),
    ...Object.entries(groups).map(([k, items]) => [h('h2', {}, `/api/${k}`), dataTable(['Method', 'Path', 'Requires'], items.map((x) => [tag(x.method, x.method === 'GET' ? 'info' : 'warn'), h('code', {}, x.path), x.requires]))])];
}
async function developerSection(section) {
  switch (section) {
    case 'overview': return developerOverview(); case 'apps': return devApps(); case 'keys': return devKeys(); case 'usage': return devUsage(); case 'releases': return releasesPage(); case 'flags': return devFlags(); case 'logs': return devLogs(); case 'performance': return devPerformance(); case 'docs': return devDocs();
    default: return [notice('That developer page does not exist.', 'bad')];
  }
}
const developer = (section = 'overview') => developerSection(section);

// ===================== router =====================
const routes = [
  [/^#\/welcome$/, welcomeView, true], [/^#\/login$/, () => authView('login'), true], [/^#\/register$/, () => authView('register'), true],
  [/^#\/?$/, dashboard, false, '#/'], [/^#\/courses(?:\?.*)?$/, courses, false, '#/courses'], [/^#\/course\/([\w-]+)$/, (m) => course(m[1]), false, '#/courses'], [/^#\/lesson\/([\w-]+)$/, (m) => lesson(m[1]), false, '#/courses'],
  [/^#\/quiz\/([\w-]+)$/, (m) => quiz(m[1]), false, '#/courses'], [/^#\/quiz-review\/([\w-]+)$/, (m) => quizReview(m[1]), false, '#/teach'], [/^#\/goals$/, goals, false, '#/goals'], [/^#\/notifications$/, notifications, false, '#/notifications'],
  [/^#\/tutor(?:\/([\w-]+))?$/, (m) => tutor(m[1]), false, '#/tutor'], [/^#\/plans$/, plans, false, '#/plans'], [/^#\/profile$/, profile, false, '#/profile'], [/^#\/settings$/, settings, false, '#/settings'], [/^#\/timetable$/, timetable, false, '#/timetable'],
  [/^#\/news$/, news, false, '#/news'], [/^#\/progress$/, progress, false, '#/progress'], [/^#\/search$/, search, false, '#/search'],
  [/^#\/teach$/, teach, false, '#/teach'], [/^#\/teach\/([\w-]+)$/, (m) => teachCourse(m[1]), false, '#/teach'],
  [/^#\/admin(?:\/([\w-]+))?$/, (m) => admin(m[1] || 'overview'), false, (m) => (m[1] ? `#/admin/${m[1]}` : '#/admin')],
  [/^#\/developer(?:\/([\w-]+))?$/, (m) => developer(m[1] || 'overview'), false, (m) => (m[1] ? `#/developer/${m[1]}` : '#/developer')],
];
let renderToken = 0; let lastHash = null;
async function render() {
  const token = ++renderToken; const hash = location.hash || '#/'; const path = hash.split('?')[0]; document.body.classList.remove('nav-open');
  if (!state.checked) { state.checked = true; try { state.me = await api('GET', '/api/auth/session'); } catch { /* server unreachable */ } try { state.config = await fetch('/api/public-config').then((r) => r.json()); } catch { /* ignore */ } }
  if (!state.me) {
    let seen = false; try { seen = !!localStorage.getItem('julie_seen'); } catch { /* private mode */ }
    if (path === '#/' && !seen) return go('#/welcome');
    if (path === '#/welcome') { root.replaceChildren(welcomeView()); return; }
    if (!/^#\/(login|register)$/.test(path)) return go('#/login');
    root.replaceChildren(authView(path === '#/register' ? 'register' : 'login')); return;
  }
  if (/^#\/(login|register|welcome)$/.test(path)) return go('#/');
  if (path === '#/' && !can('progress:self')) return go(can('analytics:read') ? '#/admin' : can('course:manage_own') ? '#/teach' : can('developer:app_manage') ? '#/developer' : '#/profile');
  const found = routes.map((r) => [r, r[0].exec(hash)]).find(([, m]) => m);
  if (!found) { root.replaceChildren(shell([h('h1', {}, 'Page not found'), h('a', { href: '#/' }, 'Go home')], hash)); return; }
  const [route, m] = found; const current = typeof route[3] === 'function' ? route[3](m) : route[3];
  root.replaceChildren(shell(h('p', { class: 'muted' }, 'Loading…'), current));
  try { const content = await route[1](m); if (token === renderToken) { root.replaceChildren(shell(content, current)); if (hash !== lastHash) { document.getElementById('main')?.classList.add('enter'); window.scrollTo(0, 0); } lastHash = hash; } }
  catch (e) { if (token === renderToken) root.replaceChildren(shell([notice(e.status === 403 ? 'You do not have access to this page.' : e.status === 404 ? 'Not found.' : e.message, 'bad'), h('button', { onclick: () => render() }, 'Try again')], current)); }
}
window.addEventListener('hashchange', render);
render();
