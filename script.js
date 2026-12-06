'use strict';

for (const link of document.querySelectorAll('[data-language-link]')) {
  link.addEventListener('click', () => {
    link.hash = window.location.hash;
  });
}
