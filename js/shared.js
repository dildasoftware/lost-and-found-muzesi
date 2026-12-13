// Lost & Found V3 — paylaşımlı Yaşayan Hafıza (Claude artifact veritabanı). Yoksa sessizce yerel moda düşer.
// Yazma: her ziyaretçi yalnızca kendi "submissions/<kimlik>" belgesine (en fazla 5 anı). Okuma: onaylı anılar "memories" (herkes),
// bekleyenler yalnızca müze sahibi ve editörler. Sahibi "Onayla" deyince anı "memories" altına taşınır.
const S = { db: null, user: null, me: null, ready: false, canWrite: null, admin: false, approved: [], pending: [], subs: [], listeners: new Set() };
const emit = () => S.listeners.forEach((f) => { try { f(S); } catch {} });
const use = (n) => (window.claude && window.claude.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null));
const clean = (m) => ({ thing: String(m.thing || '').slice(0, 48), year: String(m.year || '').slice(0, 4), text: String(m.text || '').slice(0, 280), createdAt: String(m.createdAt || '') });
export const Shared = {
  state: S,
  on(f) { S.listeners.add(f); f(S); return () => S.listeners.delete(f); },
  async init() { const [db, user] = await Promise.all([use('db'), use('user')]); if (!db) { emit(); return false; } S.db = db; S.user = user;
    try { S.me = user ? await user.id() : null; } catch {} try { S.admin = user ? !!(await user.canEdit()) : false; } catch {} try { S.canWrite = user ? await user.can('data.write') : null; } catch {}
    const to = setTimeout(() => { if (!S.ready) { S.ready = true; emit(); } }, 10000);
    try { db.collection('memories').orderBy('createdAt', 'desc').limit(60).onSnapshot((q) => { clearTimeout(to); S.ready = true; S.approved = q.docs.map((d) => ({ id: d.id, ...clean(d.data()), shared: true })); emit(); }, () => { clearTimeout(to); S.ready = true; emit(); }); } catch { S.ready = true; }
    if (S.admin) { try { db.collection('submissions').onSnapshot((q) => { S.subs = q.docs.map((d) => ({ uid: d.id, items: (d.data().items || []).map(clean).map((m, i) => ({ ...m, i })) })); S.pending = S.subs.flatMap((s) => s.items.map((m) => ({ ...m, uid: s.uid }))); emit(); }, () => {}); } catch {} }
    emit(); return true; },
  get on_() { return !!S.db; },
  // gönderim: sonuç 'shared' (onaya gitti) | 'denied' (bu bağlantıda yazma izni yok) | 'off' (veritabanı yok) | 'error'
  async submit(m) { if (!S.db || !S.me) return 'off'; if (S.canWrite === false) return 'denied';
    try { const ref = S.db.doc('submissions/' + S.me), snap = await ref.get(), items = snap.exists ? [...(snap.data().items || [])] : []; if (items.length >= 5) items.shift();
      items.push({ ...clean(m), createdAt: new Date().toISOString() }); await ref.set({ items }); return 'shared'; }
    catch (e) { const c = String((e && (e.code || e.message)) || ''); return /permission|denied|forbidden|not_granted|unauth/i.test(c) ? 'denied' : 'error'; } },
  async approve(p) { if (!S.admin) return false; const id = (p.uid + '_' + (p.createdAt || Date.now())).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120); await S.db.doc('memories/' + id).set(clean(p)); return Shared.drop(p); },
  async drop(p) { if (!S.admin) return false; const ref = S.db.doc('submissions/' + p.uid), snap = await ref.get(); if (!snap.exists) return true; const items = (snap.data().items || []).filter((m) => !(m.createdAt === p.createdAt && m.text === p.text));
    if (items.length) await ref.set({ items }); else await ref.delete(); return true; },
  async unpublish(id) { if (!S.admin) return false; await S.db.doc('memories/' + id).delete(); return true; }
};
// Claude sesi (yoksa tarayıcının Türkçe sesi) ve dosya indirme (yoksa tarayıcı bağlantısı)
export async function speak(text) { const t = await use('tts'); if (t) { try { await t.speak(text, { language: 'tr', rate: 0.95 }); return 'claude'; } catch (e) { if (e && e.code === 'viewer_stopped') return 'stopped'; } }
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'tr-TR'; u.rate = 0.92; const v = speechSynthesis.getVoices().find((x) => /^tr/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.cancel(); speechSynthesis.speak(u); return 'browser'; } catch { return 'none'; } }
export async function stopSpeech() { try { const t = await use('tts'); t && t.stop(); } catch {} try { speechSynthesis.cancel(); } catch {} }
export async function saveFile(filename, blob) { const d = await use('downloads'); if (d) { try { await d.save({ filename, data: blob }); return true; } catch { return false; } }
  const a = document.createElement('a'); a.download = filename; a.href = URL.createObjectURL(blob); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true; }
