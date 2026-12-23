import { TYPES, valider } from './champs.js';
import { page } from './page.js';

const JOURS = 7;
const TAILLE_MAX = 1_500_000; // une ligne D1 est limitée à 2 Mo
const MIMES = ['image/webp', 'image/jpeg', 'image/png', 'application/pdf'];

const json = (corps, status = 200, headers = {}) =>
  Response.json(corps, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
const erreur = (message, status = 400) => json({ erreur: message }, status);

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith('/api/')) return await api(req, env, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
      if (url.pathname === '/' || url.pathname === '/en') return await accueil(req, env, url);
      if (url.pathname.startsWith('/f/')) return await fichier(req, env, ctx, url);
      return new Response('Page introuvable', { status: 404 });
    } catch (e) {
      console.error(e);
      return url.pathname.startsWith('/api/')
        ? erreur('Erreur du serveur. Réessayez.', 500)
        : new Response('Site momentanément indisponible. Réessayez dans un instant.', { status: 503 });
    }
  },
};

// ---------- Site public

async function lireContenu(env) {
  const { results } = await env.DB.prepare('SELECT id, type, data FROM contenu ORDER BY position, id').all();
  const contenu = Object.fromEntries(Object.keys(TYPES).map((t) => [t, []]));
  for (const r of results) contenu[r.type]?.push({ id: r.id, ...JSON.parse(r.data) });
  return contenu;
}

async function accueil(req, env, url) {
  const html = page(await lireContenu(env), url.pathname === '/en' ? 'en' : 'fr', url.origin);
  // Si la page n'a pas changé, le visiteur ne retélécharge rien (304).
  const etag = `"${await empreinte(html)}"`;
  const headers = {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-cache',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
    'X-Content-Type-Options': 'nosniff',
    ETag: etag,
  };
  if (req.headers.get('If-None-Match')?.replace('W/', '') === etag) return new Response(null, { status: 304, headers });
  return new Response(html, { headers });
}

