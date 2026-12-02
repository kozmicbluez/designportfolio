(function () {
  'use strict';

  /* ------------------------------------------------------------------
     Looping carousel
     - active slide centred, neighbours peek at the edges
     - endless in both directions (clones at both ends)
     - follows the finger / mouse while dragging
     ------------------------------------------------------------------ */
  function initCarousel(root) {
    var viewport = root.querySelector('.carousel__viewport');
    var track = root.querySelector('.carousel__track');
    var prev = root.querySelector('[data-prev]');
    var next = root.querySelector('[data-next]');
    var dotsWrap = root.querySelector('.dots');
    var real = Array.prototype.slice.call(track.children);
    var n = real.length;
    if (!n) return;

    var K = Math.min(3, n);                 // clones on each side
    var mod = function (a) { return ((a % n) + n) % n; };

    function makeClone(el) {
      var c = el.cloneNode(true);
      c.setAttribute('data-clone', '');
      c.setAttribute('aria-hidden', 'true');
      c.removeAttribute('id');
      if ('inert' in c) c.inert = true;
      return c;
    }
    for (var i = 0; i < K; i++) {
      track.insertBefore(makeClone(real[mod(n - 1 - i)]), track.firstChild);
      track.appendChild(makeClone(real[mod(i)]));
    }
    var all = Array.prototype.slice.call(track.children);
    all.forEach(function (el) {
      el.querySelectorAll('img').forEach(function (img) { img.draggable = false; img.loading = 'eager'; });
    });

    var start = parseInt(root.getAttribute('data-start') || '0', 10) || 0;
    var pos = K + mod(start);               // index in `all`
    var dragX = 0;

    var dots = [];
    if (dotsWrap) {
      real.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'dot';
        b.setAttribute('aria-label', 'Слайд ' + (i + 1) + ' из ' + n);
        b.addEventListener('click', function () {
          normalize();
          var cur = mod(pos - K);
          var d = i - cur;                  // shortest way round
          if (d > n / 2) d -= n;
          if (d < -n / 2) d += n;
          pos += d;
          render(true);
        });
        dotsWrap.appendChild(b);
        dots.push(b);
      });
    }

    function xFor(p) {
      var el = all[p];
      return viewport.clientWidth / 2 - (el.offsetLeft + el.offsetWidth / 2);
    }

    function render(animate) {
      track.style.transition = animate ? '' : 'none';
      track.style.transform = 'translate3d(' + (xFor(pos) + dragX) + 'px,0,0)';
      var activeReal = mod(pos - K);
      real.forEach(function (el, i) {
        var on = i === activeReal;
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-hidden', on ? 'false' : 'true');
        if ('inert' in el) el.inert = !on;
      });
      dots.forEach(function (d, i) { d.setAttribute('aria-current', i === activeReal ? 'true' : 'false'); });
      if (!animate) void track.offsetWidth;  // flush so the next change animates
    }

    // jump from a clone to the matching real slide without animation
    function normalize() {
      if (pos < K || pos >= K + n) {
        pos = K + mod(pos - K);
        render(false);
      }
    }
    track.addEventListener('transitionend', function (e) {
      if (e.target === track && e.propertyName === 'transform') normalize();
    });

    function go(delta) { normalize(); pos += delta; render(true); }
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    root.addEventListener('keydown', function (e) {
      if (e.target.closest('input, textarea')) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });

    /* --- drag / swipe --- */
    var pointerId = null, x0 = 0, y0 = 0, t0 = 0, lastX = 0, lastT = 0, vx = 0;
    var dragging = false, decided = false, moved = false;

    viewport.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerId = e.pointerId;
      x0 = lastX = e.clientX; y0 = e.clientY; t0 = lastT = performance.now(); vx = 0;
      dragging = false; decided = false; moved = false;
      if (e.pointerType === 'mouse' && !e.target.closest('a, button')) e.preventDefault(); // no text selection
      normalize();
    });

    viewport.addEventListener('pointermove', function (e) {
      if (e.pointerId !== pointerId) return;
      var dx = e.clientX - x0, dy = e.clientY - y0;
      if (!decided) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        decided = true;
        dragging = Math.abs(dx) > Math.abs(dy);   // horizontal → carousel, vertical → page scroll
        if (!dragging) { pointerId = null; return; }
        moved = true;
        try { viewport.setPointerCapture(e.pointerId); } catch (err) {}
        viewport.classList.add('is-dragging');
      }
      if (!dragging) return;
      var now = performance.now();
      if (now - lastT > 0) vx = (e.clientX - lastX) / (now - lastT);
      lastX = e.clientX; lastT = now;
      dragX = dx;
      track.style.transition = 'none';
      track.style.transform = 'translate3d(' + (xFor(pos) + dragX) + 'px,0,0)';
    });

    function endDrag(e) {
      if (e.pointerId !== pointerId) return;
      pointerId = null;
      viewport.classList.remove('is-dragging');
      if (!dragging) return;
      dragging = false;
      var step = all[pos].offsetWidth + (parseFloat(getComputedStyle(track).columnGap) || 0);
      var dx = dragX;
      dragX = 0;
      // how many slides to move: by distance, plus a flick with enough speed
      var shift = Math.round(-dx / step);
      if (shift === 0 && (Math.abs(dx) > step * 0.15 || Math.abs(vx) > 0.35)) shift = dx < 0 ? 1 : -1;
      shift = Math.max(-K, Math.min(K, shift));
      pos += shift;
      render(true);
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('lostpointercapture', function (e) { if (e.target === viewport) endDrag(e); });

    // a drag must not trigger links/buttons inside slides
    viewport.addEventListener('click', function (e) {
      if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
    }, true);
    viewport.addEventListener('dragstart', function (e) { e.preventDefault(); });

    window.addEventListener('resize', function () { render(false); });
    window.addEventListener('load', function () { render(false); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { render(false); });
    render(false);
  }

  document.querySelectorAll('[data-carousel]').forEach(initCarousel);

  /* ------------------------------------------------------------------
     "Back to top": appears after the marked point, sticks to the
     bottom-right corner, then rests in its own place at the end of the sheet.
     ------------------------------------------------------------------ */
  var rail = document.querySelector('.to-top-rail');
  var mark = document.querySelector('[data-to-top-start]');
  function placeRail() {
    if (!rail || !mark) return;
    var paper = rail.offsetParent;
    var top = mark.getBoundingClientRect().top - paper.getBoundingClientRect().top;
    if (mark.getAttribute('data-to-top-start') === 'half') top += mark.offsetHeight / 2;
    rail.style.setProperty('--to-top-start', Math.round(top) + 'px');
  }
  placeRail();
  window.addEventListener('resize', placeRail);
  window.addEventListener('load', placeRail);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeRail);

  document.querySelectorAll('[data-to-top]').forEach(function (b) {
    b.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  });

  /* ------------------------------------------------------------------
     Screen videos inside phone mockups: play only while visible
     ------------------------------------------------------------------ */
  var videos = document.querySelectorAll('video[data-autoplay]');
  if (videos.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var v = en.target;
        if (en.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.25 });
    videos.forEach(function (v) { io.observe(v); });
  }
})();
