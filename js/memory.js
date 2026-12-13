// Lost & Found V2 — Yaşayan Hafıza veri katmanı
// Varsayılan: yalnızca bu tarayıcıda (localStorage). AWS: API Gateway (HTTP API) → Lambda → DynamoDB için hazır bağdaştırıcı.
// Paylaşımlı arşiv açıldığında gönderilen anılar "pending" (moderasyon bekliyor) durumunda kaydedilir, onaylananlar listelenir.
import { store } from './core.js';
export const CONFIG = { mode: 'local', endpoint: '', consentVersion: '2026-12' }; // mode: 'local' | 'aws'
// config.json içindeki memoryApi doluysa (AWS'de yayınlanan API Gateway adresi) paylaşımlı arşiv açılır. ?api= ile de denenebilir.
export async function loadConfig() { try { const q = new URLSearchParams(location.search).get('api'); const c = q ? { memoryApi: q } : await fetch('config.json').then((r) => (r.ok ? r.json() : {})); if (c && c.memoryApi) { CONFIG.mode = 'aws'; CONFIG.endpoint = c.memoryApi; } } catch {} return CONFIG; }
const KEY = 'lf2-memories';
const BAD = ['küfür', 'salak', 'aptal', 'gerizekalı', 'şerefsiz', 'orospu', 'piç', 'siktir', 'amk'];

export function validate({ thing = '', year = '', text = '', consent = false }) {
  const errors = {}; thing = thing.trim(); text = text.trim(); year = String(year).trim();
  if (thing.length < 2) errors.thing = 'Neyi hatırladığınızı birkaç kelimeyle yazın.';
  if (thing.length > 48) errors.thing = 'Nesne ya da alışkanlık en fazla 48 karakter olabilir.';
  if (text.length < 10) errors.text = 'Anınız en az 10 karakter olmalı.';
  if (text.length > 280) errors.text = 'Anınız en fazla 280 karakter olabilir.';
  if (year && !/^(19|20)\d{2}$/.test(year)) errors.year = 'Yılı dört haneli yazın, örneğin 1987.';
  if (/(https?:\/\/|www\.|@|\d{3}[\s-]?\d{3}[\s-]?\d{2})/i.test(text + ' ' + thing)) errors.text = 'Bağlantı, e-posta ya da telefon numarası paylaşmayın.';
  if (BAD.some((w) => (text + ' ' + thing).toLocaleLowerCase('tr-TR').includes(w))) errors.text = 'Lütfen herkesin okuyabileceği bir dil kullanın.';
  if (!consent) errors.consent = 'Devam etmek için onay kutusunu işaretleyin.';
  return { ok: Object.keys(errors).length === 0, errors, clean: { thing, year, text } };
}

const Local = {
  list() { return store.get(KEY, []); },
  async add(m) { const list = Local.list(); const item = { id: 'm' + Date.now().toString(36), ...m, createdAt: new Date().toISOString(), status: 'local' }; list.push(item); store.set(KEY, list.slice(-60)); return item; },
  clear() { store.set(KEY, []); }
};
const Api = {
  async req(path, opt = {}) { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000); try { const r = await fetch(CONFIG.endpoint.replace(/\/$/, '') + path, { ...opt, signal: ctl.signal, headers: { 'Content-Type': 'application/json' } }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); } finally { clearTimeout(to); } },
  async list() { const r = await Api.req('/memories?status=approved&limit=60'); return r.items || []; },
  async add(m) { const r = await Api.req('/memories', { method: 'POST', body: JSON.stringify({ ...m, consentVersion: CONFIG.consentVersion }) }); return { ...m, id: r.id, status: r.status || 'pending' }; }
};
export const localMemories = () => Local.list();
export const MemoryStore = {
  get remote() { return CONFIG.mode === 'aws' && !!CONFIG.endpoint; },
  async list() { const local = Local.list(); if (!this.remote) return local; try { return [...(await Api.list()), ...local]; } catch { return local; } },
  async add(m) { const v = validate(m); if (!v.ok) return { ok: false, errors: v.errors };
    const local = await Local.add(v.clean); if (!this.remote) return { ok: true, item: local, where: 'local' };
    try { const item = await Api.add(v.clean); return { ok: true, item, where: 'pending' }; } catch { return { ok: true, item: local, where: 'local', offline: true }; } },
  clearLocal: Local.clear
};
