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

// ---------- 4. Floating bubbles you can pop ----------
const bubbleLayer = document.querySelector('.bubbles');
const MAX_BUBBLES = 14;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function makeBubble() {
  // Don't pile up bubbles while the tab is in the background
  if (document.hidden || bubbleLayer.children.length >= MAX_BUBBLES) return;

  const bubble = document.createElement('span');
  const size = randomBetween(20, 95);

  bubble.className = 'bubble';
  bubble.style.width = `${size}px`;
  bubble.style.height = `${size}px`;
  bubble.style.left = `${randomBetween(0, 100)}%`;
  bubble.style.animationDuration = `${randomBetween(10, 20)}s`;
  bubble.style.setProperty('--drift', `${randomBetween(-60, 60)}px`);

  // Remove the bubble once it floats off the top of the screen
  bubble.addEventListener('animationend', () => bubble.remove());

  // Pop it when clicked. We save where the bubble currently is first,
  // because switching to the pop animation would otherwise reset it.
  bubble.addEventListener('click', () => {
    bubble.style.setProperty('--pos', getComputedStyle(bubble).transform);
    bubble.classList.add('pop');
  });

  bubbleLayer.appendChild(bubble);
}

if (bubbleLayer && !reduceMotion) {
  for (let i = 0; i < 5; i++) {
    setTimeout(makeBubble, i * 700);
  }
  setInterval(makeBubble, 1400);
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
