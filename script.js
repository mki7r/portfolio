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
  scene = (scene + step + landscapes.length) % landscapes.length;
  if (step) releaseBirds(hero.clientWidth * (arabic ? 0.32 : 0.68), hero.clientHeight * 0.68);
  images.forEach((img, i) => img.classList.toggle('active', scene === i % landscapes.length));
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
  [$('#theme'), 'الوضع الليلي'],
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
    ctx.fillStyle = document.documentElement.classList.contains('night') ? '#daeaff' : '#14273a';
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

const theme = $('#theme');
const sky = $('#stars');
const skyContext = sky.getContext('2d');
let visible = false;
let frame;
let lastPaint = 0;
let stars = [];
let skyWidth, skyHeight, imageWidth, imageTop, imageLeft;

function sizeSky() {
  skyWidth = sky.clientWidth;
  skyHeight = sky.clientHeight;
  const scale = Math.min(devicePixelRatio, 2);
  sky.width = skyWidth * scale;
  sky.height = skyHeight * scale;
  skyContext.setTransform(scale, 0, 0, scale, 0, 0);
  // Positions are local to the mirrored landscape, even in Arabic.
  imageWidth = images[0].offsetWidth;
  imageTop = images[0].offsetTop;
  imageLeft = images[0].offsetLeft;
  stars = Array.from({ length: Math.min(480, Math.ceil((skyWidth * skyHeight) / 3000)) }, () => ({
    x: Math.random() * skyWidth,
    y: Math.random() * skyHeight,
    radius: 0.45 + Math.random() ** 3 * 1.15,
    phase: Math.random() * Math.PI * 2,
  }));
  updateSky();
}

function drawSky(now) {
  if (!reduce.matches) frame = requestAnimationFrame(drawSky);
  if (now - lastPaint < 33) return;
  lastPaint = now;
  const time = reduce.matches ? 0 : now / 1000;
  const c = skyContext;
  c.clearRect(0, 0, skyWidth, skyHeight);
  c.fillStyle = '#e6f4ff';
  for (const star of stars) {
    const { radius, y, phase } = star;
    const x = (star.x + time * radius * 4) % skyWidth;
    // Fade before the ridge and around the bright lunar disc.
    const u = (x - imageLeft) / imageWidth;
    const v = (y - imageTop) / imageWidth;
    const horizon = 0.41 - 0.13 * u - 0.19 * Math.max(0, u - 0.45);
    const moon = Math.hypot(u - 0.714, v - 0.18);
    const fade = Math.min(1, (horizon - v) * 16, (moon - 0.115) * 30);
    if (fade <= 0) continue;
    const light = 0.58 + 0.38 * Math.sin(time * (1 + radius) + phase);
    c.globalAlpha = light * fade;
    c.beginPath();
    c.arc(x, y, radius, 0, Math.PI * 2);
    c.fill();
    if (radius > 1.5) {
      c.globalAlpha *= 0.6;
      c.fillRect(x - 4, y - 0.4, 8, 0.8);
      c.fillRect(x - 0.4, y - 4, 0.8, 8);
    }
  }
}

function updateSky() {
  cancelAnimationFrame(frame);
  if (!visible || document.hidden || !document.documentElement.classList.contains('night')) return;
  lastPaint = -Infinity;
  drawSky(performance.now());
}

function applyTheme(night) {
  document.documentElement.classList.toggle('night', night);
  theme.setAttribute('aria-pressed', String(night));
  $('meta[name="theme-color"]').content = night ? '#031225' : '#faf3e6';
  updateSky();
}
theme.onclick = () => {
  const night = !document.documentElement.classList.contains('night');
  applyTheme(night);
  try {
    localStorage.setItem('theme', night ? 'night' : 'day');
  } catch {}
};
applyTheme(document.documentElement.classList.contains('night'));
const resizeSky = new ResizeObserver(sizeSky);
resizeSky.observe(hero);
resizeSky.observe(images[0]);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updateSky();
}).observe(hero);
reduce.addEventListener('change', updateSky);
document.addEventListener('visibilitychange', updateSky);
