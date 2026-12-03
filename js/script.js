// ==========================================================
// Portfolio interactivity
// Each feature checks that its elements exist on the current
// page first, so this one file can be shared by every page.
// ==========================================================

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// The site's top folder, worked out from where this script lives. Paths
// built from it work on every page, including the 404 page, which GitHub
// Pages can show at any depth (e.g. /some/missing/page).
const SITE_ROOT = new URL('../', document.currentScript.src);
const sitePath = (path) => new URL(path, SITE_ROOT).href;

// ---------- 1. Mobile menu toggle ----------
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', isOpen);
  });
}

// ---------- 2. Taskbar glow that follows the mouse ----------
document.querySelectorAll('.nav-links a').forEach((link) => {
  link.addEventListener('mousemove', (event) => {
    const box = link.getBoundingClientRect();
    link.style.setProperty('--x', `${event.clientX - box.left}px`);
    link.style.setProperty('--y', `${event.clientY - box.top}px`);
  });
});

// ---------- 3. Window buttons: minimize, maximize, close ----------
// Minimized and closed windows get a button on the top taskbar,
// just like a real desktop, so they can always be brought back.
const topTaskbar = document.querySelector('.site-header .taskbar');
let taskButtons = null;

if (topTaskbar) {
  taskButtons = document.createElement('div');
  taskButtons.className = 'task-buttons';
  taskButtons.setAttribute('role', 'group');
  taskButtons.setAttribute('aria-label', 'Minimized windows');
  topTaskbar.querySelector('.brand').after(taskButtons);
}

// The top taskbar changes height (on phones the minimized-window buttons
// get a row of their own), so keep its current height in a CSS variable.
// Maximized windows and scroll positions use it to stay clear of the bar.
// It's also updated directly whenever a taskbar button comes or goes, so
// the value is already right in the same frame a window moves.
const siteHeader = document.querySelector('.site-header');

function updateHeaderHeight() {
  if (!siteHeader) return;
  document.documentElement.style.setProperty('--header-h', `${siteHeader.offsetHeight}px`);
}

updateHeaderHeight();
if (siteHeader && 'ResizeObserver' in window) new ResizeObserver(updateHeaderHeight).observe(siteHeader);

function windowTitle(win) {
  return win.querySelector('.window-title').textContent.trim();
}

// sessionStorage lasts until the tab is closed, so hidden windows stay
// hidden while someone browses, but every new visit starts fresh.
const HIDDEN_KEY = `fa-hidden:${location.pathname.replace(/index\.html$/, '')}`;

