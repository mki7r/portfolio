const $ = (selector) => document.querySelector(selector);
const header = $('header');
const menu = $('#menu');
const links = [...document.querySelectorAll('nav a')];
const sections = links.map((link) => $(link.hash));
const hero = $('#hero');
const images = document.querySelectorAll('.landscape img');
const landscapes = [
  ['Asir Mountains', 'جبال عسير'],
  ['Empty Quarter', 'الربع الخالي'],
  ['Red Sea', 'البحر الأحمر'],
];
let scene = 0;
let arabic = false;

function showScene(step) {
  scene = (scene + step + images.length) % images.length;
  if (step) releaseBirds(hero.clientWidth * (arabic ? 0.32 : 0.68), hero.clientHeight * 0.68);
  images.forEach((img, i) => img.classList.toggle('active', scene === i));
  $('#scene').textContent = landscapes[scene][arabic ? 1 : 0];
}
$('#prev').onclick = () => showScene(-1);
$('#next').onclick = () => showScene(1);
let touch;
hero.addEventListener(
  'touchstart',
  (event) => {
    touch = event.touches.length === 1 ? event.touches[0] : null;
  },
  { passive: true },
);
hero.addEventListener('touchend', (event) => {
  if (!touch) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touch.clientX;
  if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(end.clientY - touch.clientY)) {
    showScene(dx < 0 ? 1 : -1);
  }
});
const motion = matchMedia('(prefers-reduced-motion: no-preference) and (pointer: fine)');
hero.addEventListener('pointermove', (event) => {
  if (!motion.matches) return;
  hero.style.setProperty('--x', (event.clientX / innerWidth - 0.5) * 10 + 'px');
  hero.style.setProperty('--y', (event.clientY / innerHeight - 0.5) * 10 + 'px');
});

function setMenu(open) {
  header.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => setMenu(!header.classList.contains('open'));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
function updateNav() {
  header.classList.toggle('stuck', scrollY > 30);
  const index = sections.findLastIndex((section) => section.getBoundingClientRect().top <= 135);
  links.forEach((link, i) => {
    if (index === i) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll', updateNav, { passive: true });
window.addEventListener('resize', updateNav);

document.querySelectorAll('article').forEach((article) => {
  const dialog = article.querySelector('dialog');
  article.querySelector('.project').onclick = () => dialog.showModal();
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
});
function expandAnchor() {
  const target = document.getElementById(location.hash.slice(1));
  if (target instanceof HTMLDetailsElement) target.open = true;
}
window.addEventListener('hashchange', expandAnchor);
expandAnchor();

const translations = document.querySelectorAll('[data-ar]');
translations.forEach((el) => (el.dataset.en = el.textContent));
const labels = [
  [menu, 'القائمة'],
  [$('#prev'), 'المشهد السابق'],
  [$('#next'), 'المشهد التالي'],
  ...Array.from(document.querySelectorAll('dialog button'), (button) => [button, 'إغلاق']),
];
labels.forEach(([el]) => (el.dataset.label = el.getAttribute('aria-label')));
const title = document.title;
function setLanguage(ar) {
  arabic = ar;
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
  document.title = ar ? 'محمد الشريف — أخصائي ذكاء اصطناعي ومهندس برمجيات' : title;
  $('#language span').lang = ar ? 'en' : 'ar';
  translations.forEach((el) => (el.textContent = ar ? el.dataset.ar : el.dataset.en));
  labels.forEach(([el, label]) => el.setAttribute('aria-label', ar ? label : el.dataset.label));
  showScene(0);
  updateNav();
}
$('#language').onclick = () => {
  setLanguage(!arabic);
  try {
    localStorage.setItem('language', document.documentElement.lang);
  } catch {}
};
let preferred;
try {
  preferred = localStorage.getItem('language');
} catch {}
setLanguage(preferred === 'ar');

// Draw a brief flock on the sky, keeping the canvas idle between gestures.
const canvas = $('#flock');
const ctx = canvas.getContext('2d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let flight;
function releaseBirds(x, y) {
  if (reduce.matches || !ctx) return;
  cancelAnimationFrame(flight);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.scale(scale, scale);
  const direction = arabic ? -1 : 1;
  const birds = Array.from({ length: 7 }, (_, i) => ({
    offset: (i - 3) * Math.min(19, width / 36),
    speed: 0.84 + Math.random() * 0.32,
    phase: Math.random() * 6,
    size: 4 + Math.random() * 6,
  }));
  const start = performance.now();
  function draw(now) {
    const t = (now - start) / 1000;
    ctx.clearRect(0, 0, width, height);
    if (reduce.matches || t >= 5 || hero.getBoundingClientRect().bottom < 0) return;
    ctx.fillStyle = '#14273a';
    ctx.globalAlpha = Math.min(0.9, t * 2, 5 - t);
    for (const bird of birds) {
      const { phase, offset, size, speed } = bird;
      const progress = 1 - Math.exp(-t * speed * 0.4);
      const wing = Math.sin(phase + t * speed * 10) * 0.41 - 0.12;
      const span = size * (1 - progress * 0.7);
      ctx.save();
      ctx.translate(
        x + direction * (progress * width * 0.29 + offset),
        y - progress * (height * 0.44 - Math.abs(offset)) + Math.sin(phase + t * 2) * 6,
      );
      ctx.scale(span, span);
      ctx.rotate(Math.cos(phase + t) * 0.25);
      ctx.beginPath();
      ctx.moveTo(-1, wing);
      ctx.quadraticCurveTo(-0.52, wing - 0.28, 0, -0.08);
      ctx.quadraticCurveTo(0.52, wing - 0.28, 1, wing);
      ctx.quadraticCurveTo(0.5, wing - 0.06, 0, 0.2);
      ctx.quadraticCurveTo(-0.5, wing - 0.06, -1, wing);
      ctx.fill();
      ctx.restore();
    }
    flight = requestAnimationFrame(draw);
  }
  flight = requestAnimationFrame(draw);
}
hero.addEventListener('click', (event) => {
  if (event.target.closest('a, button') || window.getSelection().toString()) return;
  releaseBirds(event.clientX, event.clientY - hero.getBoundingClientRect().top);
});
