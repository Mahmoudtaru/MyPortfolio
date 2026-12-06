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