function loadHidden() {
  try {
    return JSON.parse(sessionStorage.getItem(HIDDEN_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHidden(titles) {
  try {
    sessionStorage.setItem(HIDDEN_KEY, JSON.stringify(titles));
  } catch {
    // Storage can be unavailable (e.g. some private modes); that's fine.
  }
}

function hideWindow(win, how) {
  if (win.classList.contains('maximized')) toggleMaximize(win);

  const frames = how === 'close'
    ? [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.92)' }]
    : [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-70px) scale(0.45)' }];

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    win.hidden = true;
    addTaskButton(win);
    const title = windowTitle(win);
    saveHidden([...loadHidden().filter((t) => t !== title), title]);
  };

  if (reduceMotion) {
    finish();
  } else {
    win.animate(frames, { duration: 220, easing: 'ease-in' }).finished.then(finish);
    // Browsers pause animations in background tabs; don't wait forever
    setTimeout(finish, 400);
  }
}

function addTaskButton(win, focus = true) {
  if (!taskButtons) return;
  const title = windowTitle(win);
  const button = document.createElement('button');
  const label = document.createElement('span');
  const icon = win.querySelector('.title-icon');

  button.type = 'button';
  button.className = 'task-btn';
  button.title = `Restore ${title}`;
  button.setAttribute('aria-label', `Restore ${title}`);
  if (icon) button.appendChild(icon.cloneNode());
  label.className = 'label';
  label.textContent = title;
  button.appendChild(label);

  button.addEventListener('click', () => {
    button.remove();
    updateHeaderHeight();
    saveHidden(loadHidden().filter((t) => t !== title));
    restoreWindow(win);
  });

  taskButtons.appendChild(button);
  // The newest button goes on the end; make sure it's in view
  taskButtons.scrollLeft = taskButtons.scrollWidth;
  updateHeaderHeight();
  if (focus) button.focus({ preventScroll: true });
}

function restoreWindow(win) {
  win.hidden = false;
  win.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  if (!reduceMotion) {
    win.animate(
      [{ opacity: 0, transform: 'translateY(-70px) scale(0.45)' }, { opacity: 1, transform: 'none' }],
      { duration: 260, easing: 'ease-out' }
    );
  }
  win.querySelector('.cap-min')?.focus({ preventScroll: true });
}

function toggleMaximize(win) {
  updateHeaderHeight();
  const isMax = win.classList.toggle('maximized');
  document.body.classList.toggle('has-max', isMax);
  win.querySelector('.cap-max')?.setAttribute('aria-label', `${isMax ? 'Restore' : 'Maximize'} ${windowTitle(win)}`);
}

// Put back any windows that were hidden earlier in this visit
const hiddenEarlier = loadHidden();
document.querySelectorAll('.window').forEach((win) => {
  if (hiddenEarlier.includes(windowTitle(win))) {
    win.hidden = true;
    addTaskButton(win, false);
  }
});

document.querySelectorAll('.window').forEach((win) => {
  win.querySelector('.cap-min')?.addEventListener('click', () => hideWindow(win, 'minimize'));
  win.querySelector('.cap-close')?.addEventListener('click', () => hideWindow(win, 'close'));
  win.querySelector('.cap-max')?.addEventListener('click', () => toggleMaximize(win));

  // Double-clicking a title bar maximizes, like on a real desktop
  win.querySelector('.titlebar')?.addEventListener('dblclick', (event) => {
    if (!event.target.closest('.caption-buttons')) toggleMaximize(win);
  });
});

// ---------- 4. Bubbles and fish drifting across the sky ----------
const bubbleLayer = document.querySelector('.bubbles');
const MAX_BUBBLES = 18;
const MAX_FISH = 5;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// Options let fish "breathe out" bubbles from their mouths
function makeBubble({ x, y, size } = {}) {
  if (document.hidden || bubbleLayer.querySelectorAll('.bubble').length >= MAX_BUBBLES) return;

  const bubble = document.createElement('span');
  const inner = document.createElement('span');
  // Squaring the random number means small bubbles are more common
  const bubbleSize = size || 10 + 100 * Math.random() ** 2;
  const far = Math.random() < 0.3; // some bubbles sit "further away"

  bubble.className = 'bubble';
  inner.className = 'bubble-inner';
  bubble.appendChild(inner);

  const props = {
    '--size': `${bubbleSize}px`,
    '--rise': `${randomBetween(11, 22) * (y ? y / window.innerHeight : 1) + 3}s`,
    '--alpha': far ? randomBetween(0.45, 0.7) : randomBetween(0.8, 1),
    '--blur': far ? `${randomBetween(1, 2.5)}px` : '0px',
    '--hx': `${randomBetween(22, 40)}%`,
    '--hy': `${randomBetween(16, 34)}%`,
    '--rim': `${randomBetween(5, 14)}%`,
    '--film': randomBetween(0.3, 0.75),
    '--film-angle': `${randomBetween(0, 360)}deg`,
    '--hue': `${randomBetween(-60, 60)}deg`,
    '--swirl-time': `${randomBetween(6, 15)}s`,
    '--swirl-dir': pick(['normal', 'reverse']),
    '--sway-time': `${randomBetween(2.5, 6)}s`,
    '--drift': `${randomBetween(8, 45)}px`,
    '--wobble-time': `${randomBetween(1.4, 3.2)}s`,
    '--sx': randomBetween(1.02, 1.08),
    '--sy': randomBetween(0.93, 0.98),
  };
  Object.entries(props).forEach(([key, value]) => bubble.style.setProperty(key, value));

  if (x !== undefined) {
    bubble.style.left = `${x - bubbleSize / 2}px`;
    bubble.style.top = `${y - bubbleSize / 2}px`;
    bubble.style.bottom = 'auto';
  } else {
    bubble.style.left = `${randomBetween(0, 100)}%`;
  }

  // Remove the bubble once it floats off the top of the screen
  bubble.addEventListener('animationend', (event) => {
    if (event.animationName === 'rise') bubble.remove();
  });

  bubble.addEventListener('click', () => popBubble(bubble, bubbleSize));
  bubbleLayer.appendChild(bubble);
}

function popBubble(bubble, size) {
  playSound('pop');
  // Freeze the bubble where it is, then burst it into droplets
  bubble.style.setProperty('--pos', getComputedStyle(bubble).transform);
  bubble.classList.add('pop');

  const count = Math.round(randomBetween(5, 9));
  for (let i = 0; i < count; i++) {
    const drop = document.createElement('span');
    const angle = (i / count) * Math.PI * 2 + randomBetween(-0.3, 0.3);
    const distance = size * randomBetween(0.6, 1.1);
    drop.className = 'droplet';
    drop.style.setProperty('--d', `${randomBetween(2, 5)}px`);
    drop.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
    drop.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
    bubble.appendChild(drop);
  }
  setTimeout(() => bubble.remove(), 550);
}

// Real photos of a paradise fish and a dwarf gourami (see credits.html)
const FISH_IMAGES = ['images/fish-paradise.webp', 'images/fish-gourami.webp'].map(sitePath);

function fishCount() {
  return document.querySelectorAll('.fish').length;
}

// Options (all optional):
//   depth      0 = far away, 1 = close up
//   right      true to swim left-to-right
//   top        CSS value for the vertical position
//   startX     where to start, in px (otherwise just off-screen)
//   startWidth start small and grow (used for fish leaving the tank)
//   src, hue   which photo and colour shift to use
function makeFish(options = {}) {
  if (document.hidden || fishCount() >= MAX_FISH) return;

  const fish = document.createElement('div');
  const img = document.createElement('img');
  const depth = options.depth ?? Math.random();
  const width = 70 + depth * 170;
  const goingRight = options.right ?? Math.random() < 0.5;
  const from = options.startX ?? (goingRight ? -width - 40 : window.innerWidth + 40);
  const to = goingRight ? window.innerWidth + 40 : -width - 40;
  // Keep the same speed however far the fish has to travel
  const fullCrossing = 42 - depth * 18;
  const swimTime = fullCrossing * Math.abs(to - from) / (window.innerWidth + width + 80);

  img.src = options.src || pick(FISH_IMAGES);
  img.alt = '';
  fish.className = goingRight ? 'fish right' : 'fish';
  fish.appendChild(img);

  const props = {
    '--w': `${options.startWidth || width}px`,
    '--top': options.top || `${randomBetween(10, 65)}%`,
    '--alpha': 0.55 + depth * 0.45,
    '--blur': `${(1 - depth) * 2.2}px`,
    '--hue': options.hue || `${randomBetween(-14, 14)}deg`,
    '--swim-time': `${swimTime}s`,
    '--bob-time': `${randomBetween(2, 4)}s`,
    '--bob': `${randomBetween(5, 14)}px`,
    '--from': `${from}px`,
    '--to': `${to}px`,
  };
  Object.entries(props).forEach(([key, value]) => fish.style.setProperty(key, value));

  // Every so often, a little trail of bubbles from the fish's mouth
  const breathe = setInterval(() => {
    const box = fish.getBoundingClientRect();
    if (box.right < 0 || box.left > window.innerWidth) return;
    const mouthX = goingRight ? box.right - box.width * 0.04 : box.left + box.width * 0.04;
    makeBubble({ x: mouthX, y: box.top + box.height * 0.4, size: randomBetween(5, 14) });
  }, randomBetween(1200, 2600));

  function removeFish() {
    clearInterval(breathe);
    fish.remove();
  }

  fish.addEventListener('animationend', (event) => {
    if (event.animationName === 'swim') removeFish();
  });

  // Click a fish and it darts off, leaving a burst of bubbles behind
  fish.addEventListener('click', () => {
    const box = fish.getBoundingClientRect();
    for (let i = 0; i < 4; i++) {
      setTimeout(() => makeBubble({
        x: box.left + box.width * randomBetween(0.3, 0.7),
        y: box.top + box.height * randomBetween(0.2, 0.6),
        size: randomBetween(6, 18),
      }), i * 70);
    }
    fish.style.transform = getComputedStyle(fish).transform;
    fish.style.animation = 'none';
    fish.style.pointerEvents = 'none';
    fish.style.transition = 'transform 1.1s cubic-bezier(0.5, 0, 0.9, 0.6)';
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fish.style.transform = `translateX(${to}px)`;
    }));
    fish.addEventListener('transitionend', removeFish, { once: true });
  });

  // Always behind the windows, so fish never cover the page content
  bubbleLayer.appendChild(fish);

  // Fish leaving the tank "swim towards you", growing to full size
  if (options.startWidth) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      fish.style.setProperty('--w', `${width}px`);
    }));
  }
}

