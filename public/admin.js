// Espace admin : les formulaires sont construits à partir de src/champs.js.
const $ = (s) => document.querySelector(s);
const creer = (balise, props = {}, ...enfants) => { const e = Object.assign(document.createElement(balise), props); e.append(...enfants); return e; };
let types, contenu, onglet = 'projet', minuteur;

const annoncer = (message) => { $('#etat').textContent = message; clearTimeout(minuteur); minuteur = setTimeout(() => { $('#etat').textContent = ''; }, 5000); };

async function api(route, method = 'GET', corps) {
  const fichier = corps instanceof Blob;
  const r = await fetch(`/api/${route}`, {
    method, body: fichier ? corps : corps && JSON.stringify(corps),
    headers: corps ? { 'Content-Type': fichier ? corps.type : 'application/json' } : {},
  }).catch(() => { throw new Error('Pas de connexion. Vérifiez votre réseau, puis réessayez.'); });
  const reponse = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(reponse.erreur ?? 'Une erreur est survenue. Réessayez.'), { status: r.status });
  return reponse;
}

async function charger() {
  try {
    ({ types, contenu } = await api('contenu'));
    $('#connexion').hidden = true; $('#espace').hidden = false;
    afficher();
  } catch (e) {
    if (e.status === 401) { $('#espace').hidden = true; $('#connexion').hidden = false; } else annoncer(e.message);
  }
}

/** Lance une modification, puis recharge la liste et oublie la copie hors ligne des pages. */
async function modifier(action, message) {
  await action();
  const cache = await caches.open('portfolio-6');
  await Promise.all(['/', '/en'].map((p) => cache.delete(p)));
  await charger();
  annoncer(message);
}
const tenter = (promesse) => promesse.catch((e) => { annoncer(e.message); if (e.status === 401) charger(); });

// ---------- Liste
const titreDe = (x) => x.titre?.fr ?? x.titre ?? x.nom;

function afficher() {
  $('#onglets').replaceChildren(...Object.entries(types).map(([cle, { nom }]) => {
    const b = creer('button', { type: 'button', textContent: nom, onclick: () => { onglet = cle; afficher(); } });
    b.setAttribute('aria-pressed', cle === onglet);
    return b;
  }));
  const { unique } = types[onglet], liste = contenu[onglet];
  const bouton = (texte, onclick, props) => creer('button', { type: 'button', textContent: texte, onclick, ...props });
  const deplacer = (i, pas) => () => {
    const ids = liste.map((x) => x.id);
    [ids[i], ids[i + pas]] = [ids[i + pas], ids[i]];
    tenter(modifier(() => api('ordre', 'POST', ids), 'Ordre modifié.'));
  };
  $('#liste').replaceChildren(
    ...(unique ? [] : [bouton('Ajouter', () => ouvrir({}), { className: 'bouton' })]),
    ...liste.map((x, i) => creer('div', { className: 'element' },
      ...(x.image ? [creer('img', { src: x.image, alt: '' })] : []),
      creer('strong', { textContent: titreDe(x) }),
      bouton('Modifier', () => ouvrir(x)),
      // Les TP sont classés par date
      ...(unique || onglet === 'tp' ? [] : [
        bouton('↑', deplacer(i, -1), { disabled: i === 0, ariaLabel: `Monter ${titreDe(x)}` }),
        bouton('↓', deplacer(i, 1), { disabled: i === liste.length - 1, ariaLabel: `Descendre ${titreDe(x)}` }),
      ]),
      ...(unique ? [] : [bouton('Supprimer', () => {
        if (confirm(`Supprimer « ${titreDe(x)} » ? Cette action est définitive.`)) tenter(modifier(() => api(`contenu/${x.id}`, 'DELETE'), 'Élément supprimé.'));
      }, { className: 'supprimer' })]),
    )),
  );
}

// ---------- Formulaire
let lire, idOuvert, change;

