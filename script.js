'use strict';

for (const link of document.querySelectorAll('[data-language-link]')) {
  link.addEventListener('click', () => {
    link.hash = window.location.hash;
  });
}

const sectionLinks = [...document.querySelectorAll('[data-section-link]')].map(link => ({
  link,
  section: document.querySelector(link.hash),
}));
const header = document.querySelector('.site-header');
let updateScheduled = false;

function updateCurrentSection() {
  updateScheduled = false;
  updatePortfolioMotion();
  const threshold = header.offsetHeight + Math.min(120, window.innerHeight * 0.15);
  let active = sectionLinks[0];

  for (const entry of sectionLinks) {
    if (entry.section.getBoundingClientRect().top <= threshold) active = entry;
  }

  for (const entry of sectionLinks) {
    if (entry === active) {
      entry.link.setAttribute('aria-current', 'location');
    } else {
      entry.link.removeAttribute('aria-current');
    }
  }
}

function scheduleSectionUpdate() {
  if (updateScheduled) return;
  updateScheduled = true;
  requestAnimationFrame(updateCurrentSection);
}

window.addEventListener('scroll', scheduleSectionUpdate, { passive: true });
window.addEventListener('resize', scheduleSectionUpdate);
window.addEventListener('hashchange', scheduleSectionUpdate);
scheduleSectionUpdate();

const contactDock = document.querySelector('#quick-contact');
const contactTrigger = contactDock.querySelector('summary');

document.addEventListener('pointerdown', event => {
  if (contactDock.open && !contactDock.contains(event.target)) {
    contactDock.open = false;
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && contactDock.open) {
    contactDock.open = false;
    contactTrigger.focus({ preventScroll: true });
  }
});

const player = document.querySelector('#video-player');
const videoTitle = player.querySelector('#video-title');
const videoScreen = player.querySelector('[data-video-screen]');
const originalLink = player.querySelector('[data-video-original]');
const projectLink = player.querySelector('[data-video-project]');
const closeVideo = player.querySelector('[data-video-close]');
const cvDisclosure = document.querySelector('.cv-disclosure');
const inlineCv = cvDisclosure.querySelector('[data-cv-inline-title]');
const cvDownload = player.querySelector('[data-cv-modal-download]');
cvDownload.href = cvDisclosure.querySelector('[data-cv-download]').href;
let opener;

function getDrivePreview(href) {
  const url = new URL(href);
  if (url.origin !== 'https://drive.google.com') return null;

  const file = url.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)\/view\/?$/);
  return file ? `https://drive.google.com/file/d/${file[1]}/preview` : null;
}

function createDriveFrame(preview, title) {
  const iframe = document.createElement('iframe');
  iframe.title = title;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.src = preview;
  return iframe;
}

cvDisclosure.addEventListener('toggle', () => {
  if (!cvDisclosure.open || inlineCv.firstChild) return;
  const preview = getDrivePreview(cvDisclosure.querySelector('[data-cv-source]').href);
  if (preview) inlineCv.append(createDriveFrame(preview, inlineCv.dataset.cvInlineTitle));
});

function openDrivePreview(event) {
  const link = event.currentTarget;
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

  const preview = getDrivePreview(link.href);
  if (!preview || typeof player.showModal !== 'function') return;
  event.preventDefault();
  opener = link;

  const cvTitle = link.dataset.cvPreview;
  const title = cvTitle ?? link.dataset.videoTitle;
  const folder = link.closest('.project')?.querySelector('.project-files');
  player.classList.toggle('is-cv-preview', Boolean(cvTitle));
  cvDownload.hidden = !cvTitle;
  videoTitle.textContent = title;
  originalLink.href = link.href;
  projectLink.hidden = !folder;
  if (folder) {
    projectLink.href = folder.href;
  } else {
    projectLink.removeAttribute('href');
  }

  const iframe = createDriveFrame(preview, title);
  if (!cvTitle) {
    iframe.allow = 'fullscreen; picture-in-picture; encrypted-media';
    iframe.allowFullscreen = true;
  }
  videoScreen.replaceChildren(iframe);

  contactDock.open = false;
  player.showModal();
  closeVideo.focus();
}