// A small school of distant fish swimming together
function makeSchool() {
  const right = Math.random() < 0.5;
  const src = pick(FISH_IMAGES);
  const top = randomBetween(15, 55);
  const count = Math.round(randomBetween(2, 4));
  for (let i = 0; i < count; i++) {
    setTimeout(() => makeFish({
      depth: randomBetween(0.05, 0.3),
      right,
      src,
      top: `${top + randomBetween(-6, 6)}%`,
    }), i * randomBetween(350, 900));
  }
}

if (bubbleLayer && !reduceMotion) {
  for (let i = 0; i < 6; i++) {
    setTimeout(makeBubble, i * 600);
  }
  // Bubbles arrive at uneven intervals, sometimes in little clusters
  (function scheduleBubble() {
    makeBubble();
    if (Math.random() < 0.25) {
      setTimeout(() => makeBubble({ size: randomBetween(8, 22) }), 250);
    }
    setTimeout(scheduleBubble, randomBetween(700, 2200));
  })();

  setTimeout(makeFish, 2500);
  (function scheduleFish() {
    setTimeout(() => {
      if (Math.random() < 0.3) makeSchool();
      else makeFish();
      scheduleFish();
    }, randomBetween(6000, 12000));
  })();
}

// ---------- 4b. The aquarium gadget (home page) ----------
const tank = document.querySelector('.tank');

function tankBubble() {
  const bubble = document.createElement('span');
  bubble.className = 'tank-bubble';
  bubble.style.left = `${randomBetween(5, 95)}%`;
  bubble.style.setProperty('--s', `${randomBetween(3, 8)}px`);
  bubble.style.setProperty('--t', `${randomBetween(2.2, 4.2)}s`);
  bubble.style.setProperty('--wiggle', `${randomBetween(-10, 10)}px`);
  bubble.addEventListener('animationend', () => bubble.remove());
  tank.appendChild(bubble);
}

function addTankFish(enterFromSide = false) {
  const el = document.createElement('div');
  const img = document.createElement('img');
  const src = pick(FISH_IMAGES);
  const hue = `${randomBetween(-14, 14)}deg`;
  const w = randomBetween(40, 64);
  let right = Math.random() < 0.5;
  let x = enterFromSide ? (right ? -w : tank.clientWidth) : randomBetween(0, tank.clientWidth - w);
  let y = randomBetween(0.12, 0.55) * tank.clientHeight;

  img.src = src;
  img.alt = '';
  el.className = 'tank-fish';
  el.style.setProperty('--w', `${w}px`);
  el.style.setProperty('--hue', hue);
  el.style.setProperty('--bob-time', `${randomBetween(1.8, 3)}s`);
  el.style.transform = `translate(${x}px, ${y}px)`;
  el.appendChild(img);
  tank.appendChild(el);

  function lap() {
    const W = tank.clientWidth;
    const H = tank.clientHeight;
    // The tank is hidden (its window was minimized); check again later
    if (W === 0) {
      setTimeout(lap, 1000);
      return;
    }

    // Now and then a fish heading right slips out through the glass
    const escape = right && !document.hidden && fishCount() < MAX_FISH && Math.random() < 0.25;
    let targetX;
    if (escape) targetX = W + 4;
    else if (right) targetX = W - w - randomBetween(4, W * 0.35);
    else targetX = randomBetween(4, W * 0.35);

    // Already past that point? Turn around instead
    if (!escape && (right ? targetX < x + 10 : targetX > x - 10)) {
      right = !right;
      lap();
      return;
    }

    const targetY = randomBetween(0.1, 0.55) * H;
    const duration = Math.max(1500, (Math.abs(targetX - x) / randomBetween(18, 32)) * 1000);
    el.classList.toggle('right', right);

    const swim = el.animate(
      [{ transform: `translate(${x}px, ${y}px)` }, { transform: `translate(${targetX}px, ${targetY}px)` }],
      { duration, easing: escape ? 'ease-in' : 'ease-in-out', fill: 'forwards' }
    );

    swim.finished.then(() => {
      x = targetX;
      y = targetY;
      el.style.transform = `translate(${x}px, ${y}px)`;
      swim.cancel();

      if (escape) {
        const box = tank.getBoundingClientRect();
        makeFish({
          src,
          hue,
          right: true,
          depth: 0.85,
          startX: box.right - w * 0.6,
          top: `${box.top + y}px`,
          startWidth: w,
        });
        el.remove();
        // A new fish wanders in a little later
        setTimeout(() => addTankFish(true), randomBetween(5000, 9000));
        return;
      }

      right = !right;
      setTimeout(lap, randomBetween(200, 1400));
    }).catch(() => {});
  }

  lap();
}

if (tank && !reduceMotion) {
  for (let i = 0; i < 3; i++) {
    setTimeout(() => addTankFish(), i * 900);
  }
  setInterval(() => {
    if (!document.hidden && tank.clientWidth > 0) tankBubble();
  }, 650);
}

// ---------- 5. Explorer: filter + search projects (home page) ----------
const filterButtons = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');
const searchBox = document.querySelector('.project-search');
const crumb = document.querySelector('.crumb-current');
const itemCount = document.querySelector('.item-count');
const emptyMessage = document.querySelector('.empty-message');

