const $ = (s) => document.querySelector(s);
navigator.serviceWorker?.register('/sw.js');

$('#theme').onclick = () => {
  const d = document.documentElement.dataset;
  d.theme = d.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', d.theme); } catch {}
};

// ---------- Contact
const email = $('#contact').dataset.email;
$('#copier').onclick = async () => {
  const etat = $('#contact [role=status]');
  try { await navigator.clipboard.writeText(email); etat.textContent = etat.dataset.ok; } catch { etat.textContent = etat.dataset.echec; }
};
$('#contact form').onsubmit = (e) => {
  e.preventDefault();
  const { nom, objet, message } = Object.fromEntries(new FormData(e.target));
  const corps = `${message}\n\n${nom}`.replace(/\r?\n/g, '\r\n');
  const [sujet, texte] = [objet, corps].map(encodeURIComponent);
  // mailto n'ouvre rien si le visiteur n'a pas de messagerie configurée : Gmail passe donc par son site.
  if (e.submitter?.value === 'gmail') open(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${sujet}&body=${texte}`, '_blank', 'noopener');
  else location.href = `mailto:${email}?subject=${sujet}&body=${texte}`;
};

// ---------- Scanner simulé : un dessin, aucune donnée médicale
const toile = $('.scanner canvas');
if (toile) {
  const c = toile.getContext('2d'), curseur = $('#coupe'), caseSeg = $('#segmentation');
  let graine = 7;
  const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
  const vaisseaux = Array.from({ length: 90 }, () => ({
    cote: alea() < .5 ? -1 : 1, angle: alea() * 6.283, distance: Math.sqrt(alea()) * .86, rayon: 1.2 + alea() * 3.4, z: alea(), longueur: .12 + alea() * .25,
  }));
  const forme = (x, y, rx, ry, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), rot, 0, 6.2832); };
  const ovale = (x, y, rx, ry, couleur, rot) => { forme(x, y, rx, ry, rot); c.fillStyle = couleur; c.fill(); };
  const presence = (z, centre, etendue) => Math.max(0, 1 - ((z - centre) / etendue) ** 2);

  const dessiner = () => {
    const z = (curseur.value - 1) / 59, volume = Math.sin(Math.PI * (.18 + z * .72)), lx = 78 + 32 * volume, ly = 82 + 52 * volume;
    $('.scanner output').textContent = curseur.value;
    c.filter = 'none'; c.fillStyle = '#090c1a'; c.fillRect(0, 0, 640, 500); c.filter = 'blur(1.5px)';
    ovale(320, 255, 272, 192, '#51566b'); ovale(320, 255, 258, 178, '#7d8296');
    for (const k of [-1, 1]) { // côtes, poumon, vaisseaux
      const x = 320 + k * 128;
      for (let i = 0; i < 9; i++) { const a = -2.2 + i * .55; ovale(x + Math.cos(a) * (lx + 15) * k, 250 + Math.sin(a) * (ly + 13), 9, 4.5, '#cdd1de', (a + 1.57) * k); }
      ovale(x, 250, lx, ly, '#151929', k * .12);
      for (const v of vaisseaux) {
        const f = v.cote === k ? presence(z, v.z, v.longueur) : 0;
        if (f > .02) ovale(x + Math.cos(v.angle) * v.distance * lx, 250 + Math.sin(v.angle) * v.distance * ly, v.rayon * f * 1.5, v.rayon * f, '#aeb4c8', v.angle);
      }
    }
    ovale(320, 238, 46, 96, '#858a9e'); ovale(334, 214 + z * 26, 40 + 34 * z, 34 + 32 * z, '#a4a9bb', .5); // cœur
    ovale(320, 372, 36, 29, '#d9dce6'); ovale(320, 408, 13, 18, '#d9dce6'); ovale(320, 380, 11, 9, '#6c7186'); ovale(362, 334, 17, 17, '#c3c7d5'); // vertèbre, aorte
    const artere = presence(z, .45, .33), caillot = presence(z, .47, .2);
    if (artere > .02) { ovale(262, 236, 48 * artere, 15 * artere, '#e4e6ee', -.25); ovale(376, 230, 44 * artere, 14 * artere, '#e4e6ee', .3); }
    if (caillot > .02) ovale(242, 241, 19 * caillot, 9 * caillot, '#7b8094', -.25);
    c.filter = 'none';
    if (caillot > .02 && caseSeg.checked) {
      ovale(242, 241, 21 * caillot, 11 * caillot, 'rgba(255,72,106,.6)', -.25);
      c.strokeStyle = '#ff8a9f'; c.lineWidth = 2; c.stroke(); c.strokeRect(206, 213, 72, 56);
    }
  };
  let libre = true;
  curseur.oninput = () => { libre = false; dessiner(); };
  caseSeg.onchange = dessiner;
  dessiner();

  // Un seul balayage à l'arrivée, qui s'arrête sur la zone segmentée
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) new IntersectionObserver((vues, obs) => {
    if (!vues.some((v) => v.isIntersecting)) return;
    obs.disconnect();
    const debut = performance.now();
    requestAnimationFrame(function avancer(t) {
      if (!libre) return;
      const p = Math.min(1, Math.max(0, (t - debut) / 1800));
      curseur.value = Math.round(4 + 25 * (1 - (1 - p) ** 3)); dessiner();
      if (p < 1) requestAnimationFrame(avancer);
    });
  }, { threshold: .4 }).observe(toile);
}
