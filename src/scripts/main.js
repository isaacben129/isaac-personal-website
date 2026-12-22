import { gsap } from 'gsap';
import Matter from 'matter-js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const prefersFinePointer = window.matchMedia('(pointer: fine)').matches;

// Mobile navigation: a single GSAP timeline owns open/closed motion and focus.
const menuToggle = document.querySelector('[data-menu-toggle]');
const mobileMenu = document.querySelector('[data-mobile-menu]');
const menuClose = document.querySelector('[data-menu-close]');
const mobileMenuLinks = [...document.querySelectorAll('.mobile-nav a')];
let mobileMenuTimeline = null;
let mobileMenuOpen = false;

function setMobileMenu(open, { restoreFocus = false } = {}) {
  if (!menuToggle || !mobileMenu) return;
  mobileMenuTimeline?.kill();
  mobileMenuOpen = open;
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  mobileMenu.setAttribute('aria-hidden', String(!open));
  document.body.classList.toggle('menu-open', open);
  const complete = () => {
    if (open) menuClose?.focus();
    else if (restoreFocus) menuToggle.focus();
  };
  if (reduceMotion.matches) {
    gsap.set(mobileMenu, { clipPath: open ? 'inset(0 0 0% 0)' : 'inset(0 0 100% 0)' });
    gsap.set(mobileMenuLinks, { clearProps: 'all' });
    complete();
    return;
  }
  mobileMenuTimeline = gsap.timeline({ defaults: { ease: 'power4.inOut' }, onComplete: complete });
  if (open) {
    mobileMenuTimeline
      .fromTo(mobileMenu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.72 })
      .fromTo(mobileMenuLinks, { y: 48, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.055, ease: 'power3.out' }, '-=0.28');
  } else {
    mobileMenuTimeline
      .to(mobileMenuLinks, { y: -24, opacity: 0, duration: 0.26, stagger: 0.025, ease: 'power2.in' })
      .to(mobileMenu, { clipPath: 'inset(0 0 100% 0)', duration: 0.56 }, '-=0.08');
  }
}

menuToggle?.addEventListener('click', () => setMobileMenu(!mobileMenuOpen, { restoreFocus: mobileMenuOpen }));
menuClose?.addEventListener('click', () => setMobileMenu(false, { restoreFocus: true }));
mobileMenuLinks.forEach((link) => link.addEventListener('click', () => setMobileMenu(false)));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && mobileMenuOpen) setMobileMenu(false, { restoreFocus: true }); });

// Leave a Note intentionally hands off to the visitor's email app; nothing is stored.
const noteForm = document.querySelector('[data-note-form]');
const noteStatus = document.querySelector('[data-note-status]');
function buildNoteMailto(form) {
  const data = new FormData(form);
  const name = String(data.get('name') || '').trim();
  const email = String(data.get('email') || '').trim();
  const message = String(data.get('message') || '').trim();
  const signature = [name && `From: ${name}`, email && `Reply to: ${email}`].filter(Boolean).join('\n');
  const body = [message, signature].filter(Boolean).join('\n\n');
  return `mailto:isaacben129@gmail.com?subject=${encodeURIComponent('A note from isaacndahura.com')}&body=${encodeURIComponent(body)}`;
}
noteForm?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!noteForm.reportValidity()) return;
  const mailto = buildNoteMailto(noteForm);
  if (noteStatus) noteStatus.textContent = 'Opening your email app — your note stays on this device until you send it.';
  window.location.href = mailto;
});

// Bits & Pieces: one explicit state machine owns selection and choreography.
const FragmentState = Object.freeze({ RESTING: 'resting', SELECTED: 'selected', TRANSITIONING: 'transitioning' });
const fragmentExperience = document.querySelector('[data-fragment-experience]');
const fragmentStage = document.querySelector('[data-fragment-stage]');
const fragmentCards = [...document.querySelectorAll('[data-fragment-card]')];
const fragmentPanel = document.querySelector('[data-fragment-panel]');
const fragmentClose = document.querySelector('[data-fragment-close]');
let fragmentState = FragmentState.RESTING;
let selectedFragment = null;
let fragmentTimeline = null;