let currentFilter = 'all';

function updateProjects() {
  const query = searchBox ? searchBox.value.trim().toLowerCase() : '';
  let visible = 0;

  projectCards.forEach((card) => {
    const categories = card.dataset.category.split(' ');
    const inCategory = currentFilter === 'all' || categories.includes(currentFilter);
    const matchesSearch = card.textContent.toLowerCase().includes(query);
    const show = inCategory && matchesSearch;

    card.classList.toggle('hidden', !show);
    if (card.detailsRow) card.detailsRow.hidden = !show;
    if (show) visible++;
  });

  // Update the "status bar" and "address bar" like a file explorer
  if (itemCount) itemCount.textContent = `${visible} item${visible === 1 ? '' : 's'}`;
  if (emptyMessage) emptyMessage.hidden = visible > 0;
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;

    filterButtons.forEach((btn) => btn.classList.remove('active'));
    button.classList.add('active');
    if (crumb) crumb.textContent = button.textContent;

    updateProjects();
  });
});

if (searchBox) {
  searchBox.addEventListener('input', updateProjects);
}

// ---------- 6. Contact form validation ----------
const form = document.querySelector('.contact-form');

if (form) {
  const MAX_CHARS = 500;
  const MY_EMAIL = 'bstar050502@gmail.com';
  const nameInput = form.querySelector('#name');
  const emailInput = form.querySelector('#email');
  const subjectInput = form.querySelector('#subject');
  const messageInput = form.querySelector('#message');
  const charCount = form.querySelector('.char-count');
  const countSpan = form.querySelector('.count');
  const success = form.querySelector('.form-success');

  function showError(input, message) {
    const field = input.closest('.field');
    field.classList.toggle('invalid', message !== '');
    field.querySelector('.error').textContent = message;
  }

  function validateName() {
    const value = nameInput.value.trim();
    showError(nameInput, value === '' ? 'Please tell me your name.' : '');
    return value !== '';
  }

  function validateEmail() {
    const value = emailInput.value.trim();
    const looksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    let message = '';
    if (value === '') message = 'I need an email so I can reply.';
    else if (!looksValid) message = 'That email doesn\'t look quite right.';
    showError(emailInput, message);
    return message === '';
  }

  function validateMessage() {
    const length = messageInput.value.trim().length;
    let message = '';
    if (length === 0) message = 'Don\'t forget your message!';
    else if (messageInput.value.length > MAX_CHARS) message = `Please keep it under ${MAX_CHARS} characters.`;
    showError(messageInput, message);
    return message === '';
  }

  // Live character counter
  messageInput.addEventListener('input', () => {
    const length = messageInput.value.length;
    countSpan.textContent = length;
    charCount.classList.toggle('over', length > MAX_CHARS);
  });

  // Re-check a field when the user leaves it
  nameInput.addEventListener('blur', validateName);
  emailInput.addEventListener('blur', validateEmail);
  messageInput.addEventListener('blur', validateMessage);

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const allValid = [validateName(), validateEmail(), validateMessage()].every(Boolean);

    if (!allValid) {
      success.hidden = true;
      form.querySelector('.field.invalid input, .field.invalid textarea').focus();
      return;
    }

    // GitHub Pages can't send email, so open the visitor's own email
    // app with everything filled in for them.
    const subject = `${subjectInput.value} (from ${nameInput.value.trim()})`;
    const body = `${messageInput.value.trim()}\n\n${nameInput.value.trim()}\n${emailInput.value.trim()}`;
    window.location.href = `mailto:${MY_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    const firstName = nameInput.value.trim().split(' ')[0];
    success.textContent = `Thanks, ${firstName}! Your email app should open with the message ready to send. If it doesn't, write to me at ${MY_EMAIL}.`;
    success.hidden = false;
  });
}

// ---------- 7. Print button (résumé) ----------
const printButton = document.querySelector('.print-btn');

if (printButton) {
  printButton.addEventListener('click', () => window.print());
}

// ---------- 8. Footer clock & year ----------
const year = document.querySelector('.year');

if (year) {
  year.textContent = new Date().getFullYear();
}

function updateClock() {
  const time = new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  document.querySelectorAll('.clock, .tray-clock').forEach((clock) => {
    clock.textContent = time;
  });
}

updateClock();
setInterval(updateClock, 1000);

// ---------- 9. Start menu ----------
const START_PROGRAMS = [
  {
    name: 'Gramalytics',
    desc: 'Hashtag trends with OpenAI',
    href: 'https://farzanaalam22-gramalytics-streamlit-app-emkr0r.streamlit.app',
    theme: 'thumb-gramalytics',
    svg: '<path d="M9.5 3 7.5 21M16.5 3l-2 18M4 8.5h17M3 15.5h17"/>',
  },
  {
    name: 'CareCircle',
    desc: 'Parental monitoring app',
    href: 'https://github.com/Afrid-Choudhury/CareCircle',
    theme: 'thumb-carecircle',
    svg: '<path d="M12 20s-7.5-4.6-8.8-9.2C2.3 7.6 4.4 5 7.3 5c2 0 3.6 1.2 4.7 2.9C13.1 6.2 14.7 5 16.7 5c2.9 0 5 2.6 4.1 5.8C19.5 15.4 12 20 12 20z"/>',
  },
  {
    name: 'GiftWise',
    desc: 'Holiday gift recommender',
    href: 'https://github.com/KingIradescense/HolidayShopping',
    theme: 'thumb-giftwise',
    svg: '<rect x="3.5" y="9" width="17" height="4" rx="1"/><rect x="5" y="13" width="14" height="8" rx="1"/><path d="M12 9v12M12 9C10.5 5.5 6.5 5 6.8 7.6 7 9 10 9 12 9zm0 0c1.5-3.5 5.5-4 5.2-1.4C17 9 14 9 12 9z"/>',
  },
  {
    name: 'CPU Scheduler',
    desc: 'Round Robin simulation in Java',
    href: 'https://github.com/KingIradescense/CPU-Round-Robin-Priority-First-Scheduling',
    theme: 'thumb-scheduler',
    svg: '<rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>',
  },
];

