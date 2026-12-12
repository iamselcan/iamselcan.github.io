/* Shared script for every page:
   1. the mobile menu button
   2. the scroll-in photo drop (photos land once as they enter the view) */
(function () {
  'use strict';

  /* ---------- 1. mobile menu ---------- */
  var btn = document.querySelector('.menu-btn');
  var menu = btn && document.getElementById(btn.getAttribute('aria-controls'));

  function setMenu(open) {
    btn.setAttribute('aria-expanded', String(open));
    menu.classList.toggle('is-open', open);
  }

  if (btn && menu) {
    btn.addEventListener('click', function () {
      setMenu(btn.getAttribute('aria-expanded') !== 'true');
    });
    // Escape closes the menu and returns focus to the button
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        btn.focus();
      }
    });
  }

  /* ---------- 2. photo drop (.drop) and gentle rise (.rise) ---------- */
  var photos = document.querySelectorAll('.drop, .rise');
  if (!photos.length) return;

  function land(el, delay) {
    if (delay) el.style.setProperty('--land-delay', delay + 'ms');
    el.classList.add('is-landed');
  }

  if (!('IntersectionObserver' in window)) {
    photos.forEach(function (el) { land(el, 0); });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    var batch = 0; // photos entering together land one after another
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      land(entry.target, batch * 110);
      batch += 1;
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.2, rootMargin: '0px 0px -8% 0px' });

  photos.forEach(function (el) { observer.observe(el); });
})();
