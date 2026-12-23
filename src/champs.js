// Description des contenus. L'espace admin et les contrôles en découlent :
// pour ajouter un champ, on l'ajoute ici puis on l'affiche dans page.js.
// [nom, libellé, genre, options] — « bi » : champ traduisible en anglais.
export const TYPES = {
  profil: { nom: 'Profil', unique: true, champs: [
    ['nom', 'Nom', 'texte', { requis: true }],
    ['role', 'Métier', 'texte', { bi: true }],
    ['accroche', 'Accroche', 'long', { bi: true }],
    ['disponible', 'Disponibilité', 'long', { bi: true }],
    ['portrait', 'Photo', 'image'],
    ['cv', 'CV (PDF)', 'pdf'],
    ['langues', 'Langues parlées', 'texte', { bi: true }],
    ['contact', 'Texte de la section contact', 'long', { bi: true }],
    ['email', 'Email', 'texte', { requis: true }],
    ['telephone', 'Téléphone (visible par tous, vide = masqué)', 'tel'],
    ['linkedin', 'LinkedIn', 'lien'],
    ['github', 'GitHub', 'lien'],
  ] },
  projet: { nom: 'Projets', champs: [
    ['titre', 'Titre', 'texte', { requis: true }],
    ['categorie', 'Catégorie (filtre)', 'choix', { choix: { ia: 'IA & Data', cyber: 'Cybersécurité', web: 'Full-Stack' }, requis: true }],
    ['type', 'Domaine', 'texte', { bi: true }],
    ['annee', 'Année', 'texte'],
    ['badge', 'Badge sur l’image (prix, rôle…)', 'texte', { bi: true }],
    ['resume', 'Résumé', 'long', { bi: true }],
    ['image', 'Image du projet', 'image'],
    ['demo', 'Lien de la vidéo (Google Drive)', 'lien'],
    ['essai', 'Lien pour essayer en ligne', 'lien'],
    ['code', 'Lien du code (GitHub)', 'lien'],
    ['outils', 'Outils, séparés par des virgules', 'texte'],
    ['etapes', 'Étapes, une par ligne', 'long', { bi: true }],
    ['contexte', 'Étude de cas : contexte', 'long', { bi: true }],
    ['defi', 'Étude de cas : défi', 'long', { bi: true }],
    ['solution', 'Étude de cas : solution', 'long', { bi: true }],
    ['resultat', 'Étude de cas : résultat', 'long', { bi: true }],
    ['scanner', 'Montrer l’animation du scanner dans l’étude de cas', 'case'],
  ] },
  tp: { nom: 'Travaux pratiques', champs: [
    ['titre', 'Titre', 'texte', { bi: true, requis: true }],
    ['semestre', 'Semestre', 'choix', { choix: { S5: 'Semestre 5', S4: 'Semestre 4', S3: 'Semestre 3' } }],
    ['cours', 'Cours', 'texte', { bi: true }],
    ['rubrique', 'Rubrique', 'choix', { choix: { ia: 'TP IA', developpement: 'TP Développement', autres: 'Autres TP' }, requis: true }],
    ['date', 'Date', 'date', { requis: true }],
    ['description', 'Description', 'long', { bi: true }],
    ['image', 'Image', 'image'],
    ['lien', 'Lien du TP (Drive ou GitHub)', 'lien'],
    ['outils', 'Outils, séparés par des virgules', 'texte'],
  ] },
  distinction: { nom: 'Distinctions', champs: [
    ['titre', 'Titre', 'texte', { bi: true, requis: true }],
    ['detail', 'Détail', 'texte', { bi: true }],
  ] },
  competence: { nom: 'Compétences', champs: [
    ['titre', 'Domaine', 'texte', { bi: true, requis: true }],
    ['detail', 'Compétences', 'long', { bi: true }],
  ] },
  parcours: { nom: 'Parcours', champs: [
    ['titre', 'Titre', 'texte', { bi: true, requis: true }],
    ['periode', 'Période', 'texte', { bi: true }],
    ['detail', 'Détail', 'long', { bi: true }],
    ['liens', 'Liens, un par ligne : Nom | https://...', 'long', { bi: true }],
  ] },
  certification: { nom: 'Certificats', champs: [
    ['titre', 'Intitulé', 'texte', { bi: true, requis: true }],
    ['detail', 'Organisme et année', 'texte', { bi: true }],
    ['image', 'Image du certificat', 'image'],
    ['lien', 'Lien du certificat ou de la vidéo (Google Drive)', 'lien'],
  ] },
};

/** Ne garde que les champs connus et refuse les valeurs invalides. */
export function valider(type, recu) {
  const data = {};
  for (const [nom, libelle, genre, { bi, requis, choix } = {}] of TYPES[type].champs) {
    if (genre === 'case') { data[nom] = recu?.[nom] === true; continue; }
    const lire = (v) => String(v ?? '').trim().slice(0, 5000);
    const v = bi ? { fr: lire(recu?.[nom]?.fr), en: lire(recu?.[nom]?.en) } : lire(recu?.[nom]);
    const valeur = bi ? v.fr : v;
    const refuser = (raison) => { throw new Error(`${libelle} : ${raison}`); };
    if (requis && !valeur) refuser('ce champ est obligatoire.');
    if (valeur && genre === 'lien' && !(URL.canParse(valeur) && valeur.startsWith('https://'))) refuser('le lien doit commencer par https://');
    if (valeur && genre === 'tel' && !/^\+?[\d\s().-]{6,24}$/.test(valeur)) refuser('numéro invalide. Exemple : +228 90 00 00 00');
    if (valeur && genre === 'date' && !(/^\d{4}-\d\d-\d\d$/.test(valeur) && !isNaN(Date.parse(valeur)))) refuser('date invalide.');
    if (valeur && genre === 'choix' && !Object.hasOwn(choix, valeur)) refuser('choix inconnu.');
    if (valeur && (genre === 'image' || genre === 'pdf') && !/^\/[\w.-]+(\/[\w.-]+)?$/.test(valeur)) refuser('fichier invalide.');
    data[nom] = v;
  }
  return data;
}