const START_PLACES = [
  ['Home', sitePath('index.html')],
  ['Résumé', sitePath('resume.html')],
  ['Contact', sitePath('contact.html')],
  null, // separator
  ['GitHub', 'https://github.com/KingIradescense'],
  ['LinkedIn', 'https://www.linkedin.com/in/esther-bilenkin'],
  ['Credits', sitePath('credits.html')],
];

const startOrb = document.querySelector('.start-orb');
let startMenu = null;

function buildStartMenu() {
  const programs = START_PROGRAMS.map((p) => `
      <a href="${p.href}">
        <span class="start-icon ${p.theme}" aria-hidden="true"><svg viewBox="0 0 24 24">${p.svg}</svg></span>
        <span><strong>${p.name}</strong><small>${p.desc}</small></span>
      </a>`).join('');

  const places = START_PLACES.map((place) => (place
    ? `<a href="${place[1]}">${place[0]}</a>`
    : '<div class="start-sep" role="separator"></div>')).join('');

  const menu = document.createElement('div');
  menu.className = 'start-menu';
  menu.id = 'start-menu';
  menu.setAttribute('role', 'dialog');
  menu.setAttribute('aria-label', 'Start menu');
  menu.hidden = true;
  menu.innerHTML = `
    <div class="start-programs">
      <p class="start-section-label">Projects</p>
      ${programs}
      <a class="start-all" href="${sitePath('index.html#projects')}">
        <span class="start-icon thumb-portfolio" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 7.5a1.5 1.5 0 0 1 1.5-1.5H9l2 2h8.5A1.5 1.5 0 0 1 21 9.5v8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/></svg></span>
        <span><strong>All projects</strong><small>Open the Projects folder</small></span>
      </a>
      <p class="start-empty" hidden>Nothing matches your search.</p>
    </div>
    <div class="start-places">
      <div class="user-tile" aria-hidden="true"><span>EB</span></div>
      <p class="start-user-name">Esther Bilenkin</p>
      ${places}
    </div>
    <label class="start-search">
      <span class="sr-only">Search the Start menu</span>
      <input type="search" placeholder="Search programs and files">
    </label>
    <div class="start-power">
      <button type="button" class="shutdown-btn">Shut down</button>
    </div>`;
  document.body.appendChild(menu);

  // Typing filters the menu; Enter opens the first match
  const search = menu.querySelector('.start-search input');
  const links = menu.querySelectorAll('.start-programs a, .start-places a');
  search.addEventListener('input', () => {
    const query = search.value.trim().toLowerCase();
    let shown = 0;
    links.forEach((link) => {
      const match = link.textContent.toLowerCase().includes(query);
      link.hidden = !match;
      if (match) shown++;
    });
    menu.querySelectorAll('.start-sep').forEach((sep) => { sep.hidden = query !== ''; });
    menu.querySelector('.start-empty').hidden = shown > 0;
  });
  search.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const first = [...links].find((link) => !link.hidden);
      if (first) first.click();
    }
  });

  menu.querySelector('.shutdown-btn').addEventListener('click', () => {
    closeStartMenu();
    shutDown();
  });

  return menu;
}

function positionStartMenu() {
  if (!startMenu || startMenu.hidden) return;
  const orbBox = startOrb.getBoundingClientRect();
  const maxLeft = window.innerWidth - startMenu.offsetWidth - 16;
  startMenu.style.top = `${orbBox.bottom + 12}px`;
  startMenu.style.left = `${Math.max(16, Math.min(orbBox.left, maxLeft))}px`;
}

function openStartMenu() {
  if (!startMenu) startMenu = buildStartMenu();
  startMenu.hidden = false;
  positionStartMenu();
  startOrb.setAttribute('aria-expanded', 'true');
  playSound('click');

  const search = startMenu.querySelector('.start-search input');
  search.value = '';
  search.dispatchEvent(new Event('input'));
  // On phones, focusing the search box would pop up the keyboard
  // over the menu, so focus the first item there instead.
  if (window.matchMedia('(pointer: coarse)').matches) {
    startMenu.querySelector('a').focus({ preventScroll: true });
  } else {
    search.focus();
  }
}

function closeStartMenu() {
  if (!startMenu || startMenu.hidden) return;
  startMenu.hidden = true;
  startOrb.setAttribute('aria-expanded', 'false');
}

if (startOrb) {
  startOrb.setAttribute('aria-haspopup', 'dialog');
  startOrb.setAttribute('aria-expanded', 'false');
  startOrb.setAttribute('aria-controls', 'start-menu');
  startOrb.setAttribute('aria-label', 'Start menu');

  startOrb.addEventListener('click', (event) => {
    event.preventDefault();
    if (startMenu && !startMenu.hidden) closeStartMenu();
    else openStartMenu();
  });

  // Clicking anywhere else closes the menu
  document.addEventListener('click', (event) => {
    if (startMenu && !startMenu.hidden
      && !startMenu.contains(event.target) && !startOrb.contains(event.target)) {
      closeStartMenu();
    }
  });
  window.addEventListener('resize', positionStartMenu);
}

// ---------- 10. Shut down (just for fun) ----------
function shutDown() {
  playSound('shutdown');
  const screen = document.createElement('div');
  screen.className = 'shutdown';
  screen.setAttribute('role', 'dialog');
  screen.setAttribute('aria-modal', 'true');
  screen.setAttribute('aria-label', 'Shut down');
  screen.tabIndex = -1;
  screen.innerHTML = '<p class="status"><span class="spinner" aria-hidden="true"></span><span>Shutting down…</span></p>';
  document.body.appendChild(screen);
  screen.focus();

  setTimeout(() => {
    screen.classList.add('off');
    screen.innerHTML = '<p class="status"><span>It’s now safe to close this tab.</span><small>Click or press any key to start up again.</small></p>';

    const startUp = () => {
      screen.removeEventListener('click', startUp);
      screen.removeEventListener('keydown', startUp);
      bootUp(screen);
    };
    screen.addEventListener('click', startUp);
    screen.addEventListener('keydown', startUp);
  }, 2200);
}

