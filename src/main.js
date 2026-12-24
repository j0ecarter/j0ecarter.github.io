// Header and theme
document.querySelector('#year').textContent = new Date().getFullYear();
const clock = document.querySelector('#clock');
const bathTime = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', timeStyle: 'medium' });
function updateClock() {
  clock.textContent = bathTime.format(new Date());
}
updateClock();
setInterval(updateClock, 1000);

const root = document.documentElement;
const themeToggle = document.querySelector('#theme-toggle');
function setTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', theme === 'dark');
}

const systemTheme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
let preference;
try { preference = localStorage.getItem('theme'); } catch { /* Private browsing */ }
setTheme(preference || systemTheme);
themeToggle.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  try { localStorage.setItem('theme', root.dataset.theme); } catch { /* Storage can be disabled. */ }
});

// Each line is a smooth curve across the 1200 x 400 SVG.
const signal = document.querySelector('#signal');
const lines = signal.querySelector('path');
const motion = document.querySelector('#motion');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let pattern = 0;
let phase = 0;
let paused = reducedMotion.matches;
let visible = false;
let frame, lastTime;
const pointer = { x: 0, y: 0 };
const target = { x: 0, y: 0 };

function draw() {
  const count = Math.max(20, Math.min(76, Math.round(signal.clientWidth / 12)));
  const wave = Math.sin(phase) * 36 + pointer.y * 100;
  const shift = Math.cos(phase * .8) * 42 + pointer.x * 185;
  const paths = [];

  for (let i = 0; i <= count; i++) {
    const t = i / count;
    if (pattern === 0) {
      // A ribbon of cubic Bézier curves, with two moving control points.
      const drift = Math.sin(phase + 4 * t) * 42;
      const twist = Math.sin(t * Math.PI) * (105 + 45 * Math.cos(phase));
      paths.push(`M-10 ${280 - 210 * t}
        C ${212 + shift} ${470 - 520 * t + drift}
          ${320 + shift + twist} ${-185 + 680 * t + wave}
          ${580 + shift + twist} ${150 + 150 * t + drift}
        S ${920 + shift - twist} ${570 - 900 * t - wave}
          1210 ${90 + 150 * t}`);
    } else if (pattern === 1) {
      // Vertical lines bending in opposite directions at each end.
      const x = t * 1360 - 80;
      const bend = Math.sin(t * 8 + phase + pointer.x * 2) * 180;
      paths.push(`M${x} -5 C${x + bend} ${260 + wave} ${x - bend} ${140 + wave} ${x} 405`);
    } else {
      // Nested elliptical orbits around an off-centre point.
      const x = 600 + shift + Math.cos(phase + t * 4) * 95;
      const y = 200 + wave * .6 + Math.sin(phase + t * 4) * 45;
      const rx = 44 + t * 825;
      const ry = 20 + t * 270;
      const angle = .52 * Math.sin(phase + t * 4 + pointer.y);
      const dx = rx * Math.cos(angle);
      const dy = rx * Math.sin(angle);
      const arc = `A${rx} ${ry} ${angle * 180 / Math.PI} 0 1`;
      paths.push(`M${x - dx} ${y - dy} ${arc} ${x + dx} ${y + dy} ${arc} ${x - dx} ${y - dy}`);
    }
  }
  lines.setAttribute('d', paths.join(''));
  lines.setAttribute('stroke-width', pattern === 0 ? 1.3 : 2.5);
}

function animate(now) {
  // Cap the redraw rate at about 30 fps and ease towards the pointer.
  const dt = Math.min((now - lastTime) / 1000, .05);
  if (dt >= 1 / 32) {
    phase += dt * .62;
    pointer.x += (target.x - pointer.x) * .16;
    pointer.y += (target.y - pointer.y) * .16;
    draw();
    lastTime = now;
  }
  frame = requestAnimationFrame(animate);
}

// Freeze the current drawing when paused or scrolled out of view.
function syncMotion() {
  cancelAnimationFrame(frame);
  motion.classList.toggle('paused', paused);
  motion.title = paused ? 'Play animation' : 'Pause animation';
  motion.setAttribute('aria-label', motion.title);
  if (visible && !paused) {
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }
}

function trackPointer(event) {
  const bounds = signal.getBoundingClientRect();
  target.x = 2 * (event.clientX - bounds.left) / bounds.width - 1;
  target.y = 2 * (event.clientY - bounds.top) / bounds.height - 1;
}
function release() {
  target.x = 0;
  target.y = 0;
}
signal.addEventListener('pointerdown', trackPointer);
signal.addEventListener('pointermove', trackPointer);
signal.addEventListener('pointerleave', release);
signal.addEventListener('pointercancel', release);
document.querySelector('#variation').addEventListener('click', () => {
  pattern = (pattern + 1) % 3;
  draw();
});
motion.addEventListener('click', () => {
  paused = !paused;
  syncMotion();
});
reducedMotion.addEventListener('change', () => {
  paused = reducedMotion.matches;
  syncMotion();
});
new ResizeObserver(draw).observe(signal);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  syncMotion();
}).observe(signal);
draw();
syncMotion();

// Each card swaps its tools for one example without leaving the page.
// Examples outside Selected work can also have a public GitHub repository.
const otherProjects = {
  portfolio: { label: 'This portfolio', repo: 'j0ecarter.github.io' },
  portal: { label: 'Internal staff portal' },
  hunter: { label: 'Hunter' },
  pybl: { label: 'Pybl Carreg', repo: 'pybl' },
  blog: { label: 'Flask blog', repo: 'flask-blog' }
};
const skillTemplate = document.querySelector('#skill-detail');
for (const [index, card] of document.querySelectorAll('.skill-card').entries()) {
  const tools = [...card.querySelectorAll('.skill-list button')];
  const detail = skillTemplate.content.firstElementChild.cloneNode(true);
  const back = detail.querySelector('.skill-back');
  const source = detail.querySelector('a');
  const example = detail.querySelector('[aria-live]');
  example.id = 'tool-example-' + index;
  back.setAttribute('aria-describedby', example.id);
  let current;

  function showTool(tool) {
    current = tool;
    const project = document.getElementById(tool.dataset.project);
    const name = tool.textContent.trim();
    const { label, repo } = otherProjects[tool.dataset.project] ?? {
      label: project.id === 'emg' ? 'EMG classifier' : project.querySelector('h3').textContent
    };
    const url = repo ? 'https://github.com/j0ecarter/' + repo : project?.querySelector('.out')?.href;
    detail.querySelector('img').src = tool.querySelector('img').src;
    detail.querySelector('h3 span').textContent = name;
    detail.querySelector('p').textContent = tool.dataset.example;
    source.textContent = label;
    if (url) {
      source.href = url;
      source.setAttribute('aria-label', label + ' on GitHub');
    } else {
      source.removeAttribute('href');
      source.removeAttribute('aria-label');
    }

    if (!detail.isConnected) {
      card.append(detail);
      back.focus({ preventScroll: true });
    }
    if (!reducedMotion.matches) {
      example.animate(
        [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 240, easing: 'ease-out' }
      );
    }
  }

  function closeDetail() {
    detail.remove();
    current.focus({ preventScroll: true });
  }

  for (const tool of tools) {
    tool.disabled = false;
    tool.addEventListener('click', () => showTool(tool));
  }
  back.addEventListener('click', closeDetail);
  detail.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDetail();
  });
  detail.querySelector('.skill-actions button').addEventListener('click', () => {
    showTool(tools[(tools.indexOf(current) + 1) % tools.length]);
  });
}
document.querySelector('.skills-heading p').hidden = false;