function setFragmentPanel(card) {
  if (!fragmentPanel || !card) return;
  fragmentPanel.querySelector('[data-fragment-title]').textContent = card.dataset.fragmentTitle;
  fragmentPanel.querySelector('[data-fragment-description]').textContent = card.dataset.fragmentDescription;
  fragmentPanel.querySelector('[data-fragment-story]').textContent = card.dataset.fragmentStory;
  fragmentPanel.querySelector('[data-fragment-meta]').textContent = card.dataset.fragmentMeta;
}

function finishFragmentState(state) {
  fragmentState = state;
  if (fragmentExperience) fragmentExperience.dataset.state = state;
}

function selectFragment(card) {
  if (!fragmentExperience || !fragmentPanel || fragmentState === FragmentState.TRANSITIONING) return;
  if (selectedFragment === card) { closeFragment(); return; }
  setFragmentPanel(card);
  selectedFragment = card;
  fragmentCards.forEach((item) => {
    item.setAttribute('aria-expanded', String(item === card));
    item.classList.toggle('is-selected', item === card);
  });
  fragmentStage?.classList.add('is-selected');
  fragmentPanel.setAttribute('aria-hidden', 'false');
  finishFragmentState(FragmentState.TRANSITIONING);
  fragmentTimeline?.kill();
  if (reduceMotion.matches) {
    gsap.set(fragmentCards, { clearProps: 'transform,opacity' });
    gsap.set(fragmentPanel, { clearProps: 'all' });
    finishFragmentState(FragmentState.SELECTED);
    return;
  }
  const others = fragmentCards.filter((item) => item !== card);
  fragmentTimeline = gsap.timeline({ defaults: { ease: 'power3.inOut' }, onComplete: () => finishFragmentState(FragmentState.SELECTED) });
  fragmentTimeline
    .to(others, { scale: 0.88, opacity: 0.35, duration: 0.55, stagger: 0.025 }, 0)
    .to(card, { scale: 1.12, rotate: 0, duration: 0.62 }, 0)
    .fromTo(fragmentPanel, { x: 36, opacity: 0 }, { x: 0, opacity: 1, duration: 0.48 }, 0.18);
}

function closeFragment({ restoreFocus = false } = {}) {
  if (!fragmentExperience || !fragmentPanel || !selectedFragment || fragmentState === FragmentState.TRANSITIONING) return;
  const prior = selectedFragment;
  finishFragmentState(FragmentState.TRANSITIONING);
  fragmentTimeline?.kill();
  const complete = () => {
    fragmentCards.forEach((item) => { item.setAttribute('aria-expanded', 'false'); item.classList.remove('is-selected'); });
    fragmentStage?.classList.remove('is-selected');
    fragmentPanel.setAttribute('aria-hidden', 'true');
    selectedFragment = null;
    gsap.set(fragmentCards, { clearProps: 'transform,opacity' });
    gsap.set(fragmentPanel, { clearProps: 'transform,opacity' });
    finishFragmentState(FragmentState.RESTING);
    if (restoreFocus) prior.focus();
  };
  if (reduceMotion.matches) { complete(); return; }
  fragmentTimeline = gsap.timeline({ defaults: { ease: 'power3.inOut' }, onComplete: complete });
  fragmentTimeline
    .to(fragmentPanel, { x: 24, opacity: 0, duration: 0.3 }, 0)
    .to(fragmentCards, { scale: 1, opacity: 1, rotate: (index) => Number(fragmentCards[index].style.getPropertyValue('--fragment-rotate').replace('deg', '')) || 0, duration: 0.52, stagger: 0.02 }, 0.05);
}

fragmentCards.forEach((card) => {
  card.addEventListener('click', () => selectFragment(card));
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); selectFragment(card); }
  });
});
fragmentClose?.addEventListener('click', () => closeFragment({ restoreFocus: true }));
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && selectedFragment) closeFragment({ restoreFocus: true }); });