// A fresh start: forget hidden windows on every page and tidy up
function resetDesktop() {
  try {
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith('fa-hidden:'))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // Nothing stored, nothing to forget.
  }
  document.querySelectorAll('.window.maximized').forEach((win) => toggleMaximize(win));
  document.querySelectorAll('.window[hidden]').forEach((win) => {
    win.hidden = false;
  });
  taskButtons?.replaceChildren();
  setPeekLocked(false);
  window.scrollTo(0, 0);
}

// Black screen -> boot screen -> welcome screen -> desktop
function bootUp(screen) {
  resetDesktop();
  screen.className = 'shutdown booting';
  screen.innerHTML = `
    <div class="boot">
      <div class="boot-orb" aria-hidden="true"><span>EB</span></div>
      <p class="boot-text">Starting up…</p>
      <div class="boot-bar" aria-hidden="true"><span></span></div>
    </div>`;

  setTimeout(() => {
    showWelcomeScreen({
      fadeIn: true,
      onShown: () => {
        screen.remove();
        startOrb?.focus({ preventScroll: true });
      },
    });
  }, reduceMotion ? 600 : 2600);
}

// ---------- 11. Aero Peek: see the desktop through the windows ----------
let peekLocked = false;

if (topTaskbar) {
  const peek = document.createElement('button');
  let peekTimer;
  peek.type = 'button';
  peek.className = 'peek-strip';
  peek.title = 'Show desktop';
  peek.setAttribute('aria-label', 'Show desktop');
  peek.setAttribute('aria-pressed', 'false');
  topTaskbar.appendChild(peek);

  peek.addEventListener('mouseenter', () => {
    peekTimer = setTimeout(() => document.body.classList.add('peek'), 350);
  });
  peek.addEventListener('mouseleave', () => {
    clearTimeout(peekTimer);
    if (!peekLocked) document.body.classList.remove('peek');
  });
  peek.addEventListener('click', () => setPeekLocked(!peekLocked));
}

function setPeekLocked(locked) {
  peekLocked = locked;
  document.body.classList.toggle('peek', locked);
  document.body.classList.toggle('peek-locked', locked);
  document.querySelector('.peek-strip')?.setAttribute('aria-pressed', locked);
}

// ---------- 12. Escape key closes whatever is "on top" ----------
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const maximized = document.querySelector('.window.maximized');
  if (startMenu && !startMenu.hidden) {
    closeStartMenu();
    startOrb.focus();
  } else if (maximized) {
    toggleMaximize(maximized);
  } else if (peekLocked) {
    setPeekLocked(false);
  }
});

// ---------- 13. System sounds (made in code, off by default) ----------
// No audio files: each sound is a few short tones generated with the
// Web Audio API. The visitor's choice is remembered in localStorage.
const SOUND_KEY = 'fa-sound';
let soundOn = false;
let audioCtx = null;

try {
  soundOn = localStorage.getItem(SOUND_KEY) === 'on';
} catch {
  // Storage unavailable: sounds just stay off.
}

function getAudio() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(ctx, { freq, type = 'sine', start = 0, dur = 0.3, gain = 0.12, slideTo }) {
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  vol.gain.setValueAtTime(0.0001, t);
  vol.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(vol).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const SOUNDS = {
  pop: (ctx) => tone(ctx, { freq: randomBetween(650, 1000), slideTo: 160, dur: 0.11, gain: 0.14 }),
  click: (ctx) => tone(ctx, { freq: 1500, type: 'triangle', dur: 0.05, gain: 0.05 }),
  notify: (ctx) => {
    tone(ctx, { freq: 880, dur: 0.4, gain: 0.07 });
    tone(ctx, { freq: 1318.5, start: 0.11, dur: 0.6, gain: 0.06 });
  },
  chime: (ctx) => {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      tone(ctx, { freq, start: i * 0.11, dur: 1.8 - i * 0.15, gain: 0.05 });
    });
    tone(ctx, { freq: 196, start: 0, dur: 2.2, gain: 0.04, type: 'triangle' });
  },
  shutdown: (ctx) => {
    [1046.5, 783.99, 659.25, 523.25].forEach((freq, i) => {
      tone(ctx, { freq, start: i * 0.14, dur: 1.2, gain: 0.05 });
    });
  },
};

function playSound(name) {
  if (!soundOn) return;
  const ctx = getAudio();
  if (ctx) SOUNDS[name](ctx);
}

// ---------- 14. System tray on the top taskbar (sound + clock) ----------
if (topTaskbar) {
  const tray = document.createElement('div');
  tray.className = 'top-tray';
  tray.innerHTML = `
    <button type="button" class="tray-sound" aria-pressed="${soundOn}" title="Sound">
      <span class="sr-only">System sounds</span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>
        <path class="waves" d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>
        <path class="mute" d="M16 9.5l5 5M21 9.5l-5 5"/>
      </svg>
    </button>
    <span class="tray-clock" aria-label="Current time"></span>`;
  const peekStrip = topTaskbar.querySelector('.peek-strip');
  topTaskbar.insertBefore(tray, peekStrip);
  updateClock();

  const soundButton = tray.querySelector('.tray-sound');
  soundButton.addEventListener('click', () => {
    soundOn = !soundOn;
    soundButton.setAttribute('aria-pressed', soundOn);
    try {
      localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off');
    } catch {
      // Not remembered, but still works for this page.
    }
    playSound('notify');
  });
}

// ---------- 15. Explorer "Details" view (home page) ----------
const projectGrid = document.querySelector('.project-grid');
const viewButtons = document.querySelectorAll('.view-btn');

