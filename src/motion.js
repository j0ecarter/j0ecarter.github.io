// The cover and logo are already in position when the page is ready.
function playEntrance(finish) {
  return gsap.timeline({ onComplete: finish, defaults: { ease: 'power3.out' } })
    .to('.curtain svg', { scaleY: 0, opacity: 0, duration: .24 }, 0)
    .to('.curtain', { yPercent: -100, duration: .74, ease: 'power3.inOut' }, .04)
    .to('.logo', { x: 0, y: 0, scale: 1, duration: .74, ease: 'power3.inOut' }, .04)
    .to('.logo', { color: getComputedStyle(document.body).color, duration: .15 }, .55)
    .from('#hero-title svg > :is(path, use)', { y: 110, stagger: .044, duration: .56 }, .32)
    .from('.intro', { y: 14, opacity: 0, duration: .45 }, .57)
    .from('#signal path', { svgOrigin: '600 200', scaleY: .012, duration: .74, ease: 'power2.inOut' }, .48)
    .from('.location, nav > *, .art-controls', { y: -8, opacity: 0, stagger: .04, duration: .36 }, .58);
}

const projects = [...document.querySelectorAll('.project')];
const viewer = document.querySelector('#project-view');

if (viewer.showModal) {
  const stack = viewer.querySelector('.project-stack');
  const panels = [...stack.children];
  let current = 0;
  let transition;

  function showProject(index) {
    transition?.revert();
    const previous = panels[current];
    const panel = panels[index];
    const switching = viewer.open;
    current = index;
    previous.setAttribute('aria-hidden', 'true');
    panel.setAttribute('aria-hidden', 'false');
    viewer.setAttribute('aria-labelledby', panel.querySelector('h2').id);
    viewer.querySelector('.project-index').textContent = `Project ${index + 1} / ${projects.length}`;
    viewer.querySelector('.project-source').href = projects[index].querySelector('.out').href;
    if (!switching) viewer.showModal();
    stack.scrollTop = 0;
    if (!window.gsap || reducedMotion.matches) return;

    transition = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (switching) {
      transition.fromTo(previous, { autoAlpha: 1 }, { x: -28, autoAlpha: 0, duration: .24 });
    } else {
      transition.from(viewer, { y: 18, opacity: 0, duration: .28 });
    }
    transition.from(panel.children, {
      x: switching ? 36 : 0, opacity: 0, duration: .42, stagger: .045
    }, switching ? .12 : 0);
  }

  projects.forEach((project, index) => {
    const open = project.querySelector('.open-project');
    open.hidden = false;
    open.addEventListener('click', () => showProject(index));
  });
  viewer.querySelector('.next-project').addEventListener('click', () => {
    showProject((current + 1) % panels.length);
  });
  viewer.querySelector('.close-project').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => {
    transition?.revert();
    transition = null;
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const r = viewer.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right ||
        event.clientY < r.top || event.clientY > r.bottom) viewer.close();
  });
  reducedMotion.addEventListener('change', () => transition?.progress(1));
}

// Trigger once on entry. The content stays visible if scripting is unavailable.
function revealSections() {
  const observer = new IntersectionObserver(entries => {
    const entering = entries.filter(entry => entry.isIntersecting).map(entry => entry.target);
    if (!entering.length) return;
    entering.forEach(project => observer.unobserve(project));
    if (reducedMotion.matches || entering.some(project => project.matches(':focus-within'))) return;
    gsap.from(entering, {
      y: 28, opacity: .15, stagger: .09, duration: .62, ease: 'power3.out',
      clearProps: 'opacity,transform'
    });
  });
  document.querySelectorAll('.project, .skill-card').forEach(item => observer.observe(item));
}

function pointerEffects() {
  const events = new AbortController();
  const options = { signal: events.signal };
  for (const button of document.querySelectorAll('.cta, .art-controls button, #theme-toggle')) {
    const x = gsap.quickTo(button, 'x', { duration: .35, ease: 'power3.out' });
    const y = gsap.quickTo(button, 'y', { duration: .35, ease: 'power3.out' });
    function reset() { x(0); y(0); }
    button.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || document.body.classList.contains('entering')) return;
      const box = button.getBoundingClientRect();
      x((event.clientX - box.left - box.width / 2) * .12);
      y((event.clientY - box.top - box.height / 2) * .18);
    }, options);
    button.addEventListener('pointerleave', reset, options);
    button.addEventListener('blur', reset, options);
  }
  for (const card of document.querySelectorAll('.skill-card')) {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--x', (event.clientX - rect.left) + 'px');
      card.style.setProperty('--y', (event.clientY - rect.top) + 'px');
    }, options);
  }
  for (const project of projects) {
    const image = project.querySelector('svg');
    // Amplify the waveform, bank through the gates, or follow the bend.
    const effect = image.closest('.emg') ? { scaleX: 1.1, scaleY: 1.45 }
      : image.closest('.flight') ? { scale: 1.36, rotation: 0 }
      : { scale: 1.24, xPercent: -7, yPercent: 5 };
    const hover = gsap.to(image, { ...effect, duration: .52, ease: 'power3.out', paused: true });
    project.addEventListener('pointerenter', () => hover.play(), options);
    project.addEventListener('pointerleave', () => hover.reverse(), options);
  }
  return () => events.abort();
}

if (window.gsap) {
  revealSections();
  gsap.matchMedia().add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', pointerEffects);
}
