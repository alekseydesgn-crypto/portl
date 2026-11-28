(function () {
  'use strict';
  var mobile = window.matchMedia('(max-width: 768px)');
  var nav = document.querySelector('.mobile-nav');
  if (!nav) return;
  var isHome = !!document.querySelector('.hero');
  var isAbout = !!document.querySelector('main.about');
  var items = Array.from(nav.querySelectorAll('a'));
  items.forEach(function (item) {
    if (item.dataset.section === 'about') item.setAttribute('href', 'about.html');
  });
  function select(name) {
    items.forEach(function (item) {
      if (item.dataset.section === name) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    });
  }
  select(isAbout ? 'about' : isHome ? 'home' : 'works');
  if (isHome) {
    items.forEach(function (item) { if (item.dataset.section === 'home' || item.dataset.section === 'contacts') item.setAttribute('href', '#' + item.dataset.section); });
    function updateSection() {
      if (!mobile.matches) return;
      var name = 'home';
      ['works', 'about', 'contacts'].forEach(function (id) {
        var section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= window.innerHeight * .2) name = id;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) name = 'contacts';
      select(name);
    }
    var scheduled = false;
    window.addEventListener('scroll', function () {
      if (!scheduled) { scheduled = true; requestAnimationFrame(function () { updateSection(); scheduled = false; }); }
    }, { passive: true });
    window.addEventListener('resize', updateSection);
    updateSection();
  } else {
    var contacts = items.find(function (item) { return item.dataset.section === 'contacts'; });
    contacts.href = '#contacts';
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        select(entries[0].isIntersecting ? 'contacts' : isAbout ? 'about' : 'works');
      }, { threshold: .15 }).observe(document.getElementById('contacts'));
    }
  }

  var thoughtArt = document.querySelector('.mobile-about__portrait--abstract');
  if (thoughtArt) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        thoughtArt.classList.toggle('is-in-view', entries[0].isIntersecting);
      }, { threshold: .1 }).observe(thoughtArt);
    } else thoughtArt.classList.add('is-in-view');
  }

  var deck = document.querySelector('.project-deck');
  if (deck) {
    var originals = Array.from(deck.querySelectorAll('.work'));
    var cards = originals;
    var current = 0;
    var ready = false;
    var touching = false;
    var settleTimer;
    var deckFrame = 0;
    var reduced = matchMedia('(prefers-reduced-motion: reduce)');
    function cardCenter(card) {
      var box = card.getBoundingClientRect();
      return box.left + box.width / 2;
    }
    function goTo(index, behavior) {
      var center = deck.getBoundingClientRect().left + deck.clientWidth / 2;
      deck.scrollTo({left: deck.scrollLeft + cardCenter(cards[index]) - center, behavior: behavior || 'instant'});
    }
    function renderDeck() {
      if (!ready) return;
      var center = deck.getBoundingClientRect().left + deck.clientWidth / 2;
      var distance = Infinity;
      cards.forEach(function (card, index) {
        var delta = Math.abs(cardCenter(card) - center);
        if (delta < distance) { distance = delta; current = index; }
      });
      cards.forEach(function (card, index) {
        card.classList.toggle('is-current', index === current);
        card.toggleAttribute('inert', index !== current);
      });
    }
    function settleDeck() {
      if (!ready || touching) return;
      renderDeck();
      // Move to the identical card in the middle set after scrolling settles.
      // The surrounding cards are identical, so the wrap is invisible.
      var middle = originals.length + current % originals.length;
      if (current !== middle) { goTo(middle); renderDeck(); }
    }
    function setupDeck() {
      var selected = current % originals.length;
      if (!mobile.matches) {
        ready = false;
        clearTimeout(settleTimer);
        deck.querySelectorAll('.deck-copy').forEach(function (card) { card.remove(); });
        originals.forEach(function (card) { card.classList.remove('is-current'); card.removeAttribute('inert'); });
        cards = originals;
        current = selected;
        return;
      }
      if (!ready) {
        var before = document.createDocumentFragment();
        var after = document.createDocumentFragment();
        originals.forEach(function (card) {
          [before, after].forEach(function (fragment) {
            var copy = card.cloneNode(true);
            copy.classList.add('deck-copy');
            copy.querySelectorAll('[id]').forEach(function (element) { element.removeAttribute('id'); });
            copy.removeAttribute('id');
            fragment.appendChild(copy);
          });
        });
        deck.prepend(before);
        deck.append(after);
        cards = Array.from(deck.querySelectorAll('.work'));
        ready = true;
      }
      goTo(originals.length + selected);
      renderDeck();
    }
    deck.addEventListener('keydown', function (event) {
      if (!ready || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      var target = current + (event.key === 'ArrowRight' ? 1 : -1);
      goTo(Math.max(0, Math.min(cards.length - 1, target)), reduced.matches ? 'instant' : 'smooth');
    });
    deck.addEventListener('scroll', function () {
      if (!ready) return;
      if (!deckFrame) deckFrame = requestAnimationFrame(function () { deckFrame = 0; renderDeck(); });
      clearTimeout(settleTimer);
      settleTimer = setTimeout(settleDeck, 180);
    }, {passive: true});
    deck.addEventListener('scrollend', settleDeck);
    deck.addEventListener('touchstart', function () { touching = true; }, {passive: true});
    function finishTouch() { touching = false; clearTimeout(settleTimer); settleTimer = setTimeout(settleDeck, 180); }
    deck.addEventListener('touchend', finishTouch, {passive: true});
    deck.addEventListener('touchcancel', finishTouch, {passive: true});
    window.addEventListener('resize', setupDeck);
    setupDeck();
  }

  // Observe only on mobile. Visible content is the fallback without JS or IO.
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
      });
    }, { threshold: .08 });
    document.querySelectorAll('.work, .mobile-about, .cs__section, .mobile-next').forEach(function (element) {
      if (mobile.matches && !element.closest('.project-deck') && element.getBoundingClientRect().top > innerHeight) {
        element.classList.add('mobile-reveal'); observer.observe(element);
      }
    });
  }
})();