if (projectGrid && viewButtons.length) {
  const wrap = document.createElement('div');
  wrap.className = 'details-wrap';
  wrap.hidden = true;
  wrap.innerHTML = `
    <table class="details-table">
      <thead>
        <tr>
          <th aria-sort="none"><button type="button" data-sort="name">Name</button></th>
          <th aria-sort="descending"><button type="button" data-sort="date">Date</button></th>
          <th aria-sort="none"><button type="button" data-sort="type">Type</button></th>
          <th><span>Technologies</span></th>
          <th><span>Links</span></th>
        </tr>
      </thead>
      <tbody></tbody>
    </table>`;
  projectGrid.after(wrap);
  const tbody = wrap.querySelector('tbody');

  // Build one table row from each project card, so there's only one
  // place (the cards in index.html) to edit when adding a project.
  projectCards.forEach((card) => {
    const name = card.querySelector('h3').textContent.trim();
    const [date = '', type = ''] = card.querySelector('.meta').textContent.split('·').map((part) => part.trim());
    const tech = [...card.querySelectorAll('.tag-list li')].map((li) => li.textContent.trim()).join(', ');
    const theme = [...card.querySelector('.project-thumb').classList].find((c) => c.startsWith('thumb-'));
    const svg = card.querySelector('.app-icon svg').cloneNode(true);

    const row = document.createElement('tr');
    row.innerHTML = `
      <td><span class="details-name"><span class="start-icon mini ${theme}" aria-hidden="true"></span><span></span></span></td>
      <td class="muted"></td>
      <td class="muted"></td>
      <td class="muted"></td>
      <td><span class="details-links"></span></td>`;
    row.querySelector('.start-icon').appendChild(svg);
    row.querySelector('.details-name span:last-child').textContent = name;
    row.cells[1].textContent = date;
    row.cells[2].textContent = type;
    row.cells[3].textContent = tech;
    card.querySelectorAll('.project-links a').forEach((link) => {
      const a = document.createElement('a');
      a.href = link.href;
      a.textContent = link.textContent;
      row.querySelector('.details-links').appendChild(a);
    });

    // "Dec 2024" -> a sortable number; a bare year counts as January
    const parsed = Date.parse(`1 ${date}`) || Date.parse(`1 Jan ${date}`) || 0;
    row.sortKeys = { name: name.toLowerCase(), date: parsed, type: type.toLowerCase() };
    card.detailsRow = row;
    row.hidden = card.classList.contains('hidden');
    tbody.appendChild(row);
  });

  function sortRows(key, direction) {
    const rows = [...tbody.rows].sort((a, b) => {
      const x = a.sortKeys[key];
      const y = b.sortKeys[key];
      return (x > y ? 1 : x < y ? -1 : 0) * (direction === 'ascending' ? 1 : -1);
    });
    rows.forEach((row) => tbody.appendChild(row));
    wrap.querySelectorAll('th[aria-sort]').forEach((th) => {
      th.setAttribute('aria-sort', th.querySelector('button').dataset.sort === key ? direction : 'none');
    });
  }

  sortRows('date', 'descending');

  wrap.querySelectorAll('th button').forEach((button) => {
    button.addEventListener('click', () => {
      const th = button.closest('th');
      const direction = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
      sortRows(button.dataset.sort, direction);
    });
  });

  function setView(view) {
    projectGrid.hidden = view === 'details';
    wrap.hidden = view !== 'details';
    viewButtons.forEach((button) => {
      const active = button.dataset.view === view;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', active);
    });
    try {
      localStorage.setItem('fa-view', view);
    } catch {
      // Fine: the choice just isn't remembered.
    }
  }

  viewButtons.forEach((button) => {
    button.addEventListener('click', () => setView(button.dataset.view));
  });

  try {
    if (localStorage.getItem('fa-view') === 'details') setView('details');
  } catch {
    // Default view it is.
  }
}

// ---------- 16. Balloon tips from the system tray ----------
const TIPS = [
  { title: 'Getting around', text: 'Click the glowing orb in the top-left corner to open the Start menu.' },
  { title: 'Windows stay put', text: 'Minimize, maximize or close any window. Hidden windows wait for you on the taskbar.' },
  { title: 'Something fishy…', text: 'Click a fish to send it darting away, and keep an eye on the aquarium.' },
  { title: 'Feeling idle?', text: 'Leave the page alone for a couple of minutes and see what happens.' },
];

function showBalloon(tip) {
  const balloon = document.createElement('div');
  balloon.className = 'balloon';
  balloon.setAttribute('role', 'status');
  balloon.innerHTML = `
    <p class="balloon-title"><span class="balloon-icon" aria-hidden="true">i</span><span></span></p>
    <p></p>
    <button type="button" class="balloon-close" aria-label="Close tip">×</button>`;
  balloon.querySelector('.balloon-title span:last-child').textContent = tip.title;
  balloon.querySelector('p:not(.balloon-title)').textContent = tip.text;
  document.body.appendChild(balloon);

  // Point at the tray clock if it's showing, otherwise at the orb
  const tray = document.querySelector('.top-tray');
  const trayVisible = tray && tray.offsetParent !== null;
  const anchor = trayVisible ? tray : startOrb;
  if (anchor) {
    const box = anchor.getBoundingClientRect();
    balloon.style.top = `${box.bottom + 14}px`;
    if (trayVisible) {
      balloon.style.right = `${Math.max(16, window.innerWidth - box.right - 4)}px`;
    } else {
      balloon.classList.add('tail-left');
      balloon.style.left = `${Math.max(16, box.left - 8)}px`;
    }
  } else {
    balloon.classList.add('no-tail');
    balloon.style.top = '90px';
    balloon.style.right = '16px';
  }

  playSound('notify');

  const dismiss = () => {
    balloon.classList.add('leaving');
    setTimeout(() => balloon.remove(), 300);
  };
  balloon.querySelector('.balloon-close').addEventListener('click', dismiss);
  setTimeout(dismiss, 12000);
}

// One new tip per page view, until they've all been seen this visit
(function scheduleTip() {
  let next = 0;
  try {
    next = Number(sessionStorage.getItem('fa-tip') || 0);
  } catch {
    return;
  }
  if (next >= TIPS.length) return;
  const delay = document.documentElement.classList.contains('welcoming') ? 6500 : 4500;
  setTimeout(() => {
    if (document.hidden) return;
    showBalloon(TIPS[next]);
    try {
      sessionStorage.setItem('fa-tip', next + 1);
    } catch {
      // Ignore.
    }
  }, delay);
})();

// ---------- 17. Bubbles screensaver ----------
// After two minutes without any input, big bubbles drift and bounce
// around the screen. Any movement, click, key or scroll ends it.
const IDLE_MS = 120000;
let idleTimer = null;
let saver = null;

