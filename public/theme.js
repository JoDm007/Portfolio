// Chargé avant l'affichage pour éviter un flash : choix enregistré, sinon thème de l'appareil.
let theme = null;
try { theme = localStorage.getItem('theme'); } catch {}
document.documentElement.dataset.theme = theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
