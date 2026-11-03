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

// ---------- 2. Floating bubbles you can pop ----------
const bubbleLayer = document.querySelector('.bubbles');
const MAX_BUBBLES = 14;

function randomBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function makeBubble() {
  // Don't pile up bubbles while the tab is in the background
  if (document.hidden || bubbleLayer.children.length >= MAX_BUBBLES) return;

  const bubble = document.createElement('span');
  const size = randomBetween(20, 90);

  bubble.className = 'bubble';
  bubble.style.width = `${size}px`;
  bubble.style.height = `${size}px`;
  bubble.style.left = `${randomBetween(0, 100)}%`;
  bubble.style.animationDuration = `${randomBetween(10, 20)}s`;
  bubble.style.setProperty('--drift', `${randomBetween(-60, 60)}px`);

  // Remove the bubble once it floats off the top of the screen
  bubble.addEventListener('animationend', () => bubble.remove());

  // Pop it when clicked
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

// ---------- 3. Project filter (home page) ----------
const filterButtons = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;

    filterButtons.forEach((btn) => btn.classList.remove('active'));
    button.classList.add('active');

    projectCards.forEach((card) => {
      const matches = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('hidden', !matches);
    });
  });
});

// ---------- 4. Contact form validation ----------
const form = document.querySelector('.contact-form');

if (form) {
  const MAX_CHARS = 500;
  const nameInput = form.querySelector('#name');
  const emailInput = form.querySelector('#email');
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

    const firstName = nameInput.value.trim().split(' ')[0];
    success.textContent = `Thanks, ${firstName}! Your message is ready to go. I'll get back to you soon.`;
    success.hidden = false;
    form.reset();
    countSpan.textContent = '0';
  });
}

// ---------- 5. Animated skill meters (résumé) ----------
const meters = document.querySelectorAll('.meter');

meters.forEach((meter, index) => {
  const level = `${meter.dataset.level}%`;
  const fill = meter.querySelector('span');
  meter.style.setProperty('--level', level); // used by the print styles
  meter.setAttribute('role', 'img');
  meter.setAttribute('aria-label', `${meter.dataset.level} out of 100`);

  // Small staggered delay so the bars fill one after another
  setTimeout(() => {
    fill.style.width = level;
  }, reduceMotion ? 0 : 300 + index * 150);
});

// ---------- 6. Print button (résumé) ----------
const printButton = document.querySelector('.print-btn');

if (printButton) {
  printButton.addEventListener('click', () => window.print());
}

// ---------- 7. Footer clock & year ----------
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
