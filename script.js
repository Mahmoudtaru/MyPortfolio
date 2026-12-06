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
let opener;

function getDrivePreview(href) {
  const url = new URL(href);
  if (url.origin !== 'https://drive.google.com') return null;

  const file = url.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)\/view\/?$/);
  return file ? `https://drive.google.com/file/d/${file[1]}/preview` : null;
}

function openVideo(event) {
  const link = event.currentTarget;
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

  const preview = getDrivePreview(link.href);
  if (!preview || typeof player.showModal !== 'function') return;
  event.preventDefault();
  opener = link;

  const title = link.dataset.videoTitle;
  const folder = link.closest('.project')?.querySelector('.project-files');
  videoTitle.textContent = title;
  originalLink.href = link.href;
  projectLink.hidden = !folder;
  if (folder) {
    projectLink.href = folder.href;
  } else {
    projectLink.removeAttribute('href');
  }

  const iframe = document.createElement('iframe');
  iframe.title = title;
  iframe.allow = 'fullscreen; picture-in-picture; encrypted-media';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.src = preview;
  videoScreen.replaceChildren(iframe);

  contactDock.open = false;
  player.showModal();
  closeVideo.focus();
}

for (const link of document.querySelectorAll('[data-video-title]')) {
  link.addEventListener('click', openVideo);
}

closeVideo.addEventListener('click', () => player.close());

player.addEventListener('click', event => {
  if (event.target === player) player.close();
});

player.addEventListener('close', () => {
  videoScreen.replaceChildren();
  opener?.focus({ preventScroll: true });
  opener = undefined;
});
