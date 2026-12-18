/* main.js — scroll progress, section observer, rail, image gallery. */
(function () {
  var root = document.documentElement,
      deck = document.getElementById('deck'),
      prog = [].slice.call(document.querySelectorAll('.prog i')),
      cards = [].slice.call(document.querySelectorAll('.card')),
      queued = false;

  root.classList.add('js-anim');

  /* Below this breakpoint the document is the scroll container; above it, .deck
     is. Everything that reads or writes scroll position has to ask which. */
  var mobile = matchMedia('(max-width:60rem),(max-height:30rem)');
  /* The desktop coverflow, where off-centre cards are scaled to 22% opacity and
     tucked behind their neighbours. pointer-events does not affect the tab
     order, so those cards need `inert` or a keyboard user lands on links they
     cannot see. Its own query, because the coverflow block starts a sixteenth
     of a rem above where `mobile` stops. */
  var flow = matchMedia('(min-width:60.0625rem) and (min-height:30.0625rem)');

  function update() {
    markCurrent();
    queued = false;
  }
  function onScroll() {
    if (!queued) { queued = true; requestAnimationFrame(update); }
  }
  /* Listen on both. Only one of them ever fires, and which one depends on the
     viewport — cheaper than tearing the listener down on every breakpoint change. */
  deck.addEventListener('scroll', onScroll, { passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', update);

  var links = {};
  document.querySelectorAll('.rail a').forEach(function (a) { links[a.dataset.to] = a; });

  /* Which section is current is a question about scroll position, and scroll
     position has exactly one value. Deriving it from IntersectionObserver
     entries was wrong: a fast scroll delivers several entries in one batch,
     in no guaranteed order, and the last one processed won. */
  var current = -1;
  function markCurrent() {
    if (!cards.length) return;
    /* On a phone deck.clientHeight is the height of ALL the content, not of one
       screen, so the reference has to be the viewport instead. */
    var h    = mobile.matches ? innerHeight : deck.clientHeight;
    var top0 = mobile.matches ? 0 : deck.getBoundingClientRect().top;
    if (!h) return;
    /* Dividing scrollTop by the viewport height only works while every section
       is exactly one screen tall — true on desktop, false on a phone, where the
       sections stack to their natural height. Walking the cards' own offsetTop
       is correct under BOTH layouts: find the last card that starts above a
       line a third of the way down the screen. */
    /* getBoundingClientRect is viewport-relative, which is true under both
       layouts — offsetTop is relative to an offsetParent that changes. */
    var line = top0 + h * 0.34, i = 0;
    for (var n = 0; n < cards.length; n++) if (cards[n].getBoundingClientRect().top <= line) i = n;
    /* A last section shorter than the screen can never scroll its top up to
       that line: the page runs out first. On the homepage every section is one
       screen tall, so it never came up; on a case study the last one is short.
       Once the scroll has reached the end, the last section is the current one. */
    var el = mobile.matches ? document.scrollingElement : deck;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 2) i = cards.length - 1;
    if (i === current) return;
    current = i;
    var id = cards[i].id;
    Object.keys(links).forEach(function (k) { links[k].classList.toggle('on', k === id); });
    prog.forEach(function (t, n) { t.classList.toggle('on', n === i); });
  }

  /* the observer now does one job: run the entry animation when a card is on screen */
  /* threshold:0.5 can never be reached by a section taller than the viewport,
     so on a phone the entry animation would never fire and the content would
     stay at opacity 0. Trigger on any overlap with the middle band instead. */
  var io;
  function observe() {
    if (io) io.disconnect();
    /* root:null means the viewport. When the document is the scroller, deck is
       not a scroll container at all and using it as the root observes nothing. */
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle('in', e.isIntersecting); });
    }, { root: mobile.matches ? null : deck, threshold: 0, rootMargin: '-12% 0px -12% 0px' });
    cards.forEach(function (c) { io.observe(c); });
  }
  observe();
  mobile.addEventListener('change', function () { observe(); current = -1; update(); });
  /* Crossing into or out of the coverflow changes whether the off-centre cards
     should be inert, so every slider has to redraw. */
  var redraws = [];
  flow.addEventListener('change', function () { redraws.forEach(function (f) { f(); }); });

  update();

  /* CSS scroll-behavior does NOT override an explicit behavior in scrollTo, so
     the stylesheet's prefers-reduced-motion block could not switch this off.
     Ask the media query directly, and keep listening — the OS setting can change
     while the page is open. */
  var noMotion = matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('.rail a').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      var t = document.getElementById(a.dataset.to);
      if (!t) return;
      var how = noMotion.matches ? 'auto' : 'smooth';
      if (mobile.matches) {
        scrollTo({ top: t.getBoundingClientRect().top + scrollY - 8, behavior: how });
      } else {
        deck.scrollTo({ top: t.offsetTop, behavior: how });
      }
    });
  });



  /* ---------- Work / Training sliders ---------- */
  /* Below the mobile breakpoint these two rows become horizontal scrollers
     (CSS does that part). This adds the control: a counter and prev/next.
     Built here rather than written into index.html so the buttons cannot
     exist unless the code that drives them loaded — a dead arrow is worse
     than no arrow. Swiping still works with this script absent. */
  var CHEV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
             'stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';

  function pad(v) { return (v < 10 ? '0' : '') + v; }

  function reachable(card, yes) {
    var f = card.querySelectorAll('a[href],button,input,textarea,select');
    for (var k = 0; k < f.length; k++) {
      if (yes) f[k].removeAttribute('tabindex');
      else f[k].setAttribute('tabindex', '-1');
    }
  }

  function slider(strip) {
    if (!strip || !strip.children.length) return;
    var n = strip.children.length, at = 0;

    var bar   = document.createElement('div'); bar.className = 'sld-bar';
    var count = document.createElement('span'); count.className = 'sld-count';
    var prev  = document.createElement('button'); prev.className = 'sld-btn';
    var next  = document.createElement('button'); next.className = 'sld-btn';
    prev.type = next.type = 'button';
    prev.setAttribute('aria-label', 'Previous');
    next.setAttribute('aria-label', 'Next');
    prev.innerHTML = CHEV + '<path d="M15 5l-7 7 7 7"/></svg>';
    next.innerHTML = CHEV + '<path d="M9 5l7 7-7 7"/></svg>';
    bar.appendChild(count); bar.appendChild(prev); bar.appendChild(next);
    strip.parentNode.insertBefore(bar, strip.nextSibling);

    function draw() {
      count.innerHTML = '<b>' + pad(at + 1) + '</b> / ' + pad(n);
      /* Desktop Work uses these to build the coverflow. Harmless elsewhere:
         nothing styles them outside that media query. */
      for (var i = 0; i < n; i++) {
        var c = strip.children[i];
        c.classList.toggle('is-current', i === at);
        c.classList.toggle('is-near', Math.abs(i - at) === 1);
        /* Take off-centre cards out of the TAB ORDER under the coverflow —
           pointer-events:none hides them from the mouse but not the keyboard,
           so without this you tab onto links sitting at 22% opacity behind
           another card. Not `inert`: that also blocks clicks, and clicking a
           side card is how you bring it forward. On a phone the neighbour is
           genuinely on screen, so it stays reachable. */
        reachable(c, !(flow.matches && i !== at));
      }
    }
    function go(step) {
      /* Wrap around: next from the last card returns to the first. The modulo
         is written with + n because JavaScript's % keeps the sign of the left
         operand, so (0 - 1) % 4 is -1, not 3. */
      at = (at + step + n) % n;
      /* scrollIntoView scrolls EVERY scrollable ancestor. On a phone the
         document is the scroller and a card is taller than the viewport, so
         it dragged the page vertically as well; on desktop it could nudge the
         snap-scrolled deck into another section. Move this strip and nothing
         else. Client rects because offsetLeft is measured from an
         offsetParent that is not this strip. */
      var box  = strip.getBoundingClientRect();
      var tgt  = strip.children[at].getBoundingClientRect();
      var by   = (tgt.left + tgt.width / 2) - (box.left + box.width / 2);
      strip.scrollTo({
        left: strip.scrollLeft + by,
        behavior: noMotion.matches ? 'auto' : 'smooth'
      });
      draw();
    }
    prev.addEventListener('click', function () { go(-1); });
    next.addEventListener('click', function () { go(1); });

    /* Clicking a card that is not the current one brings it forward instead of
       following whatever link was under the pointer. Capture phase, so it runs
       before the link does. */
    strip.addEventListener('click', function (ev) {
      for (var i = 0; i < n; i++) {
        if (strip.children[i].contains(ev.target) && i !== at) {
          ev.preventDefault();
          ev.stopPropagation();
          go(i - at);   /* a delta inside the range, so the wrap never triggers */
          return;
        }
      }
    }, true);

    /* The counter is derived from where the strip actually IS, not from how
       many times the buttons were pressed — otherwise a swipe desynchronises
       it and the arrows start lying. Same reason the rail reads scroll
       position instead of observer events. */
    /* Client rects, not offsetLeft: offsetLeft is measured from the
       offsetParent, which is not this strip, so mixing it with scrollLeft
       puts the two numbers in different coordinate systems. */
    function nearest() {
      var box = strip.getBoundingClientRect();
      var mid = box.left + box.width / 2, best = 0, near = Infinity;
      for (var i = 0; i < n; i++) {
        var r = strip.children[i].getBoundingClientRect();
        var d = Math.abs(r.left + r.width / 2 - mid);
        if (d < near) { near = d; best = i; }
      }
      return best;
    }
    function sync() { at = nearest(); draw(); }

    var settle;
    strip.addEventListener('scroll', function () {
      clearTimeout(settle);
      settle = setTimeout(function () {
        var best = nearest();
        if (best !== at) { at = best; draw(); }
      }, 90);
    }, { passive: true });

    /* sync(), not draw(). `at` used to start at 0 on the assumption that a
       fresh page means a strip scrolled to the left — and a browser that
       restores scroll positions on reload breaks that assumption before this
       code ever runs. Firefox restores strip.scrollLeft while the slider is
       still being built, and no scroll event reaches the listener above
       because the listener does not exist yet. The counter then read 01 / 04
       while card 3 sat in the middle, and since the desktop coverflow puts
       every card that is not .is-current at opacity .22, the one card at full
       brightness was the one scrolled off-screen: the whole row looked dead.
       Reading the position is no more expensive than assuming it. */
    sync();
    /* Restoration can also land after this script, depending on the browser.
       Re-reading once the page has fully loaded costs nothing and covers the
       other ordering. */
    addEventListener('load', sync);
    redraws.push(draw);
  }

  slider(document.querySelector('#work .grid3'));
  slider(document.querySelector('#training .tracks'));

  /* certificate lightbox — one gallery per track */
  var lb=document.getElementById('lb'), lbImg=document.getElementById('lb-img'),
      lbTitle=document.getElementById('lb-title'), lbVerify=document.getElementById('lb-verify'),
      lbNote=document.getElementById('lb-note'), lbCount=document.getElementById('lb-count'),
      gallery=[], at=0;

  function show(i) {
    at = (i + gallery.length) % gallery.length;
    var a = gallery[at], img = a.querySelector('img');
    lbImg.src = a.getAttribute('href');
    lbImg.alt = img ? img.alt : '';
    lbTitle.textContent = a.dataset.title || '';
    lbNote.textContent = a.dataset.note || '';  lbNote.hidden = !a.dataset.note;
    if (a.dataset.verify) { lbVerify.href = a.dataset.verify; lbVerify.hidden = false; }
    else { lbVerify.hidden = true; }
    lbCount.textContent = (at + 1) + ' / ' + gallery.length;
    var many = gallery.length > 1;
    document.getElementById('lb-prev').hidden = !many;
    document.getElementById('lb-next').hidden = !many;
  }
  /* showModal() scrolls the dialog into view, and it decides where to scroll
     from the dialog's position in normal flow — not from where CSS puts it once
     it is modal. The stylesheet now pins .lb to the viewport, so the scroll is
     pure loss: it moved the page and left it there after close. Put the scroll
     position back.

     Two details, both learned the hard way:
     - html has scroll-behavior:smooth, so showModal's scroll is an ANIMATION
       still running when we restore. Restoring once only blended with it and
       left 75-123px of drift. Switch smooth off for the operation.
     - the animation can outlive the current frame, so the position is set
       again on the next one before smooth is switched back on.
     Which element scrolls depends on the layout, same as everywhere else. */
  function openModal() {
    var r = document.documentElement, prev = r.style.scrollBehavior;
    var el = mobile.matches ? document.scrollingElement : deck;
    var y = el.scrollTop, x = el.scrollLeft;
    r.style.scrollBehavior = 'auto';
    lb.showModal();
    el.scrollTo({ top: y, left: x, behavior: 'auto' });
    requestAnimationFrame(function () {
      el.scrollTo({ top: y, left: x, behavior: 'auto' });
      r.style.scrollBehavior = prev;
    });
  }

  function openGallery(root, i, sel) {
    gallery = Array.prototype.slice.call(root.querySelectorAll(sel || 'a.cert'));
    show(i);
    if (!lb.open) openModal();
  }

  /* how many thumbnails a strip shows before it collapses into a +N chip.
     MUST match `.certs .cert:nth-of-type(n+6)` in main.css — n+6 hides the 6th onward. */
  var VISIBLE = 5;

  document.querySelectorAll('.certs').forEach(function (strip) {
    var shots = strip.querySelectorAll('a.cert');
    shots.forEach(function (a, i) {
      a.addEventListener('click', function (ev) { ev.preventDefault(); openGallery(strip, i); });
    });
    if (shots.length > VISIBLE) {
      var chip = document.createElement('button');
      chip.className = 'cert rest';
      chip.innerHTML =
        '<b>+' + (shots.length - VISIBLE) + '</b>' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
          '<use href="#rosette"/>' +
        '</svg>';
      chip.setAttribute('aria-label', 'View all ' + shots.length + ' certificates');
      chip.addEventListener('click', function () { openGallery(strip, VISIBLE); });
      strip.appendChild(chip);
    }
  });

  /* The +N chips are appended above, AFTER the sliders were built, so redraw
     once now to put any newly created control in or out of the tab order. */
  redraws.forEach(function (f) { f(); });

  /* project screenshots share the same dialog. The gallery is the whole
     document rather than one strip, so prev/next walks every screenshot on
     the page instead of trapping you inside a single card. */
  var shots = document.querySelectorAll('a.shot-link');
  shots.forEach(function (a, i) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      openGallery(document, i, 'a.shot-link');
    });
  });

  /* The certified seal beside the name. Where the page can be hovered, CSS shows
     the certificate as a preview. A click (or tap) follows the link to
     #training and, once the scroll there has finished, opens the CSA
     certificate in the viewer. openModal() pins the scroll position it finds,
     so opening mid-scroll would freeze the page half way: wait for scrollend,
     with a timer as the fallback (older browsers, or already on Training,
     where no scroll happens and scrollend never fires). */
  var seal = document.querySelector('a.cert-mark'),
      csaSel = 'a.cert[href$="servicenow-csa.jpg"]',
      training = document.getElementById('training');
  if (seal && training && training.querySelector(csaSel)) {
    seal.addEventListener('click', function () {
      var scroller = mobile.matches ? window : deck, done = false, timer;
      function open() {
        if (done) return;
        done = true;
        clearTimeout(timer);
        scroller.removeEventListener('scrollend', open);
        /* open the whole ServiceNow strip at the CSA certificate, the same
           gallery a click on its thumbnail opens, so prev/next and the
           1 / N count are there */
        var link = training.querySelector(csaSel),
            strip = link.closest('.certs'),
            shots = Array.prototype.slice.call(strip.querySelectorAll('a.cert'));
        openGallery(strip, shots.indexOf(link));
      }
      scroller.addEventListener('scrollend', open);
      timer = setTimeout(open, 1000);
    });
  }

  document.getElementById('lb-prev').addEventListener('click', function(){ show(at - 1); });
  document.getElementById('lb-next').addEventListener('click', function(){ show(at + 1); });
  document.getElementById('lb-x').addEventListener('click', function(){ lb.close(); });
  lb.addEventListener('click', function (ev) { if (ev.target === lb) lb.close(); });
  lb.addEventListener('keydown', function (ev) {
    if (ev.key === 'ArrowLeft')  { ev.preventDefault(); show(at - 1); }
    if (ev.key === 'ArrowRight') { ev.preventDefault(); show(at + 1); }
  });
    /* ---------- contact form: submit without leaving the page ---------- */
  var send = document.querySelector('.send'),
      form = send && send.querySelector('form'),
      card = document.getElementById('contact'),
      ring = document.querySelector('.sent'),
      cap  = document.querySelector('.sent-cap'),
      note = send && send.querySelector('.send-note');

  if (form) {
    var btn = form.querySelector('button[type="submit"]'),
        label = btn.textContent,
        ringTimer = null,
        busy = false;

    form.addEventListener('submit', function (ev) {
      /* Only take the job if we can finish it. With no fetch we never call
         preventDefault, the browser does its native POST to the form's action,
         and the visitor lands on Web3Forms' own success page — plain, but the
         message still arrives. */
      if (!window.fetch) return;
      ev.preventDefault();
      if (busy) return;
      busy = true;

      send.classList.add('sending');
      btn.disabled = true;
      btn.textContent = 'Sending…';
      note.textContent = '';
      note.classList.remove('bad');

      /* Posts to the endpoint in the form's own action attribute, so the URL
         lives in one place — the HTML — and this code never has to know it.
         The access_key in the body is what routes it to the right inbox. */
      fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString()
      })
      .then(function (r) {
        /* fetch only rejects on network failure — a 400 or a 429 is a
           successful fetch carrying a bad status, so check it explicitly. */
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (d) {
        /* and the API can answer 200 with success:false, so check that too */
        if (!d || d.success !== true) throw new Error('rejected');
        done(true);
      })
      .catch(function () { done(false); });
    });

    function done(ok) {
      busy = false;
      send.classList.remove('sending');
      btn.disabled = false;
      btn.textContent = label;

      if (!ok) {
        /* Nothing is cleared. A failed send that also wipes what someone typed
           is worse than having no form at all. */
        /* This is the ONLY signal a failed send produces, so it has to be
           announced. aria-hidden goes off BEFORE the text is written. */
        note.removeAttribute('aria-hidden');
        /* the button was disabled, which blurred it */
        if (document.activeElement === document.body) { btn.focus({ preventScroll: true }); }
        note.classList.add('bad');
        note.textContent = 'Could not send — try again, or use the links';
        return;
      }

      form.reset();
      showRing();
      cap.textContent = 'Message sent — Mais will reply to that address';
    }

    function showRing() {
      clearTimeout(ringTimer);
      ring.hidden = false;
      card.classList.add('busy');
      /* Disabling the submit button blurred it, and the section it lived in is
         about to go visibility:hidden — so without this a keyboard user has no
         focus position at all for three seconds. Park focus on the panel. */
      ring.setAttribute('tabindex', '-1');
      ring.focus({ preventScroll: true });
      /* Unhide first, add .go on the next frame. Adding the class in the same
         frame the element becomes visible gives the browser no "before" to
         animate from, and the stroke just snaps to drawn. */
      requestAnimationFrame(function () { ring.classList.add('go'); });

      ringTimer = setTimeout(function () {
        ring.classList.remove('go');
        var hadFocus = ring.contains(document.activeElement);
        ring.hidden = true;
        card.classList.remove('busy');
        /* Hand focus back — but only if the visitor has not moved on. */
        if (hadFocus) { btn.focus({ preventScroll: true }); }
        /* The persistent line is written when the section comes back, not while
           it is hidden — a visibility:hidden ancestor makes it unreachable. */
        /* The ring already announced this one; hide the duplicate from
           assistive tech, and hide it before the text lands. */
        note.setAttribute('aria-hidden', 'true');
        note.textContent = 'Message sent — I will reply to that address';
      }, 3000);
    }

    /* The note stays until they start writing the next message. */
    form.addEventListener('input', function () {
      if (note.textContent) { note.textContent = ''; note.classList.remove('bad'); }
    });
  }
})();
