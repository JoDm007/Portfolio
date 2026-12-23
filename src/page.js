// Page publique, construite à partir du contenu de la base.
import { TYPES } from './champs.js';

const choixDe = (type, champ) => TYPES[type].champs.find(([n]) => n === champ)[3].choix;

const UI = {
  fr: {
    contenu: 'Aller au contenu', projets: 'Projets', competences: 'Compétences', parcours: 'Parcours', tp: 'TP', contact: 'Contact',
    theme: 'Changer de thème', voirProjets: 'Voir mes projets', cv: 'Télécharger mon CV', portrait: 'Portrait de', distinctions: 'Distinctions',
    etudes: 'Études de cas', phares: 'Projets phares', filtrer: 'Filtrer les projets', tous: 'Tous', categories: choixDe('projet', 'categorie'),
    etude: 'Voir l’étude de cas', voirDetails: 'Voir le projet', contexte: 'Contexte', defi: 'Défi', solution: 'Solution', resultat: 'Résultat', demo: 'Voir la vidéo', essai: 'Essayer en ligne', code: 'Code sur GitHub',
    fermer: 'Fermer', langues: 'Langues :', certificats: 'Certificats', voirCertificat: 'Voir le certificat',
    travaux: 'Travaux pratiques', introTp: 'Les exercices et mini-projets de ma formation, ajoutés régulièrement.', ouvrir: 'Ouvrir le TP', aucun: 'Les premiers travaux arrivent bientôt.', filtrerTp: 'Filtrer les travaux pratiques', autresTp: 'Autres travaux', nombreTp: () => 'TP', semestres: choixDe('tp', 'semestre'),
    coupe: 'Coupe', segmentation: 'Afficher la segmentation', note: 'Illustration simulée du principe : ni scanner de patient, ni résultat du modèle.', scanner: 'Schéma animé d’une coupe de thorax avec une zone segmentée',
    parlons: 'Parlons de votre projet', copier: 'Copier l’adresse', copie: 'Adresse copiée.', echec: 'Copie impossible. Sélectionnez l’adresse ci-dessus.',
    nom: 'Nom', objet: 'Objet', message: 'Message', gmail: 'Écrire avec Gmail', messagerie: 'Autre messagerie', aide: 'Le message s’ouvre déjà rempli : il ne reste qu’à l’envoyer. Si rien ne s’ouvre, copiez l’adresse email.',
    rubriques: choixDe('tp', 'rubrique'), autre: ['/en', 'en', 'EN', 'English version'],
  },
  en: {
    contenu: 'Skip to content', projets: 'Projects', competences: 'Skills', parcours: 'Background', tp: 'Labs', contact: 'Contact',
    theme: 'Switch theme', voirProjets: 'See my projects', cv: 'Download my CV (French)', portrait: 'Portrait of', distinctions: 'Awards',
    etudes: 'Case studies', phares: 'Featured projects', filtrer: 'Filter projects', tous: 'All', categories: { ia: 'AI & Data', cyber: 'Cybersecurity', web: 'Full-Stack' },
    etude: 'View case study', voirDetails: 'View project', contexte: 'Context', defi: 'Challenge', solution: 'Solution', resultat: 'Result', demo: 'Watch the video', essai: 'Try it online', code: 'Code on GitHub',
    fermer: 'Close', langues: 'Languages:', certificats: 'Certificates', voirCertificat: 'View certificate',
    travaux: 'Labs and coursework', introTp: 'Exercises and mini-projects from my degree, added regularly.', ouvrir: 'Open the work', aucun: 'The first pieces are coming soon.', filtrerTp: 'Filter labs', autresTp: 'Other work', nombreTp: (n) => (n > 1 ? 'labs' : 'lab'), semestres: { S5: 'Semester 5', S4: 'Semester 4', S3: 'Semester 3' },
    coupe: 'Slice', segmentation: 'Show segmentation', note: 'Simulated illustration of how it works, not a patient scan or a model output.', scanner: 'Animated diagram of a chest slice with a segmented area',
    parlons: 'Tell me about your project', copier: 'Copy email address', copie: 'Address copied.', echec: 'Could not copy. Please select the address above.',
    nom: 'Name', objet: 'Subject', message: 'Message', gmail: 'Write with Gmail', messagerie: 'Other email app', aide: 'The message opens already filled in: you only need to send it. If nothing opens, copy the email address.',
    rubriques: { ia: 'AI', developpement: 'Development', autres: 'Other' }, autre: ['/', 'fr', 'FR', 'Version française'],
  },
};