if (fragmentCards.length && !reduceMotion.matches) {
  const collageObserver = new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    gsap.from(fragmentCards, { y: 55, rotate: 0, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out' });
    observer.disconnect();
  }, { threshold: 0.2 });
  collageObserver.observe(fragmentStage);
}

let animObserver;
let animNodes = [];
function applyMotionPreference(reduced) {
  if (reduced) {
    animObserver?.disconnect();
    gsap.set(animNodes, { clearProps: 'all' });
  } else if (animNodes.length) {
    animObserver = new IntersectionObserver((entries, currentObserver) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        gsap.fromTo(entry.target, { y: 22, opacity: 0.25 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out' });
        currentObserver.unobserve(entry.target);
      }
    }, { threshold: 0.12 });
    animNodes.forEach((element) => animObserver.observe(element));
  }
}
reduceMotion.addEventListener('change', (event) => applyMotionPreference(event.matches));

if (!reduceMotion.matches) {
  const entrance = gsap.timeline({ defaults: { ease: 'power3.out' } });
  entrance.from('[data-animate="enter"]', { y: 18, opacity: 0, duration: 0.75, stagger: 0.1 });
  entrance.from('#hero-title', { y: 16, opacity: 0, duration: 0.8 }, '-=0.45');

  animNodes = [...document.querySelectorAll('.writing-card, .closing-title, .closing-copy')];
  applyMotionPreference(false);
}


const workPreview = document.querySelector('[data-work-preview]');
const openArtifact = document.querySelector('[data-open-artifact]');
const previewCopyTemplate = workPreview?.querySelector('[data-preview-copy-template]');
let previewOrigin = null;
const previewData = new Map([...document.querySelectorAll('[data-book]')].map((book) => [book, {
  id: book.dataset.id,
  title: book.dataset.previewTitle,
  summary: book.dataset.previewSummary,
  description: book.dataset.previewDescription,
  kind: book.dataset.previewKind,
  presentation: book.dataset.openPresentation,
  href: `/projects/${book.dataset.previewSlug}/`,
}]));
function openWorkPreview(book) {
  if (!workPreview || !openArtifact || !book?.dataset.previewSlug) return;
  const item = previewData.get(book);
  const activeVariant = workPreview.querySelector(`[data-presentation="${item.presentation}"]`);
  if (!activeVariant || !previewCopyTemplate) return;
  previewOrigin = book;
  workPreview.querySelectorAll('.artifact-variant').forEach((variant) => { variant.hidden = variant !== activeVariant; });
  workPreview.querySelectorAll('[data-copy-slot]').forEach((slot) => slot.replaceChildren());
  const copySlot = activeVariant.querySelector('[data-copy-slot]');
  copySlot.replaceChildren(previewCopyTemplate.content.cloneNode(true));
  copySlot.querySelector('[data-preview-index]').textContent = item.id;
  copySlot.querySelector('[data-preview-title]').textContent = item.title;
  copySlot.querySelector('[data-preview-summary]').textContent = item.summary;
  copySlot.querySelector('[data-preview-description]').textContent = item.description || 'This archive entry is ready for authentic imagery and a fuller project story when those materials are supplied.';
  copySlot.querySelector('[data-preview-kind]').textContent = `${item.kind} · ${item.presentation.replaceAll('_', ' ')}`;
  const visualCode = activeVariant.querySelector('[data-preview-visual-code]');
  if (visualCode) visualCode.textContent = `${item.kind.toUpperCase()} / ${item.id}`;
  const spineDesign = book.dataset.spineDesign;
  if (spineDesign) {
    const frontispiece = document.createElement('div');
    frontispiece.className = 'project-frontispiece';
    frontispiece.setAttribute('aria-hidden', 'true');
    const kicker = document.createElement('span');
    kicker.className = 'frontispiece-kicker';
    kicker.textContent = `PROJECT / ${item.id}`;
    const title = document.createElement('strong');
    title.textContent = item.title;
    frontispiece.append(kicker, title);
    activeVariant.querySelector('.media-placeholder').replaceChildren(frontispiece);
    copySlot.querySelector('.preview-meta span:last-child').textContent = 'PROJECT NOTES';
    copySlot.querySelector('[data-preview-kind]').textContent = 'PROJECT NOTES';
  }
  workPreview.querySelector('[data-preview-link]').href = item.href;
  workPreview.dataset.kind = item.kind;
  workPreview.dataset.presentation = item.presentation;
  workPreview.dataset.spineDesign = spineDesign || '';
  document.body.classList.add('preview-open');
  workPreview.showModal();
  if (!reduceMotion.matches) {
    const origin = item.presentation === 'archival_folder' ? 'left center' : 'center bottom';
    gsap.fromTo(openArtifact, { y: 44, opacity: 0, scale: 0.92, transformOrigin: origin }, { y: 0, opacity: 1, scale: 1, duration: 0.56, ease: 'power3.out' });
  }
}
function closeWorkPreview() {
  if (!workPreview?.open) return;
  const complete = () => { workPreview.close(); document.body.classList.remove('preview-open'); previewOrigin?.focus(); };
  if (reduceMotion.matches || !openArtifact) { complete(); return; }
  gsap.to(openArtifact, { y: 38, opacity: 0, scale: 0.94, duration: 0.32, ease: 'power2.in', onComplete: complete });
}
workPreview?.querySelector('[data-preview-close]')?.addEventListener('click', closeWorkPreview);
workPreview?.addEventListener('click', (event) => { if (event.target === workPreview) closeWorkPreview(); });
workPreview?.addEventListener('cancel', (event) => { event.preventDefault(); closeWorkPreview(); });