function ouvrir(x) {
  idOuvert = x.id; change = false; lire = {};
  const anglais = [];
  const champs = types[onglet].champs.map(([nom, libelle, genre, { bi, requis, choix } = {}]) => {
    const saisie = (valeur, langue = '') => {
      const id = `c-${nom}${langue}`;
      const e = genre === 'long' ? creer('textarea', { rows: 3 })
        : genre === 'choix' ? creer('select', {}, ...(requis ? [] : [new Option('Aucun', '')]), ...Object.entries(choix).map(([v, n]) => new Option(n, v)))
        : creer('input', { type: { lien: 'url', tel: 'tel', date: 'date', case: 'checkbox' }[genre] ?? 'text' });
      Object.assign(e, { id, required: !!requis && !langue });
      if (genre === 'lien') e.placeholder = 'https://';
      if (genre === 'case') { e.checked = !!valeur; return [e, creer('label', { className: 'case' }, e, libelle)]; }
      if (valeur) e.value = valeur;
      return [e, creer('div', {}, creer('label', { htmlFor: id, textContent: libelle + (requis && !langue ? ' (obligatoire)' : '') }), e)];
    };
    if (genre === 'image' || genre === 'pdf') return champFichier(nom, libelle, genre, x[nom]);
    if (!bi) {
      const [e, bloc] = saisie(x[nom]);
      lire[nom] = () => (genre === 'case' ? e.checked : e.value);
      return bloc;
    }
    const [fr, blocFr] = saisie(x[nom]?.fr), [en, blocEn] = saisie(x[nom]?.en, '-en');
    anglais.push(blocEn);
    lire[nom] = () => ({ fr: fr.value, en: en.value });
    return blocFr;
  });
  if (anglais.length) champs.push(creer('details', {}, creer('summary', { textContent: 'Traduction anglaise (facultative, sinon le français s’affiche)' }), ...anglais));
  $('#champs').replaceChildren(...champs);
  $('#fiche h2').textContent = x.id ? titreDe(x) : `Ajouter : ${types[onglet].nom}`;
  $('#fiche .alerte').textContent = '';
  $('#fiche').showModal();
}

function champFichier(nom, libelle, genre, actuel = '') {
  let url = actuel, choisi = null;
  const image = genre === 'image';
  const entree = creer('input', { type: 'file', id: `c-${nom}`, accept: image ? 'image/*' : 'application/pdf' });
  const apercu = creer(image ? 'img' : 'a', { className: image ? 'apercu' : 'lien' });
  const retirer = creer('button', { type: 'button', textContent: 'Retirer' });
  const montrer = (src) => {
    apercu.hidden = retirer.hidden = !src;
    if (image) { apercu.src = src; apercu.alt = 'Aperçu'; } else { apercu.href = src; apercu.textContent = 'Fichier actuel'; apercu.target = '_blank'; }
  };
  entree.onchange = () => { choisi = entree.files[0] ?? null; montrer(choisi ? URL.createObjectURL(choisi) : url); };
  retirer.onclick = () => { url = ''; choisi = null; entree.value = ''; change = true; montrer(''); };
  montrer(url);
  lire[nom] = async () => {
    if (choisi) { ({ url } = await api('fichiers', 'POST', image ? await compresser(choisi) : choisi)); choisi = null; }
    return url;
  };
  return creer('div', { className: 'fichier' }, creer('label', { htmlFor: entree.id, textContent: libelle }), apercu, entree, retirer);
}

/** Réduit l'image à 1200 px et l'allège, pour que le site reste rapide. */
async function compresser(fichier) {
  const bitmap = await createImageBitmap(fichier).catch(() => { throw new Error('Cette image est illisible. Essayez en JPG ou PNG.'); });
  const echelle = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const toile = creer('canvas', { width: Math.round(bitmap.width * echelle), height: Math.round(bitmap.height * echelle) });
  toile.getContext('2d').drawImage(bitmap, 0, 0, toile.width, toile.height);
  return new Promise((ok) => toile.toBlob(ok, 'image/webp', .78));
}

const fiche = $('#fiche');
const fermer = () => { if (!change || confirm('Fermer sans enregistrer ?')) fiche.close(); };
fiche.oninput = () => { change = true; };
fiche.oncancel = (e) => { e.preventDefault(); fermer(); };
$('#annuler').onclick = fermer;
$('#fiche form').onsubmit = async (e) => {
  e.preventDefault();
  const bouton = e.submitter ?? $('#fiche .bouton');
  bouton.disabled = true; bouton.textContent = 'Enregistrement…'; $('#fiche .alerte').textContent = '';
  try {
    const data = {};
    for (const nom in lire) data[nom] = await lire[nom]();
    await modifier(() => api(idOuvert ? `contenu/${idOuvert}` : 'contenu', idOuvert ? 'PUT' : 'POST', { type: onglet, data }), 'Enregistré. Le site est à jour.');
    fiche.close();
  } catch (erreur) { $('#fiche .alerte').textContent = erreur.message; }
  bouton.disabled = false; bouton.textContent = 'Enregistrer';
};

$('#connexion').onsubmit = (e) => {
  e.preventDefault();
  tenter(api('connexion', 'POST', { motdepasse: $('#mdp').value }).then(() => { $('#mdp').value = ''; $('#etat').textContent = ''; return charger(); }));
};
$('#sortir').onclick = () => tenter(api('deconnexion', 'POST').then(charger));
charger();