for (const link of document.querySelectorAll('[data-video-title], [data-cv-preview]')) {
  link.addEventListener('click', openDrivePreview);
}

closeVideo.addEventListener('click', () => player.close());

player.addEventListener('click', event => {
  if (event.target === player) player.close();
});

player.addEventListener('close', () => {
  if (player.open) return;
  videoScreen.replaceChildren();
  player.classList.remove('is-cv-preview');
  opener?.focus({ preventScroll: true });
  opener = undefined;
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const wideMotion = matchMedia('(min-width: 800px) and (prefers-reduced-motion: no-preference)');
const reelStory = document.querySelector('.reel-story');
const reelStage = reelStory.querySelector('.reel-stage');
const reelViewport = reelStory.querySelector('.reel-viewport');
const reelTrack = reelViewport.querySelector('.reel-grid');
const reelCover = reelTrack.querySelector('.reel-cover');
const reelControls = reelStory.querySelector('.reel-controls');
const reelPrev = reelControls.querySelector('[data-reel-prev]');
const reelNext = reelControls.querySelector('[data-reel-next]');
const reelProgress = reelControls.querySelector('.reel-progress span');
const timeline = document.querySelector('.timeline');
const reelDirection = document.documentElement.dir === 'rtl' ? -1 : 1;
const motionSpacing = 14;
const reelScrollRatio = 1.25;
let reelRange = 0;

const clamp = (value, minimum, maximum) => Math.min(Math.max(value, minimum), maximum);
const reelStart = () => scrollY + reelStory.getBoundingClientRect().top - header.offsetHeight - motionSpacing;
const getReelPosition = () => clamp(reelViewport.scrollLeft * reelDirection, 0, reelRange);

function updateReelControls() {
  const position = getReelPosition();
  reelPrev.disabled = position <= 1;
  reelNext.disabled = position >= reelRange - 1;
  reelProgress.style.scale = reelRange ? `${position / reelRange} 1` : '0 1';
}

function updatePortfolioMotion() {
  if (reelStory.classList.contains('is-pinned')) {
    const distance = scrollY - reelStart();
    const target = clamp(distance / reelScrollRatio, 0, reelRange);
    const entry = clamp(1 + distance / (innerHeight * .65), 0, 1);
    reelStory.style.setProperty('--reel-entry-scale', .95 + entry * .05);
    if (Math.abs(getReelPosition() - target) > .5) {
      reelViewport.scrollLeft = reelDirection * target;
    }
  }

  if (!reducedMotion.matches) {
    const bounds = timeline.getBoundingClientRect();
    const ratio = clamp((innerHeight * .72 - bounds.top) / bounds.height, 0, 1);
    timeline.style.setProperty('--timeline-fill', `${ratio * 100}%`);
  }

  if (!reelControls.hidden) updateReelControls();
}

function measureReelStory() {
  reelRange = Math.max(0, reelViewport.scrollWidth - reelViewport.clientWidth);
  reelControls.hidden = reelRange <= 1;
  const pinTop = header.offsetHeight + motionSpacing;
  const stageRoom = innerHeight - pinTop - motionSpacing;
  const canAnimate = wideMotion.matches && reelRange > 1;

  if (canAnimate) {
    const nonCoverHeight = reelStage.offsetHeight - reelCover.offsetHeight;
    const coverLimit = Math.max(128, stageRoom - nonCoverHeight);
    reelStory.style.setProperty('--reel-cover-limit', `${coverLimit}px`);
  } else {
    reelStory.style.removeProperty('--reel-cover-limit');
  }

  const stageHeight = reelStage.offsetHeight;
  const canPin = canAnimate && stageHeight <= stageRoom;

  reelStory.style.setProperty('--reel-top', `${pinTop}px`);
  reelStory.style.setProperty('--reel-stage-height', `${stageHeight}px`);
  reelStory.style.setProperty('--reel-distance', `${reelRange * reelScrollRatio}px`);
  reelStory.classList.toggle('is-pinned', canPin);
  scheduleSectionUpdate();
}

function moveReels(position, behavior = reducedMotion.matches ? 'instant' : 'smooth') {
  const target = clamp(position, 0, reelRange);
  if (reelStory.classList.contains('is-pinned')) {
    window.scrollTo({ top: reelStart() + target * reelScrollRatio, behavior });
  } else {
    reelViewport.scrollTo({ left: target * reelDirection, behavior });
  }
}

function stepReels(direction) {
  const cardWidth = reelTrack.firstElementChild.getBoundingClientRect().width;
  const gap = Number.parseFloat(getComputedStyle(reelTrack).columnGap) || 0;
  moveReels(getReelPosition() + direction * (cardWidth + gap));
}

reelPrev.addEventListener('click', () => stepReels(-1));
reelNext.addEventListener('click', () => stepReels(1));
reelViewport.addEventListener('scroll', updateReelControls, { passive: true });

reelViewport.addEventListener('keydown', event => {
  if (event.target !== reelViewport) return;
  const directions = { ArrowRight: reelDirection, ArrowLeft: -reelDirection };
  if (event.key in directions) {
    event.preventDefault();
    stepReels(directions[event.key]);
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    moveReels(event.key === 'Home' ? 0 : reelRange);
  }
});

reelViewport.addEventListener('focusin', event => {
  if (event.target === reelViewport || !reelStory.classList.contains('is-pinned')) return;
  const card = event.target.closest('.reel');
  if (!card) return;

  const viewport = reelViewport.getBoundingClientRect();
  const bounds = card.getBoundingClientRect();
  const adjustment = bounds.left < viewport.left
    ? bounds.left - viewport.left
    : Math.max(0, bounds.right - viewport.right);
  const target = getReelPosition() + adjustment * reelDirection;
  if (Math.abs(clamp((scrollY - reelStart()) / reelScrollRatio, 0, reelRange) - target) > 1) {
    moveReels(target, 'instant');
  }
});

const reelResize = new ResizeObserver(measureReelStory);
reelResize.observe(reelStage);
reelResize.observe(header);
wideMotion.addEventListener('change', measureReelStory);
window.addEventListener('resize', measureReelStory);
measureReelStory();

const workFilters = document.querySelector('.work-filters');
const workFilterButtons = [...workFilters.querySelectorAll('[data-work-filter]')];
const featuredProjects = document.querySelectorAll('[data-work-category]');
const projectGrid = document.querySelector('.project-grid');

for (const button of workFilterButtons) {
  button.addEventListener('click', () => {
    const { workFilter } = button.dataset;
    const showAll = workFilter === 'all';

    for (const option of workFilterButtons) {
      option.setAttribute('aria-pressed', String(option === button));
    }
    for (const project of featuredProjects) {
      project.hidden = !showAll && project.dataset.workCategory !== workFilter;
    }

    projectGrid.classList.toggle('is-filtered', !showAll);
    measureReelStory();
  });
}
workFilters.hidden = false;

if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-revealed');
      reveal.unobserve(entry.target);
    }
  }, { threshold: .12 });

  const nextRevealTime = new WeakMap();
  const revealStep = new IntersectionObserver((entries, observer) => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio < .2) continue;
      const group = target.parentElement;
      const now = performance.now();
      const revealAt = Math.max(now, nextRevealTime.get(group) ?? now);
      nextRevealTime.set(group, revealAt + 360);
      setTimeout(() => target.classList.add('is-revealed'), revealAt - now);
      observer.unobserve(target);
    }
  }, { rootMargin: '-48px 0px -56px', threshold: .2 });

  document.documentElement.classList.add('motion-ready');
  for (const item of document.querySelectorAll('[data-reveal]:not([data-reveal-step]), [data-reveal-title]')) {
    reveal.observe(item);
  }
  for (const step of document.querySelectorAll('[data-reveal-step]')) {
    revealStep.observe(step);
  }
}
