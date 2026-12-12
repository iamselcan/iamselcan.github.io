/* Click-to-load YouTube videos (projects page).
   Without JS each thumbnail is a normal link to YouTube.
   With JS the link becomes a button; pressing it swaps the thumbnail for a
   privacy-enhanced youtube-nocookie player inside the card. Nothing is loaded
   from YouTube until the visitor presses play. */
(function () {
  'use strict';

  document.querySelectorAll('.video[data-video-id]').forEach(function (box) {
    var link = box.querySelector('.video-link');
    var card = box.closest('.project-card');
    var titleEl = card && card.querySelector('.card-title');
    var title = titleEl ? titleEl.textContent.trim() : 'project video';
    var id = box.getAttribute('data-video-id');
    if (!link || !id) return;

    // turn the fallback link into a real button
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'video-link';
    btn.setAttribute('aria-label', 'Play video: ' + title);
    while (link.firstChild) btn.appendChild(link.firstChild);
    var text = btn.querySelector('.play-text');
    if (text) text.textContent = 'Play video';
    link.replaceWith(btn);

    btn.addEventListener('click', function () {
      var frame = document.createElement('iframe');
      frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?autoplay=1&rel=0';
      frame.title = title + ' (YouTube video)';
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.className = 'video-frame';
      btn.replaceWith(frame);
      frame.focus();
    });
  });
})();