const shelf = document.querySelector('[data-shelf]');
const stage = shelf;
const books = [...document.querySelectorAll('[data-shelf-object]')];
const status = document.querySelector('.physics-status');
const finePointer = prefersFinePointer;
let engine;
let runner;
let renderLoop;
let bodies = [];
let dragState = null;
let lastStatus = 0;
let resizeObserver;

const setStatus = (value) => {
  if (status) status.textContent = value;
};

const shelfMetrics = () => {
  const rect = stage.getBoundingClientRect();
  return { width: rect.width, height: rect.height };
};

function updateBookViews() {
  // A drag constraint can briefly push through the contact solved earlier in the same tick.
  // Draw the last separated pose until the solver restores clearance.
  const volumes = bodies.filter((body) => body.plugin.element.dataset.spineDesign);
  const penetratesBook = volumes.some((body, index) => volumes.slice(index + 1).some((other) => (
    (Matter.Collision.collides(body, other)?.depth ?? 0) > 0.25
  )));
  if (penetratesBook) return;
  for (const body of bodies) {
    const el = body.plugin.element;
    if (!el) continue;
    el.style.transform = `translate3d(${body.position.x - el.offsetWidth / 2}px, ${body.position.y - el.offsetHeight / 2}px, 0) rotate(${body.angle}rad)`;
    el.style.zIndex = String(Math.round(body.position.y));
  }
}

function removeSimulation() {
  if (runner) Matter.Runner.stop(runner);
  if (renderLoop) Matter.Events.off(engine, 'afterUpdate', renderLoop);
  if (engine) {
    Matter.Events.off(engine, 'beforeUpdate', stepDrag);
    Matter.Composite.clear(engine.world, false, true);
    Matter.Engine.clear(engine);
  }
  resizeObserver?.disconnect();
  dragState = null;
  runner = undefined;
  renderLoop = undefined;
  engine = undefined;
  bodies = [];
  for (const el of books) {
    el.style.transform = '';
    el.style.zIndex = '';
    el.style.touchAction = '';
    el.style.left = '';
    el.style.top = '';
    el.style.bottom = '';
    delete el.dataset.supportedRow;
  }
}

function spineContactDistance(left, right) {
  // Both bodies start at x=0 on the same shelf. Find the first separating axis
  // as the second spine slides right, so angled corners can meet without crossing.
  const axes = [...left.axes, ...right.axes].filter((axis) => Math.abs(axis.x) > 1e-6);
  return Math.min(...axes.map((axis) => {
    const project = (point) => point.x + point.y * axis.y / axis.x;
    return Math.max(...left.vertices.map(project)) - Math.min(...right.vertices.map(project));
  }));
}

