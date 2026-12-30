/* Service catalog, classes and sign-in for patrons. No dependencies.
   This page never asks for a card number or PIN. It hands over to the kiosk
   app's own sign-in page (forpublicai/librarieskiosk, /signin). */
(function () {
  'use strict';

  // While true: a banner shows, every library counts as open, and nothing leaves the page.
  // Set to false only when home sign-in is live in the kiosk app.
  var PREVIEW = true;
  var SIGN_IN_URL = 'https://librarieskiosk.publicai.co/signin?library=';

  // slug = the kiosk app's name for the library. home = home sign-in is switched on there.
  var LIBRARIES = [
    { name: 'Grapevine Public Library', state: 'TX', place: 'Texas', slug: 'grapevine_tx', home: false },
    { name: 'Jessamine County Public Library', state: 'KY', place: 'Kentucky', slug: 'jessamine_county_ky', home: false },
    { name: 'Osterville Village Library', state: 'MA', place: 'Massachusetts', slug: 'osterville_ma', home: false },
    { name: 'Pottsboro Library', state: 'TX', place: 'Texas', slug: 'pottsboro_tx', home: false },
    { name: 'Salem City Library', state: 'UT', place: 'Utah', slug: 'salem_city_ut', home: false },
    { name: 'Salt Lake City Library', state: 'UT', place: 'Utah', slug: 'salt_lake_city_ut', home: false },
    { name: 'Sussex County Libraries', state: 'NJ', place: 'New Jersey', slug: 'sussex_county_nj', home: false },
    { name: 'Tremonton Public Library', state: 'UT', place: 'Utah', slug: 'tremonton_ut', home: false }
  ];

  // Costs match src/lib/creditCosts.ts in the kiosk app. Shapes match its tool tiles.
  var SERVICES = [
    { id: 'chat', kind: 'learn', name: 'Chat', text: 'Ask a question, get help writing, or plan something.', cost: 'Free',
      art: '<path d="M24 12h76a16 16 0 0 1 16 16v46a16 16 0 0 1-16 16H54l-28 24V90h-2A16 16 0 0 1 8 74V28a16 16 0 0 1 16-16z"/>' },
    { id: 'image', kind: 'make', name: 'Image', text: 'Describe a picture. The AI draws it.', cost: '1 credit',
      art: '<circle cx="80" cy="40" r="24"/><path class="ink" d="M0 120a60 60 0 0 1 120 0z"/>' },
    { id: 'music', kind: 'make', name: 'Music', text: 'Make a short song.', cost: '5 credits per 10 sec',
      art: '<circle cx="0" cy="120" r="30"/><circle class="line" cx="0" cy="120" r="62"/><circle class="line" cx="0" cy="120" r="98"/>' },
    { id: 'video', kind: 'make', name: 'Video', text: 'Turn an idea into a clip.', cost: '25 credits per 10 sec',
      art: '<path d="M36 22L100 60L36 98Z"/>' },
    { id: 'code', kind: 'build', name: 'Code', text: 'Write and fix code.', cost: '1 credit',
      art: '<path d="M14 14l92 30v20l-92 30V74l62-20-62-20z"/><rect x="14" y="100" width="92" height="18"/>' },
    { id: 'guides', kind: 'learn', name: 'Guides', text: 'A short guide to each tool, and links your librarians picked.', cost: 'Free',
      art: '<path d="M8 20h48v88H8z"/><path class="ink" d="M64 20h48v88H64z"/>' }
  ];

  var CLASSES = [
    { name: 'Your first hour with AI chat', text: 'Ask good questions, and spot a wrong answer.', length: '1 hour', who: 'Beginners' },
    { name: 'Write a résumé with help', text: 'Bring your work history. Leave with a draft.', length: '90 minutes', who: 'Job seekers' },
    { name: 'Is this picture real?', text: 'How AI images are made, and how to check one.', length: '1 hour', who: 'All ages' },
    { name: 'A flyer for your shop', text: 'Make a picture and the words to go with it.', length: '1 hour', who: 'Small businesses' }
  ];

  var KEY = 'publicai-library';
  function $(id) { return document.getElementById(id); }
  function remembered() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function remember(slug) { try { localStorage.setItem(KEY, slug); } catch (e) { /* private window */ } }
  function find(slug) { return LIBRARIES.filter(function (l) { return l.slug === slug; })[0]; }

  /* ---------- Catalog and classes ---------- */
  $('shelf').innerHTML = SERVICES.map(function (s) {
    return '<li data-kind="' + s.kind + '"><button type="button" class="service service--' + s.id + '" data-signin>' +
      '<svg viewBox="0 0 120 120" aria-hidden="true">' + s.art + '</svg>' +
      '<span class="service__name">' + s.name + '</span>' +
      '<span class="service__text">' + s.text + '</span>' +
      '<span class="service__cost">' + s.cost + '</span></button></li>';
  }).join('');

  $('class-list').innerHTML = CLASSES.map(function (c) {
    return '<li><h3>' + c.name + '</h3><p>' + c.text + '</p><p class="classes__meta">' + c.length + ' · ' + c.who + '</p></li>';
  }).join('');

  var filters = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  filters.forEach(function (button) {
    button.addEventListener('click', function () {
      filters.forEach(function (b) { b.setAttribute('aria-pressed', String(b === button)); });
      Array.prototype.forEach.call($('shelf').children, function (item) {
        item.hidden = button.dataset.filter !== 'all' && item.dataset.kind !== button.dataset.filter;
      });
    });
  });

  function showShelfLibrary(library) {
    $('shelf-library').textContent = library ? library.name + ', ' + library.state : 'No library chosen';
    $('shelf-change').textContent = library ? 'Change' : 'Choose your library';
  }

  /* ---------- Sign in ---------- */
  var dialog = $('signin');
  var chosen = find(remembered());
  var choosing = false; // opened from "Choose your library": picking one just closes the dialog

  function listLibraries() {
    var words = $('signin-search').value.toLowerCase().split(/[\s,]+/).filter(Boolean);
    var found = LIBRARIES.filter(function (l) {
      var text = (l.name + ' ' + l.state + ' ' + l.place).toLowerCase();
      return words.every(function (w) { return text.indexOf(w) >= 0; });
    });
    $('signin-list').innerHTML = found.map(function (l) {
      return '<li><button type="button" data-library="' + l.slug + '">' + l.name + '<span>' + l.place + '</span></button></li>';
    }).join('');
    $('signin-none').textContent = found.length ? '' : 'No match. Your library may not be in the pilot yet, so please ask them.';
  }

  function show(library) {
    $('signin-find').hidden = !!library;
    $('signin-ready').hidden = !library;
    dialog.setAttribute('aria-labelledby', library ? 'signin-library' : 'signin-title');
    if (!library) {
      $('signin-search').value = '';
      listLibraries();
      $('signin-search').focus();
      return;
    }
    var open = PREVIEW || library.home;
    $('signin-library').textContent = library.name;
    $('signin-open').hidden = !open;
    $('signin-closed').hidden = open;
    $('signin-go').href = SIGN_IN_URL + library.slug;
    $('signin-note').textContent = 'You type your card number and PIN on the next page, never on this one.';
    $('signin-library').focus();
  }

  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-signin]');
    if (!opener) return;
    choosing = opener.dataset.signin === 'choose';
    dialog.showModal();
    show(choosing ? undefined : chosen);
  });

  dialog.addEventListener('click', function (e) {
    if (e.target === dialog || e.target.closest('[data-close]')) return dialog.close();
    if (e.target.closest('[data-change]')) return show();
    var pick = e.target.closest('[data-library]');
    if (!pick) return;
    chosen = find(pick.dataset.library);
    remember(chosen.slug);
    showShelfLibrary(chosen);
    if (choosing) dialog.close(); else show(chosen);
  });
  $('signin-search').addEventListener('input', listLibraries);

  showShelfLibrary(chosen);

  /* ---------- Preview ---------- */
  if (PREVIEW) {
    var banner = document.createElement('p');
    banner.className = 'previewbar';
    banner.textContent = 'Preview. Sign-in, services and classes are not live yet.';
    document.body.insertBefore(banner, document.body.firstChild);
    $('signin-go').addEventListener('click', function (e) {
      e.preventDefault();
      $('signin-note').textContent = 'Preview: this will open the kiosk app’s sign-in page, set to ' + chosen.name + '.';
    });
  }
})();
