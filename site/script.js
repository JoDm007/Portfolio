(() => {
  const root = document.documentElement;
  const $ = id => document.getElementById(id);
  const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const read = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };

  // Langue : le français est dans la page, l'anglais dans les attributs data-en*
  const texts = [...document.querySelectorAll('[data-en]')].map(el => ({ el, fr: el.textContent, en: el.dataset.en }));
  const labels = [...document.querySelectorAll('[data-en-label]')].map(el => ({ el, fr: el.getAttribute('aria-label'), en: el.dataset.enLabel }));
  const alts = [...document.querySelectorAll('[data-en-alt]')].map(el => ({ el, fr: el.alt, en: el.dataset.enAlt }));
  const titles = { fr: document.title, en: 'Joseph DATE-MASSÉ · Full-stack developer and AI engineer in Lomé' };
  let lang = 'fr';
  function setLang(l) {
    lang = l;
    root.lang = l;
    document.title = titles[l];
    texts.forEach(t => { t.el.textContent = t[l]; });
    labels.forEach(t => t.el.setAttribute('aria-label', t[l]));
    alts.forEach(t => { t.el.alt = t[l]; });
    $('lang').textContent = l === 'fr' ? 'EN' : 'FR';
    $('lang').setAttribute('aria-label', l === 'fr' ? 'Switch to English' : 'Passer en français');
    $('copied').textContent = '';
  }
  $('lang').addEventListener('click', () => { setLang(lang === 'fr' ? 'en' : 'fr'); store('jdm-lang', lang); });
  if (read('jdm-lang') === 'en') setLang('en');

  // Thème : suit le système tant que le visiteur n'a pas choisi
  $('theme').addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    store('jdm-theme', root.dataset.theme);
  });

  // Contact
  const mail = 'datemassejoseph@gmail.com';
  $('copy').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(mail);
      $('copied').textContent = lang === 'fr' ? 'Adresse copiée.' : 'Address copied.';
    } catch (e) {
      $('copied').textContent = lang === 'fr' ? 'Copie impossible. Sélectionnez l’adresse ci-dessus.' : 'Could not copy. Please select the address above.';
    }
  });
  $('form').addEventListener('submit', e => {
    e.preventDefault();
    const body = $('message').value.trim() + '\n\n' + $('name').value.trim();
    location.href = `mailto:${mail}?subject=${encodeURIComponent($('subject').value.trim())}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
  });

  // Coupe de thorax simulée (dessin, aucune donnée médicale)
  const cv = $('ct'), c = cv.getContext('2d'), range = $('slice'), seg = $('seg');
  let s = 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const vessels = Array.from({ length: 90 }, () => ({
    side: rnd() < .5 ? -1 : 1, a: rnd() * 6.283, d: Math.sqrt(rnd()) * .86,
    r: 1.2 + rnd() * 3.4, z: rnd(), len: .12 + rnd() * .25, drift: (rnd() - .5) * 90
  }));
  const grain = document.createElement('canvas');
  grain.width = 640; grain.height = 500;
  const g = grain.getContext('2d'), px = g.createImageData(640, 500);
  for (let i = 0; i < px.data.length; i += 4) { px.data[i] = px.data[i + 1] = px.data[i + 2] = rnd() * 255; px.data[i + 3] = 20; }
  g.putImageData(px, 0, 0);

  const oval = (x, y, rx, ry, fill, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(rx, .1), Math.max(ry, .1), rot, 0, 6.2832); c.fillStyle = fill; c.fill(); };
  function draw() {
    const n = +range.value, z = (n - 1) / 59, bulge = Math.sin(Math.PI * (.18 + z * .72));
    $('sliceOut').textContent = n;
    c.filter = 'none'; c.fillStyle = '#090c1a'; c.fillRect(0, 0, 640, 500);
    c.filter = 'blur(1.5px)';
    oval(320, 255, 272, 192, '#51566b'); oval(320, 255, 258, 178, '#7d8296');
    const lx = 78 + 32 * bulge, ly = 82 + 52 * bulge;
    for (const k of [-1, 1]) {
      const x = 320 + k * 128;
      for (let i = 0; i < 9; i++) { const a = -2.2 + i * .55; oval(x + Math.cos(a) * (lx + 15) * k, 250 + Math.sin(a) * (ly + 13), 9, 4.5, '#cdd1de', (a + 1.57) * k); }
      oval(x, 250, lx, ly, '#151929', k * .12);
      c.save(); c.beginPath(); c.ellipse(x, 250, lx, ly, k * .12, 0, 6.2832); c.clip();
      for (const v of vessels) {
        const dz = (z - v.z) / v.len;
        if (v.side !== k || Math.abs(dz) > 1) continue;
        const f = 1 - dz * dz;
        oval(x + Math.cos(v.a) * v.d * lx + dz * v.drift * .3, 250 + Math.sin(v.a) * v.d * ly + dz * v.drift * .2, v.r * f * 1.5, v.r * f, '#aeb4c8', v.a);
      }
      c.restore();
    }
    oval(320, 238, 46, 96, '#858a9e'); oval(334, 214 + z * 26, 40 + 34 * z, 34 + 32 * z, '#a4a9bb', .5);
    oval(320, 372, 36, 29, '#d9dce6'); oval(320, 408, 13, 18, '#d9dce6'); oval(320, 380, 11, 9, '#6c7186');
    oval(362, 334, 17, 17, '#c3c7d5');
    // Artères pulmonaires, visibles au milieu du volume
    const art = Math.max(0, 1 - ((z - .45) / .33) ** 2);
    if (art > .02) {
      oval(262, 236, 48 * art, 15 * art, '#e4e6ee', -.25);
      oval(376, 230, 44 * art, 14 * art, '#e4e6ee', .3);
    }
    const clot = Math.max(0, 1 - ((z - .47) / .2) ** 2);
    if (clot > .02) oval(242, 241, 19 * clot, 9 * clot, '#7b8094', -.25);
    c.filter = 'none';
    c.drawImage(grain, 0, 0);
    if (clot > .02 && seg.checked) {
      c.beginPath(); c.ellipse(242, 241, 21 * clot, 11 * clot, -.25, 0, 6.2832);
      c.fillStyle = 'rgba(255,72,106,.6)'; c.fill();
      c.strokeStyle = '#ff8a9f'; c.lineWidth = 2; c.stroke();
      c.strokeRect(242 - 36, 241 - 28, 72, 56);
    }
  }
  let stopped = false;
  const stop = () => { stopped = true; };
  range.addEventListener('input', () => { stop(); draw(); });
  range.addEventListener('pointerdown', stop);
  seg.addEventListener('change', draw);
  draw();

  // Un seul balayage à l'arrivée, qui s'arrête sur la zone segmentée
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    range.value = 29; draw();
  } else {
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      if (stopped) return;
      const t0 = performance.now();
      requestAnimationFrame(function step(t) {
        if (stopped) return;
        const p = Math.min(1, Math.max(0, (t - t0) / 1800));
        range.value = Math.round(4 + 25 * (1 - (1 - p) ** 3)); draw();
        if (p < 1) requestAnimationFrame(step);
      });
    }, { threshold: .4 });
    io.observe(cv);
  }
})();