function configureStage() {
  const { width, height } = shelfMetrics();
  if (width < 1 || height < 1) return;
  removeSimulation();
  stage.classList.add('is-physical');
  engine = Matter.Engine.create({ enableSleeping: true });
  engine.gravity.y = 0.9;
  engine.positionIterations = 8;
  engine.velocityIterations = 6;
  engine.constraintIterations = 3;

  const wall = 40;
  const mobileLayout = window.matchMedia('(max-width: 760px)').matches;
  const hasTwoRows = mobileLayout && books.length > 1;
  const upperCount = hasTwoRows ? Math.ceil(books.length / 2) : books.length;
  // Fit both supported tiers before creating bodies; the key fob shares the stack's footprint.
  stage.style.setProperty('--shelf-fit', '1');
  const isAccessory = (book) => book.dataset.renderArchetype === 'certificate_keyring';
  const objectGap = mobileLayout ? 8 : 4;
  const angles = new Map(books.map((book) => [
    book,
    (Number.parseFloat(getComputedStyle(book).getPropertyValue('--object-tilt')) || 0) * Math.PI / 180,
  ]));
  const projectedWidth = (book) => {
    const angle = angles.get(book);
    return Math.abs(Math.cos(angle)) * book.offsetWidth + Math.abs(Math.sin(angle)) * book.offsetHeight;
  };
  const laneWidth = (lane) => {
    const standing = lane.filter((book) => !isAccessory(book));
    return standing.reduce((sum, book) => sum + projectedWidth(book), 0) + Math.max(0, standing.length - 1) * objectGap;
  };
  const widestLane = Math.max(laneWidth(books.slice(0, upperCount)), hasTwoRows ? laneWidth(books.slice(upperCount)) : 0);
  if (widestLane > width - 40) stage.style.setProperty('--shelf-fit', String((width - 48) / widestLane));
  const floorY = stage.querySelector('.shelf-platform').offsetTop;
  const midShelf = hasTwoRows ? stage.querySelector('.shelf-platform-lower').offsetTop : floorY;
  const floor = Matter.Bodies.rectangle(width / 2, floorY + 17, width + wall * 2, 34, { isStatic: true, friction: 0.95, restitution: 0.02, label: 'shelf-floor' });
  const middleSupport = Matter.Bodies.rectangle(width / 2, midShelf + 12, width + wall * 2, 24, { isStatic: true, friction: 0.95, restitution: 0.02, label: 'shelf-middle' });
  const leftWall = Matter.Bodies.rectangle(-wall / 2, height / 2, wall, height * 2, { isStatic: true, label: 'shelf-left' });
  const rightWall = Matter.Bodies.rectangle(width + wall / 2, height / 2, wall, height * 2, { isStatic: true, label: 'shelf-right' });
  Matter.Composite.add(engine.world, hasTwoRows ? [floor, middleSupport, leftWall, rightWall] : [floor, leftWall, rightWall]);

  const stackIndex = books.findIndex((book) => book.dataset.renderArchetype === 'horizontal_notebook_stack');
  bodies = books.map((el, index) => {
    const lower = hasTwoRows && index >= upperCount;
    const supportY = lower ? floorY : midShelf;
    const bookWidth = el.offsetWidth;
    const bookHeight = el.offsetHeight;
    el.style.touchAction = finePointer ? 'none' : 'pan-y';
    el.dataset.supportedRow = lower ? 'lower' : 'upper';
    const initialAngle = angles.get(el);
    const restingPlane = isAccessory(el) && stackIndex >= 0 ? supportY - books[stackIndex].offsetHeight : supportY;
    const projectedHeight = Math.abs(Math.cos(initialAngle)) * bookHeight + Math.abs(Math.sin(initialAngle)) * bookWidth;
    const y = restingPlane - projectedHeight / 2;
    const body = Matter.Bodies.rectangle(0, y, bookWidth, bookHeight, {
      chamfer: el.dataset.spineDesign ? undefined : { radius: [4, 5, 2, 2] },
      angle: initialAngle,
      density: 0.001 + (index % 3) * 0.0003,
      friction: 0.72,
      frictionStatic: 0.92,
      frictionAir: 0.018,
      restitution: 0.035,
      sleepThreshold: 45,
      label: `shelf-object-${index + 1}`,
    });
    body.plugin.element = el;
    el.style.left = '0px';
    el.style.top = '0px';
    el.style.bottom = 'auto';
    return body;
  });

  const arrangeLane = (from, to) => {
    const standing = bodies.slice(from, to).filter((body) => !isAccessory(body.plugin.element));
    let x = 0;
    const placements = standing.map((body, index) => {
      const previous = standing[index - 1];
      if (previous) {
        const bothBooks = previous.plugin.element.dataset.spineDesign && body.plugin.element.dataset.spineDesign;
        x += bothBooks
          ? spineContactDistance(previous, body) + 0.4
          : previous.bounds.max.x - body.bounds.min.x + objectGap;
      }
      return { body, x };
    });
    const left = Math.min(...placements.map(({ body, x }) => x + body.bounds.min.x));
    const right = Math.max(...placements.map(({ body, x }) => x + body.bounds.max.x));
    const offset = (width - left - right) / 2;
    for (const placement of placements) {
      Matter.Body.setPosition(placement.body, { x: offset + placement.x, y: placement.body.position.y });
    }
  };
  arrangeLane(0, upperCount);
  if (hasTwoRows) arrangeLane(upperCount, books.length);
  for (const body of bodies) {
    if (isAccessory(body.plugin.element)) {
      const x = stackIndex >= 0 ? bodies[stackIndex].position.x - 12 : width - 75;
      Matter.Body.setPosition(body, { x, y: body.position.y });
    }
  }

  // Independent rigid volumes: contact and friction, not invisible elastic links.
  Matter.Composite.add(engine.world, bodies);
  Matter.Events.on(engine, 'beforeUpdate', stepDrag);
  runner = Matter.Runner.create({ delta: 1000 / 60, maxFrameTime: 1000 / 30, isFixed: true });
  renderLoop = () => {
    updateBookViews();
    const active = bodies.some((body) => body.speed > 0.09 || Math.abs(body.angularSpeed) > 0.018);
    const now = performance.now();
    if (active && now - lastStatus > 700) {
      setStatus('IN MOTION');
      lastStatus = now;
    } else if (!active && dragState === null) {
      setStatus('RESTING');
    }
  };
  Matter.Events.on(engine, 'afterUpdate', renderLoop);
  updateBookViews();
  setBooksPaused(true);
  setStatus('PAUSED · DRAG OR NUDGE A SPINE');
  resizeObserver = new ResizeObserver(() => {
    const next = shelfMetrics();
    if (Math.abs(next.width - width) > 1 || Math.abs(next.height - height) > 1) configureStage();
  });
  resizeObserver.observe(stage);
}