// Gabarit HTML : toute valeur est échappée, sauf un morceau déjà produit par h``.
class Html { constructor(s) { this.s = s; } }
const sur = (v) => v instanceof Html ? v.s
  : Array.isArray(v) ? v.map(sur).join('')
  : v == null || v === false ? ''
  : String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const h = (parties, ...valeurs) => new Html(parties.reduce((s, p, i) => s + sur(valeurs[i - 1]) + p));

export function page(c, langue, origine) {
  const ui = UI[langue];
  const t = (v) => (typeof v === 'string' ? v : v?.[langue] || v?.fr || '');
  const lignes = (v) => t(v).split('\n').map((l) => l.trim()).filter(Boolean);
  const p = c.profil[0];
  const [prenom, ...reste] = p.nom.split(' ');
  const [urlAutre, codeAutre, nomAutre, libelleAutre] = ui.autre;

  const image = (src, titre) => src && h`<img class="capture" src="${src}" alt="${titre}" loading="lazy" decoding="async">`;
  const lien = (url, texte, titre, classe = 'lien') => url && h`<a class="${classe}" href="${url}" aria-label="${texte} : ${titre}">${texte}</a>`;

  // Fiche qui s'ouvre au clic (popover natif, sans JavaScript)
  const ouvrir = (x) => h`popovertarget="fiche-${x.id}"`;
  const fiche = (x, contenu) => h`<dialog class="fiche" id="fiche-${x.id}" popover aria-label="${t(x.titre)}"><button class="lien fermer" ${ouvrir(x)}>${ui.fermer}</button>${contenu}</dialog>`;
  const grande = (x) => x.image && h`<img src="${x.image}" alt="${t(x.titre)}" loading="lazy">`;
  const vignette = (x) => (x.image ? h`<img src="${x.image}" alt="" loading="lazy" decoding="async">` : h`<span aria-hidden="true">${t(x.titre)}</span>`);

  const projet = (x) => {
    const parties = ['contexte', 'defi', 'solution', 'resultat'].filter((k) => t(x[k]));
    const outils = (x.outils ?? '').split(',').map((o) => o.trim()).filter(Boolean);
    const voir = parties.length ? ui.etude : ui.voirDetails;
    const etiquettes = outils.length > 0 && h`<ul class="etiquettes">${outils.map((o) => h`<li>${o}</li>`)}</ul>`;
    return h`<article class="projet" data-categorie="${x.categorie}">
      <button class="visuel" ${ouvrir(x)} aria-label="${voir} : ${x.titre}">${vignette(x)}${t(x.badge) && h`<b>${t(x.badge)}</b>`}</button>
      <div class="texte"><p class="domaine"><span>${t(x.type)}</span><span>${x.annee}</span></p>
        <h3>${x.titre}</h3><p class="doux">${t(x.resume)}</p>${etiquettes}
        <p class="liens"><button class="lien" ${ouvrir(x)} aria-label="${voir} : ${x.titre}">${voir} →</button>${lien(x.essai, ui.essai, x.titre)}${lien(x.demo, ui.demo, x.titre)}</p></div>
      ${fiche(x, h`${x.scanner ? scanner(ui) : grande(x)}<div class="pile"><p class="type">${t(x.badge)}</p><h3>${x.titre}</h3><p>${t(x.resume)}</p>
        ${lignes(x.etapes).length > 0 && h`<ol class="etapes">${lignes(x.etapes).map((e) => h`<li>${e}</li>`)}</ol>`}
        ${parties.length > 0 && h`<dl>${parties.map((k) => h`<dt>${ui[k]}</dt><dd>${t(x[k])}</dd>`)}</dl>`}${etiquettes}
        <p class="liens">${lien(x.essai, ui.essai, x.titre, 'bouton')}${lien(x.demo, ui.demo, x.titre, 'bouton')}${lien(x.code, ui.code, x.titre)}</p></div>`)}
    </article>`;
  };
  const filtres = (nom, legende, choix) => h`<fieldset class="filtres"><legend class="masque">${legende}</legend>${[['tous', ui.tous], ...choix].map(([cle, texte], i) => h`<label><input type="radio" name="${nom}" value="${cle}" autocomplete="off"${i === 0 && h` checked`}>${texte}</label>`)}</fieldset>`;
  const categories = Object.entries(ui.categories).filter(([cle]) => c.projet.some((x) => x.categorie === cle));

  const certificat = (x) => h`<article class="carte">
      ${x.image ? h`<button class="vignette" ${ouvrir(x)} aria-label="${ui.voirCertificat} : ${t(x.titre)}">${vignette(x)}</button>` : h`<div class="vignette">${vignette(x)}</div>`}
      <p class="type">${t(x.detail)}</p><h3>${t(x.titre)}</h3>${lien(x.lien, ui.voirCertificat, t(x.titre))}
      ${x.image && fiche(x, h`${grande(x)}<h3>${t(x.titre)}</h3><p class="type">${t(x.detail)}</p>`)}
    </article>`;

  const mois = new Intl.DateTimeFormat(langue, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const tp = (x) => h`<li>${image(x.image, t(x.titre))}<p class="type"><time datetime="${x.date}">${mois.format(new Date(x.date))}</time></p>
    <h4>${t(x.titre)}</h4><p class="doux">${t(x.description)}</p>${x.outils && h`<p class="doux">${x.outils}</p>`}${lien(x.lien, ui.ouvrir, t(x.titre))}</li>`;
  // TP rangés par semestre, puis par cours. Chaque cours se déplie au clic.
  const semestre = ([cle, nom]) => {
    const liste = c.tp.filter((x) => (x.semestre || '') === cle).sort((a, b) => a.date.localeCompare(b.date));
    const cours = Object.entries(Object.groupBy(liste, (x) => `${x.rubrique}|${t(x.cours)}`));
    return liste.length > 0 && h`<div class="semestre"><h3>${nom}</h3>${cours.map(([, tps]) => h`<details class="cours" data-rubrique="${tps[0].rubrique}">
      <summary><span>${t(tps[0].cours) || ui.rubriques[tps[0].rubrique]}</span><span class="doux">${tps.length} ${ui.nombreTp(tps.length)}</span></summary><ul>${tps.map(tp)}</ul></details>`)}</div>`;
  };
  const rubriques = Object.entries(ui.rubriques).filter(([cle]) => c.tp.some((x) => x.rubrique === cle));
  const liensParcours = (x) => lignes(x.liens).map((l) => l.split('|').map((s) => s.trim())).filter(([, u]) => u?.startsWith('https://'));

  return h`<!doctype html>
<html lang="${langue}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${p.nom} · ${t(p.role)}</title>
<meta name="description" content="${t(p.accroche)}">
<meta property="og:title" content="${p.nom} · ${t(p.role)}"><meta property="og:description" content="${t(p.accroche)}"><meta property="og:type" content="website">
<link rel="alternate" hreflang="fr" href="${origine}/"><link rel="alternate" hreflang="en" href="${origine}/en">
<link rel="preload" href="/titres.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/textes.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/site.css"><script src="/theme.js"></script><script src="/site.js" defer></script>
</head>
<body>
<a class="saut" href="#contenu">${ui.contenu}</a>
<header><div class="cadre">
  <a class="marque" href="#contenu">${p.nom}</a>
  <nav>${['projets', 'competences', 'parcours', 'certificats', 'tp', 'contact'].map((k) => h`<a href="#${k}">${ui[k]}</a>`)}</nav>
  <div class="reglages"><a href="${urlAutre}" hreflang="${codeAutre}" lang="${codeAutre}" aria-label="${libelleAutre}">${nomAutre}</a>
  <button id="theme" type="button" aria-label="${ui.theme}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/></svg></button></div>
</div></header>
<main id="contenu">

<section class="cadre accueil"><div>
  <h1>${prenom}<br>${reste.join(' ')}</h1><p class="role">${t(p.role)}</p><p class="accroche">${t(p.accroche)}</p>
  <p class="liens"><a class="bouton" href="#projets">${ui.voirProjets}</a>${p.cv && h`<a class="bouton contour" href="${p.cv}" download="CV ${p.nom}.pdf">${ui.cv}</a>`}</p>
  <p class="doux">${t(p.disponible)}</p></div>
  ${p.portrait && h`<img src="${p.portrait}" alt="${ui.portrait} ${p.nom}" fetchpriority="high">`}
</section>

${c.distinction.length > 0 && h`<section class="distinctions" aria-label="${ui.distinctions}"><ul class="cadre">${c.distinction.map((d) => h`<li><strong>${t(d.titre)}</strong>${t(d.detail)}</li>`)}</ul></section>`}

<section id="projets" class="cadre bloc">
  <div class="titre"><div><p class="type">${ui.etudes}</p><h2>${ui.phares}</h2></div>
    ${filtres('filtre', ui.filtrer, categories)}</div>
  <div class="projets">${c.projet.map(projet)}</div>
</section>

<section id="competences" class="bande"><div class="cadre bloc"><h2>${ui.competences}</h2>
  <dl class="competences">${c.competence.map((x) => h`<div><dt>${t(x.titre)}</dt><dd>${t(x.detail)}</dd></div>`)}</dl>
  ${t(p.langues) && h`<p class="langues"><strong>${ui.langues}</strong> ${t(p.langues)}</p>`}</div>
</section>

<section id="parcours" class="cadre bloc"><h2>${ui.parcours}</h2>
  <ol class="lignes">${c.parcours.map((x) => h`<li><p class="type">${t(x.periode)}</p><div class="pile"><h3>${t(x.titre)}</h3><p class="doux">${t(x.detail)}</p>
    ${liensParcours(x).length > 0 && h`<p class="liens">${liensParcours(x).map(([n, u]) => h`<a class="lien" href="${u}">${n}</a>`)}</p>`}</div></li>`)}</ol>
</section>

<section id="certificats" class="bande"><div class="cadre bloc"><h2>${ui.certificats}</h2>
  <div class="vitrine">${c.certification.map(certificat)}</div></div>
</section>

<section id="tp" class="cadre bloc">
  <div class="titre"><div><h2>${ui.travaux}</h2><p class="doux">${ui.introTp}</p></div>
    ${rubriques.length > 1 && filtres('filtre-tp', ui.filtrerTp, rubriques)}</div>
  ${c.tp.length ? [...Object.entries(ui.semestres), ['', ui.autresTp]].map(semestre) : h`<p class="doux vide">${ui.aucun}</p>`}
</section>

<section id="contact" class="bande" data-email="${p.email}"><div class="cadre bloc deux">
  <div><img class="avatar" src="/avatar.webp" alt="" width="120" height="120" loading="lazy">
    <h2>${ui.parlons}</h2><p class="doux">${t(p.contact)}</p><p class="email"><a href="mailto:${p.email}">${p.email}</a>${p.telephone && h`<br><a href="tel:${p.telephone.replace(/[^+\d]/g, '')}">${p.telephone}</a>`}</p>
    <button class="bouton contour" type="button" id="copier">${ui.copier}</button>
    <p class="etat" role="status" data-ok="${ui.copie}" data-echec="${ui.echec}"></p>
    <p class="liens">${p.linkedin && h`<a class="lien" href="${p.linkedin}">LinkedIn</a>`}${p.github && h`<a class="lien" href="${p.github}">GitHub</a>`}</p></div>
  <form><label for="nom">${ui.nom}</label><input id="nom" name="nom" autocomplete="name" required>
    <label for="objet">${ui.objet}</label><input id="objet" name="objet" required>
    <label for="message">${ui.message}</label><textarea id="message" name="message" rows="5" required></textarea>
    <div class="envoi"><button class="bouton" value="gmail">${ui.gmail}</button><button class="bouton contour" value="messagerie">${ui.messagerie}</button></div><p class="etat">${ui.aide}</p></form>
</div></section>
</main>
<footer class="cadre"><p>© ${new Date().getFullYear()} ${p.nom}</p></footer>
</body>
</html>`.s;
}

const scanner = (ui) => h`<div class="scanner"><canvas width="640" height="500" role="img" aria-label="${ui.scanner}"></canvas>
  <div><label for="coupe">${ui.coupe} <output for="coupe">29</output> / 60</label><input id="coupe" type="range" min="1" max="60" value="29">
  <label class="case"><input id="segmentation" type="checkbox" checked> ${ui.segmentation}</label></div><p>${ui.note}</p></div>`;