async function fichier(req, env, ctx, url) {
  const cache = caches.default;
  const enCache = await cache.match(url.href);
  if (enCache) return enCache;
  const f = await env.DB.prepare('SELECT mime, data FROM fichiers WHERE id = ?').bind(url.pathname.slice(3)).first();
  if (!f) return new Response('Fichier introuvable', { status: 404 });
  const reponse = new Response(new Uint8Array(f.data), {
    headers: { 'Content-Type': f.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' },
  });
  if (req.method === 'GET') ctx.waitUntil(cache.put(url.href, reponse.clone()));
  return reponse;
}

// ---------- Espace admin

async function api(req, env, url) {
  const [, , route, id] = url.pathname.split('/');
  const ecriture = req.method !== 'GET';
  if (ecriture && req.headers.get('Origin') !== url.origin) return erreur('Origine refusée.', 403);

  if (route === 'connexion' && req.method === 'POST') return connexion(req, env);
  if (route === 'deconnexion' && req.method === 'POST') return json({}, 200, { 'Set-Cookie': cookie('', 0) });
  if (!(await connecte(req, env))) return erreur('Connectez-vous pour continuer.', 401);

  if (route === 'contenu' && req.method === 'GET') return json({ types: TYPES, contenu: await lireContenu(env) });

  if (route === 'contenu' && (req.method === 'POST' || req.method === 'PUT')) {
    const { type, data } = await req.json().catch(() => ({}));
    if (!Object.hasOwn(TYPES, type)) return erreur('Type de contenu inconnu.');
    let propre;
    try { propre = JSON.stringify(valider(type, data)); } catch (e) { return erreur(e.message); }
    if (req.method === 'POST') {
      if (TYPES[type].unique) return erreur('Cet élément existe déjà.');
      await env.DB.prepare('INSERT INTO contenu (type, position, data) SELECT ?1, COALESCE(MAX(position), 0) + 1, ?2 FROM contenu WHERE type = ?1').bind(type, propre).run();
    } else {
      const { meta } = await env.DB.prepare('UPDATE contenu SET data = ? WHERE id = ? AND type = ?').bind(propre, id, type).run();
      if (!meta.changes) return erreur('Élément introuvable.', 404);
    }
    await nettoyerFichiers(env);
    return json({});
  }

  if (route === 'contenu' && req.method === 'DELETE') {
    await env.DB.prepare("DELETE FROM contenu WHERE id = ? AND type <> 'profil'").bind(id).run();
    await nettoyerFichiers(env);
    return json({});
  }

  if (route === 'ordre' && req.method === 'POST') {
    const ids = await req.json().catch(() => null);
    if (!Array.isArray(ids) || !ids.length || !ids.every(Number.isInteger)) return erreur('Ordre invalide.');
    await env.DB.batch(ids.map((n, i) => env.DB.prepare('UPDATE contenu SET position = ? WHERE id = ?').bind(i + 1, n)));
    return json({});
  }

  if (route === 'fichiers' && req.method === 'POST') {
    const mime = req.headers.get('Content-Type');
    if (!MIMES.includes(mime)) return erreur('Format refusé : image ou PDF uniquement.');
    if (Number(req.headers.get('Content-Length')) > TAILLE_MAX) return erreur('Fichier trop lourd : 1,5 Mo maximum.', 413);
    const octets = await req.arrayBuffer();
    if (!octets.byteLength || octets.byteLength > TAILLE_MAX) return erreur('Fichier vide ou trop lourd : 1,5 Mo maximum.', 413);
    const cle = crypto.randomUUID();
    await env.DB.prepare('INSERT INTO fichiers (id, mime, data) VALUES (?, ?, ?)').bind(cle, mime, octets).run();
    return json({ url: `/f/${cle}` });
  }
  return erreur('Action inconnue.', 404);
}

/** Supprime les fichiers qui ne sont plus utilisés par aucun contenu. */
const nettoyerFichiers = (env) =>
  env.DB.prepare("DELETE FROM fichiers WHERE NOT EXISTS (SELECT 1 FROM contenu WHERE instr(contenu.data, '/f/' || fichiers.id) > 0)").run();

async function connexion(req, env) {
  if ((env.ADMIN_PASSWORD ?? '').length < 12) return erreur('Mot de passe admin absent ou trop court (12 caractères minimum). Voir le README.', 503);
  const { success } = await env.LIMITE.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'local' });
  if (!success) return erreur('Trop d’essais. Attendez une minute.', 429);
  const { motdepasse } = await req.json().catch(() => ({}));
  if (!egal(await signer(env, String(motdepasse)), await signer(env, env.ADMIN_PASSWORD))) return erreur('Mot de passe incorrect.', 401);
  const fin = Date.now() + JOURS * 86_400_000;
  return json({}, 200, { 'Set-Cookie': cookie(`${fin}.${await signer(env, `session${fin}`)}`, JOURS * 86_400) });
}

async function connecte(req, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const [, fin, signature] = req.headers.get('Cookie')?.match(/(?:^|; )session=(\d+)\.(\w+)/) ?? [];
  return Number(fin) > Date.now() && egal(signature, await signer(env, `session${fin}`));
}

const cookie = (valeur, duree) => `session=${valeur}; Path=/api; Max-Age=${duree}; HttpOnly; Secure; SameSite=Strict`;
const hexa = (tampon) => [...new Uint8Array(tampon)].map((o) => o.toString(16).padStart(2, '0')).join('');
const empreinte = async (texte) => hexa(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte))).slice(0, 20);

async function signer(env, texte) {
  const enc = new TextEncoder();
  const cle = await crypto.subtle.importKey('raw', enc.encode(env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hexa(await crypto.subtle.sign('HMAC', cle, enc.encode(texte)));
}

/** Comparaison à durée constante. */
function egal(a, b) {
  if (a.length !== b.length) return false;
  let ecart = 0;
  for (let i = 0; i < a.length; i++) ecart |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return ecart === 0;
}