function resetIdle() {
  if (saver) stopSaver();
  clearTimeout(idleTimer);
  idleTimer = setTimeout(startSaver, IDLE_MS);
}

function startSaver() {
  if (saver || document.hidden || document.querySelector('.shutdown, .welcome-screen')) {
    resetIdle();
    return;
  }
  closeStartMenu();

  const layer = document.createElement('div');
  layer.className = 'screensaver';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  const W = window.innerWidth;
  const H = window.innerHeight;
  const bubbles = [];
  const count = Math.round(Math.min(14, Math.max(6, (W * H) / 90000)));

  for (let i = 0; i < count; i++) {
    const r = randomBetween(30, 85);
    const angle = randomBetween(0, Math.PI * 2);
    const speed = randomBetween(45, 110);
    const el = document.createElement('span');
    const inner = document.createElement('span');
    el.className = 'ss-bubble';
    inner.className = 'bubble-inner';
    el.style.width = `${r * 2}px`;
    el.style.height = `${r * 2}px`;
    const props = {
      '--hx': `${randomBetween(22, 40)}%`,
      '--hy': `${randomBetween(16, 34)}%`,
      '--rim': `${randomBetween(4, 10)}%`,
      '--film': randomBetween(0.45, 0.8),
      '--film-angle': `${randomBetween(0, 360)}deg`,
      '--hue': `${randomBetween(-60, 60)}deg`,
      '--swirl-time': `${randomBetween(6, 14)}s`,
      '--sway-time': `${randomBetween(3, 6)}s`,
      '--drift': '0px',
      '--wobble-time': `${randomBetween(1.6, 3)}s`,
      '--sx': randomBetween(1.02, 1.06),
      '--sy': randomBetween(0.94, 0.98),
    };
    Object.entries(props).forEach(([key, value]) => inner.style.setProperty(key, value));
    el.appendChild(inner);
    layer.appendChild(el);
    bubbles.push({
      el, r, m: r * r,
      x: randomBetween(r, W - r),
      y: randomBetween(r, H - r),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    });
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    bubbles.forEach((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      // Bounce off the edges of the screen
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
      if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy); }
    });

    // Bubbles bump into each other (bigger bubbles are heavier)
    for (let i = 0; i < bubbles.length; i++) {
      for (let j = i + 1; j < bubbles.length; j++) {
        const a = bubbles[i];
        const b = bubbles[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dist = Math.hypot(dx, dy) || 1;
        const overlap = a.r + b.r - dist;
        if (overlap > 0) {
          const nx = dx / dist;
          const ny = dy / dist;
          // Push them apart
          a.x -= nx * overlap * (b.m / (a.m + b.m));
          a.y -= ny * overlap * (b.m / (a.m + b.m));
          b.x += nx * overlap * (a.m / (a.m + b.m));
          b.y += ny * overlap * (a.m / (a.m + b.m));
          // Exchange momentum along the line between their centres
          const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (closing > 0) {
            const impulse = (2 * closing) / (a.m + b.m);
            a.vx -= impulse * b.m * nx;
            a.vy -= impulse * b.m * ny;
            b.vx += impulse * a.m * nx;
            b.vy += impulse * a.m * ny;
          }
        }
      }
    }

    bubbles.forEach((b) => {
      b.el.style.transform = `translate(${b.x - b.r}px, ${b.y - b.r}px)`;
    });
    saver.raf = requestAnimationFrame(frame);
  }

  saver = { layer, raf: requestAnimationFrame(frame) };
}

function stopSaver() {
  const { layer, raf } = saver;
  saver = null;
  cancelAnimationFrame(raf);
  layer.classList.add('leaving');
  setTimeout(() => layer.remove(), 300);
}

if (!reduceMotion) {
  ['mousemove', 'mousedown', 'keydown', 'scroll', 'wheel', 'touchstart'].forEach((type) => {
    window.addEventListener(type, resetIdle, { passive: true });
  });
  resetIdle();
}

// ---------- 18. Welcome screen (first page of each visit) ----------
function showWelcomeScreen({ fadeIn = false, onShown } = {}) {
  const screen = document.createElement('div');
  screen.className = fadeIn ? 'welcome-screen entering' : 'welcome-screen';
  screen.setAttribute('role', 'status');
  screen.innerHTML = `
    <div class="welcome-center">
      <div class="welcome-tile" aria-hidden="true"><span>EB</span></div>
      <p class="welcome-name">Esther Bilenkin</p>
      <p class="welcome-status"><span class="spinner" aria-hidden="true"></span>Welcome</p>
    </div>`;
  document.body.appendChild(screen);
  playSound('chime');

  // Fade in gently when coming from the boot screen
  const fadeTime = fadeIn ? 500 : 0;
  if (fadeIn) {
    requestAnimationFrame(() => requestAnimationFrame(() => screen.classList.remove('entering')));
  }
  setTimeout(() => onShown?.(), fadeTime);

  const finish = () => {
    if (screen.classList.contains('leaving')) return;
    screen.classList.add('leaving');
    setTimeout(() => screen.remove(), 500);
  };
  screen.addEventListener('click', finish);
  setTimeout(() => document.addEventListener('keydown', finish, { once: true }), fadeTime);
  setTimeout(finish, fadeTime + (reduceMotion ? 700 : 1700));
}

// Show it on the first page of each visit
(function welcomeOnFirstVisit() {
  const root = document.documentElement;
  if (!root.classList.contains('welcoming')) return;
  try {
    sessionStorage.setItem('fa-welcomed', '1');
  } catch {
    // Without storage it would show every time, so skip it entirely.
    root.classList.remove('welcoming');
    return;
  }
  showWelcomeScreen();
  root.classList.remove('welcoming');
})();

// ---------- 19. Links to other websites open in a new tab ----------
// Pages on this site stay in the same tab (so it still feels like one
// desktop); anything that leaves the site opens in a new tab.
function isExternal(link) {
  return /^https?:$/.test(link.protocol) && link.origin !== window.location.origin;
}

function markExternal(link) {
  if (!isExternal(link)) return;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}

document.querySelectorAll('a[href]').forEach(markExternal);

// Links added later (Start menu, Details view) are caught on click
document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (link) markExternal(link);
}, true);