function setBooksPaused(paused) {
  if (!engine) return;
  if (!runner) runner = Matter.Runner.create({ delta: 1000 / 60, maxFrameTime: 1000 / 30, isFixed: true });
  if (paused) {
    Matter.Runner.stop(runner);
    bodies.forEach((body) => Matter.Body.setStatic(body, true));
  } else {
    bodies.forEach((body) => Matter.Body.setStatic(body, false));
    Matter.Runner.run(runner, engine);
  }
  stage.classList.toggle('physics-paused', paused);
  setStatus(paused ? 'PAUSED · USE A SPINE TO WAKE' : 'IN MOTION');
}

function wakeShelf() {
  if (!engine || reduceMotion.matches) return;
  if (!runner) runner = Matter.Runner.create({ delta: 1000 / 60, maxFrameTime: 1000 / 30, isFixed: true });
  bodies.forEach((body) => Matter.Body.setStatic(body, false));
  Matter.Runner.stop(runner);
  Matter.Runner.run(runner, engine);
  stage.classList.remove('physics-paused');
}

function eventPosition(event) {
  const rect = stage.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}

function beginDrag(event, el) {
  if (!finePointer || reduceMotion.matches || event.button !== 0 || !engine) return;
  const point = eventPosition(event);
  const body = Matter.Query.point(bodies, point).find((item) => item.plugin.element === el);
  if (!body) return;
  event.preventDefault();
  wakeShelf();
  const joint = Matter.Constraint.create({
    pointA: point, bodyB: body,
    pointB: { x: point.x - body.position.x, y: point.y - body.position.y },
    length: 0, stiffness: 0.09, damping: 0.12,
  });
  Matter.Composite.add(engine.world, joint);
  dragState = { pointerId: event.pointerId, body, joint, start: point, target: point };
  el.setPointerCapture(event.pointerId);
  Matter.Sleeping.set(body, false);
  setStatus('DRAGGING · RELEASE TO SETTLE');
}

