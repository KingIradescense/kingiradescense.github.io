// ==========================================================
// Portfolio interactivity
// Each feature checks that its elements exist on the current
// page first, so this one file can be shared by every page.
// ==========================================================

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// ---------- 3. Minimize buttons on the windows ----------
document.querySelectorAll('.cap-min').forEach((button) => {
  button.addEventListener('click', () => {
    const win = button.closest('.window');
    const minimized = win.classList.toggle('minimized');
    button.setAttribute('aria-expanded', !minimized);
    button.setAttribute('aria-label', button.getAttribute('aria-label')
      .replace(minimized ? 'Minimize' : 'Restore', minimized ? 'Restore' : 'Minimize'));
  });
});

// ---------- 4. Bubbles and fish drifting across the sky ----------
const bubbleLayer = document.querySelector('.bubbles');
const MAX_BUBBLES = 18;
const MAX_FISH = 2;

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
const FISH_IMAGES = ['images/fish-paradise.webp', 'images/fish-gourami.webp'];

function makeFish() {
  if (document.hidden || bubbleLayer.querySelectorAll('.fish').length >= MAX_FISH) return;

  const fish = document.createElement('div');
  const img = document.createElement('img');
  const depth = Math.random(); // 0 = far away, 1 = close up
  const width = 70 + depth * 170;
  const goingRight = Math.random() < 0.5;
  const swimTime = 42 - depth * 18;

  img.src = pick(FISH_IMAGES);
  img.alt = '';
  fish.className = goingRight ? 'fish right' : 'fish';
  fish.appendChild(img);

  const from = goingRight ? -width - 40 : window.innerWidth + 40;
  const to = goingRight ? window.innerWidth + 40 : -width - 40;
  const props = {
    '--w': `${width}px`,
    '--top': `${randomBetween(10, 65)}%`,
    '--alpha': 0.55 + depth * 0.45,
    '--blur': `${(1 - depth) * 2.2}px`,
    '--hue': `${randomBetween(-14, 14)}deg`,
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
    const mouthX = goingRight ? box.right - width * 0.04 : box.left + width * 0.04;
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

  bubbleLayer.appendChild(fish);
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
      makeFish();
      scheduleFish();
    }, randomBetween(9000, 17000));
  })();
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
const clock = document.querySelector('.clock');
const year = document.querySelector('.year');

if (year) {
  year.textContent = new Date().getFullYear();
}

function updateClock() {
  clock.textContent = new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

if (clock) {
  updateClock();
  setInterval(updateClock, 1000);
}