function moveDrag(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) return;
  const p = eventPosition(event);
  dragState.target = { x: Math.max(20, Math.min(stage.clientWidth - 20, p.x)), y: Math.max(20, Math.min(stage.clientHeight - 40, p.y)) };
}

function stepDrag() {
  if (!dragState) return;
  const { joint, target } = dragState;
  // Limit the pull from the actual grip so a fast pointer move cannot drive a book through a neighbor.
  const grip = Matter.Constraint.pointBWorld(joint);
  const pull = Matter.Vector.sub(target, grip);
  const maxPull = 8;
  const fraction = maxPull / Math.max(maxPull, Matter.Vector.magnitude(pull));
  joint.pointA = Matter.Vector.add(grip, Matter.Vector.mult(pull, fraction));
}

function endDrag(event) {
  if (!dragState || dragState.pointerId !== event.pointerId) return;
  const { body, joint, start } = dragState;
  const current = eventPosition(event);
  const moved = Math.hypot(current.x - start.x, current.y - start.y);
  Matter.Composite.remove(engine.world, joint);
  dragState = null;
  setStatus('RESTING');
  if (moved < 16) openWorkPreview(body.plugin.element);
}

function handleKey(event, el) {
  const index = books.indexOf(el);
  const body = bodies[index];
  if (!body) return;
  const step = event.shiftKey ? 5 : 2.5;
  const keyMap = {
    ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step],
  };
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    openWorkPreview(el);
    return;
  }
  // Escape no longer triggers reset (direct interaction only)
  const delta = keyMap[event.key];
  if (!delta) return;
  event.preventDefault();
  const velocity = { x: delta[0], y: delta[1] };
  if (reduceMotion.matches) {
    const previous = { ...body.position };
    Matter.Body.setPosition(body, Matter.Vector.add(previous, velocity));
    const others = Matter.Composite.allBodies(engine.world).filter((candidate) => candidate !== body);
    if (Matter.Query.collides(body, others).length) {
      Matter.Body.setPosition(body, previous);
    }
    updateBookViews();
    return;
  }
  wakeShelf();
  Matter.Sleeping.set(body, false);
  Matter.Body.setVelocity(body, velocity);
  setStatus('MOVED · SETTLING');
}

if (shelf && books.length) {
  configureStage();
  if (finePointer) {
    books.forEach((el) => {
      el.addEventListener('pointerdown', (event) => beginDrag(event, el));
      el.addEventListener('pointermove', moveDrag);
      el.addEventListener('pointerup', endDrag);
      el.addEventListener('pointercancel', endDrag);
      el.addEventListener('lostpointercapture', endDrag);
      el.addEventListener('click', () => {
        if (reduceMotion.matches) openWorkPreview(el);
      });
      el.addEventListener('keydown', (event) => handleKey(event, el));
    });
  } else {
    books.forEach((el) => {
      el.addEventListener('click', () => openWorkPreview(el));
      el.addEventListener('keydown', (event) => handleKey(event, el));
    });
  }
  // Direct interaction only; no shake/reset controls per refresh brief
  reduceMotion.addEventListener('change', (event) => {
    if (event.matches) {
      configureStage();
      setBooksPaused(true);
      stage.classList.add('physics-disabled');
      setStatus('STATIC · REDUCED MOTION');
    } else {
      stage.classList.remove('physics-disabled');
      configureStage();
    }
  });
}
