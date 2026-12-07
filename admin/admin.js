(function () {
  'use strict';
  var root = document.getElementById('root');
  var S = { csrf: '', user: '', C: {}, slots: [], uploads: [], comments: [], tab: 'masses', msg: '' };
  function tabsFor() {
    var m = S.me || {}, sec = m.sections || [], t = [];
    [['masses', 'Mass times'], ['news', 'News'], ['events', 'Events'], ['videos', 'Videos'], ['images', 'Images'], ['text', 'Page text']].forEach(function (x) { if (sec.indexOf(x[0]) > -1) t.push(x); });
    if (m.canComments) t.push(['comments', 'Review comments']);
    if (m.canUsers) { t.push(['users', 'Staff accounts']); t.push(['activity', 'Activity log']); }
    return t;
  }
  var MASS0 = [
    { day: 'Saturday vigil', time: '5:00 PM', place: 'Main Sanctuary', home: true },
    { day: 'Sunday Solemn Liturgy', time: '6:30 AM and 9:00 AM', place: 'Main Sanctuary', home: true },
    { day: 'Daily Holy Mass', time: '6:15 AM', place: 'St. Gabriel Chapel', home: true },
    { day: 'Reconciliation', time: 'Saturday 3:00 PM, or by appointment', place: 'Confessionals', home: true },
    { day: 'Eucharistic Adoration', time: 'Thursday 5:30 to 7:00 PM', place: 'Blessed Sacrament Chapel', home: false },
    { day: 'Rosary', time: 'Saturday 8:30 to 9:15 AM', place: 'Sanctuary', home: false }
  ];

  /* ---------- helpers ---------- */
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { e.addEventListener(ev, attrs.on[ev]); });
      else if (k in e) e[k] = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    [].concat(kids === undefined ? [] : kids).forEach(function (c) { if (c !== null && c !== false) e.append(c); });
    return e;
  }
  function api(method, url, body, form) {
    var o = { method: method, headers: {}, credentials: 'same-origin' };
    if (S.csrf) o.headers['x-csrf-token'] = S.csrf;
    if (form) o.body = form;
    else if (body) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    return fetch(url, o).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) { var e = new Error(d.error || 'Request failed'); e.status = r.status; throw e; }
        return d;
      });
    });
  }
  function fail(e) { if (e.status === 401) return login('Session ended. Please log in again.'); S.msg = e.message; draw(); }
  function save(msg) {
    return api('PUT', '/api/content', S.C).then(function (c) { S.C = c; seed(); S.msg = msg || 'Saved. The public website is updated.'; draw(); }).catch(fail);
  }
  function seed() {
    if (!S.C.masses || !S.C.masses.length) S.C.masses = MASS0.map(function (m) { return Object.assign({}, m); });
    ['news', 'events', 'videos', 'text'].forEach(function (k) { S.C[k] = S.C[k] || []; });
    S.C.images = S.C.images || {};
  }

  /* ---------- login ---------- */
  function login(msg) {
    var u = h('input', { autocomplete: 'username', required: true });
    var p = h('input', { type: 'password', autocomplete: 'current-password', required: true });
    var note = h('p', { className: 'note' }, msg || '');
    root.replaceChildren(h('form', { className: 'login', on: { submit: function (e) {
      e.preventDefault();
      api('POST', '/api/login', { username: u.value, password: p.value }).then(function (d) { S.csrf = d.csrf; S.user = d.user; S.me = d; return load(); })
        .catch(function (err) { note.textContent = err.message; });
    } } }, [h('h2', {}, 'Parish admin login'), h('label', {}, ['Username', u]), h('label', {}, ['Password', p]), note, h('button', {}, 'Log in')]));
  }

  /* ---------- reusable list editor ---------- */
  function listEditor(key, fields, blank, note) {
    var L = S.C[key];
    var box = h('div');
    L.forEach(function (item, i) {
      var row = h('div', { className: 'row' });
      fields.forEach(function (f) {
        var input = f.t === 'check'
          ? h('input', { type: 'checkbox', checked: !!item[f.k], on: { change: function (e) { item[f.k] = e.target.checked; } } })
          : f.t === 'area'
            ? h('textarea', { rows: 3, value: item[f.k] || '', on: { input: function (e) { item[f.k] = e.target.value; } } })
            : h('input', { value: item[f.k] || '', on: { input: function (e) { item[f.k] = e.target.value; } } });
        row.append(h('label', {}, f.t === 'check' ? [input, f.l] : [f.l, input]));
      });
      row.append(h('div', {}, [
        h('button', { className: 'ghost', title: 'Move up', on: { click: function () { if (i) { L.splice(i - 1, 0, L.splice(i, 1)[0]); draw(); } } } }, 'Up'), ' ',
        h('button', { className: 'ghost', title: 'Move down', on: { click: function () { if (i < L.length - 1) { L.splice(i + 1, 0, L.splice(i, 1)[0]); draw(); } } } }, 'Down'), ' ',
        h('button', { className: 'danger', on: { click: function () { if (confirm('Remove this item?')) { L.splice(i, 1); draw(); } } } }, 'Remove')
      ]));
      box.append(row);
    });
    return [h('p', { className: 'note' }, note), box, h('div', { className: 'bar' }, [
      h('button', { className: 'ghost', on: { click: function () { L.push(Object.assign({}, blank)); draw(); } } }, 'Add item'),
      h('button', { on: { click: function () { save(); } } }, 'Save changes')
    ])];
  }

  /* ---------- tabs ---------- */
  function imagesPanel() {
    var sel = h('select', {}, S.slots.map(function (s) { return h('option', { value: s.key }, s.label + '  [' + s.key + ']'); }));
    var file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
    var go = h('button', { on: { click: function () {
      if (!file.files[0]) { S.msg = 'Choose an image first.'; return draw(); }
      var f = new FormData(); f.append('image', file.files[0]);
      api('POST', '/api/upload', null, f).then(function (d) { S.C.images[sel.value] = d.url; if (S.uploads.indexOf(d.url) < 0) S.uploads.push(d.url); return save('Image uploaded and placed on the website.'); }).catch(fail);
    } } }, 'Upload and place image');
    var used = Object.keys(S.C.images).map(function (k) {
      return h('div', { className: 'row' }, [h('img', { className: 'thumb', src: S.C.images[k], alt: '' }), h('div', {}, k),
        h('button', { className: 'danger', on: { click: function () { delete S.C.images[k]; save('Image removed from the page.'); } } }, 'Use placeholder again')]);
    });
    var lib = S.uploads.map(function (u) {
      return h('div', { className: 'row' }, [h('img', { className: 'thumb', src: u, alt: '' }), h('div', { className: 'note' }, u),
        h('button', { className: 'danger', on: { click: function () {
          if (!confirm('Delete this file permanently?')) return;
          api('DELETE', u.replace('/uploads/', '/api/uploads/')).then(function () {
            Object.keys(S.C.images).forEach(function (k) { if (S.C.images[k] === u) delete S.C.images[k]; });
            S.uploads = S.uploads.filter(function (x) { return x !== u; }); return save('File deleted.');
          }).catch(fail);
        } } }, 'Delete file')]);
    });
    return [h('p', { className: 'note' }, 'Pick the place on the website, choose a JPG, PNG or WebP photo (max 5 MB) and upload. Banners are best at 1600 px wide.'),
      h('div', { className: 'row' }, [h('label', {}, ['Where should it appear?', sel]), h('label', {}, ['Photo', file]), go]),
      h('h3', {}, 'Photos in use'), used.length ? used : h('p', { className: 'note' }, 'None yet.'),
      h('h3', {}, 'Uploaded files'), lib.length ? lib : h('p', { className: 'note' }, 'None yet.')];
  }
  function commentsPanel() {
    if (!S.comments.length) return [h('p', { className: 'note' }, 'No comments yet. Reviewers send comments with the "Leave a comment" button (server must run with REVIEW_MODE=1).')];
    return S.comments.slice().reverse().map(function (c) {
      return h('div', { className: 'cm' }, [h('strong', {}, (c.name || 'Anonymous') + ' on page "' + c.page + '"'), h('div', { className: 'note' }, c.at), h('div', {}, c.text)]);
    });
  }
  function refreshUsers() { return api('GET', '/api/users').then(function (u) { S.users = u; draw(); }); }
  function usersPanel() {
    var roles = S.me.roles;
    function roleSelect(val, onchange) {
      return h('select', { on: { change: onchange } }, roles.map(function (r) { var o = h('option', { value: r.key }, r.label); if (r.key === val) o.selected = true; return o; }));
    }
    var rows = S.users.map(function (u) {
      var url = '/api/users/' + encodeURIComponent(u.username);
      return h('div', { className: 'row' }, [
        h('div', {}, [h('strong', {}, u.username), h('div', { className: 'note' }, u.username === S.user ? '(you)' : '')]),
        roleSelect(u.role, function (e) { api('PUT', url, { role: e.target.value }).then(function () { S.msg = 'Role updated for ' + u.username; return refreshUsers(); }).catch(function (x) { fail(x); refreshUsers(); }); }),
        h('div', {}, [
          h('button', { className: 'ghost', on: { click: function () { var p = prompt('New password for ' + u.username + ' (12+ characters):'); if (p) api('PUT', url, { password: p }).then(function () { S.msg = 'Password changed for ' + u.username; draw(); }).catch(fail); } } }, 'Reset password'), ' ',
          h('button', { className: 'danger', on: { click: function () { if (confirm('Delete ' + u.username + '?')) api('DELETE', url).then(function () { S.msg = 'Account deleted'; return refreshUsers(); }).catch(fail); } } }, 'Delete')])]);
    });
    var nu = h('input', { autocomplete: 'off' }), np = h('input', { type: 'password', autocomplete: 'new-password' }), nr = roleSelect('editor', function () {});
    return [h('p', { className: 'note' }, 'Each person gets their own account. The role decides which tabs they see and which parts of the website they may change.')].concat(rows, [
      h('h3', {}, 'Add a staff member'),
      h('div', { className: 'row' }, [h('label', {}, ['Username', nu]), h('label', {}, ['Password (12+ characters)', np]), h('label', {}, ['Role', nr]),
        h('button', { on: { click: function () { api('POST', '/api/users', { username: nu.value.trim(), password: np.value, role: nr.value }).then(function () { S.msg = 'Account created. Give the person their username and password.'; return refreshUsers(); }).catch(fail); } } }, 'Create account')])]);
  }
  function activityPanel() {
    return S.audit.slice().reverse().slice(0, 200).map(function (a) { return h('div', { className: 'cm' }, [h('strong', {}, a.user + ': ' + a.action), h('div', { className: 'note' }, a.at)]); });
  }
  var PANEL = {
    videos: function () { return listEditor('videos', [{ k: 'title', l: 'Title' }, { k: 'url', l: 'YouTube or Vimeo link' }, { k: 'tag', l: 'Category (for example Liturgy)' }, { k: 'body', l: 'Short description', t: 'area' }], { title: '', url: '', tag: '', body: '' }, 'Paste a YouTube or Vimeo link. Visitors click the picture to play it on the Videos page, and the first three also show on the Home page. Items with a link that is not YouTube or Vimeo are dropped when saved.'); },
    users: usersPanel, activity: activityPanel,
    masses: function () { return listEditor('masses', [{ k: 'day', l: 'Service' }, { k: 'time', l: 'Time' }, { k: 'place', l: 'Place' }, { k: 'home', l: 'Show on Home page', t: 'check' }], { day: '', time: '', place: '', home: false }, 'These rows fill the Mass times page and the schedule on the Home page.'); },
    news: function () { return listEditor('news', [{ k: 'title', l: 'Title' }, { k: 'tag', l: 'Label or date' }, { k: 'body', l: 'Text', t: 'area' }, { k: 'meta', l: 'Extra line (optional)' }], { title: '', tag: '', body: '', meta: '' }, 'Announcements on the News page. If the list is empty the original sample announcements stay; adding any item replaces them.'); },
    events: function () { return listEditor('events', [{ k: 'title', l: 'Event name' }, { k: 'tag', l: 'Type (for example Community)' }, { k: 'body', l: 'Description', t: 'area' }, { k: 'meta', l: 'Date and time' }], { title: '', tag: '', body: '', meta: '' }, 'Cards in the Parish calendar on the Home page. Empty list keeps the original samples.'); },
    text: function () { return listEditor('text', [{ k: 'orig', l: 'Original English text (copy it exactly from the site)', t: 'area' }, { k: 'en', l: 'New English text', t: 'area' }, { k: 'am', l: 'Amharic text (optional)', t: 'area' }], { orig: '', en: '', am: '' }, 'Change any sentence or heading. Paste the original wording exactly as it appears on the site, then type the replacement.'); },
    images: imagesPanel, comments: commentsPanel
  };

  /* ---------- page shell ---------- */
  function draw() {
    var msg = S.msg ? h('div', { className: 'msg', role: 'status' }, S.msg) : null; S.msg = '';
    root.replaceChildren(
      h('header', {}, [h('strong', {}, 'Parish admin'), h('a', { href: '/', target: '_blank', rel: 'noopener', className: 'btn' }, 'View website'), h('span', { className: 'note' }, S.user + ' (' + S.me.roleLabel.split(' (')[0] + ')'),
        h('button', { className: 'ghost', on: { click: function () { api('POST', '/api/logout').then(function () { S.csrf = ''; login(); }); } } }, 'Log out')]),
      h('main', {}, [h('nav', { className: 'tabs' }, tabsFor().map(function (t) {
        return h('button', { className: 'tab' + (S.tab === t[0] ? ' on' : ''), on: { click: function () { S.tab = t[0]; draw(); } } }, t[1]);
      })), msg].concat(PANEL[S.tab]())));
  }
  function load() {
    var m = S.me, can = function (x) { return m.sections.indexOf(x) > -1; };
    var q = function (ok, p, d) { return ok ? api('GET', p).catch(function () { return d; }) : Promise.resolve(d); };
    return Promise.all([q(true, '/api/content', {}), q(can('images'), '/api/slots', []), q(can('images'), '/api/uploads', []), q(m.canComments, '/api/comments', []), q(m.canUsers, '/api/users', []), q(m.canUsers, '/api/audit', [])]).then(function (r) {
      S.C = r[0] || {}; S.slots = r[1]; S.uploads = r[2]; S.comments = r[3]; S.users = r[4]; S.audit = r[5]; seed();
      var t = tabsFor(); if (!t.some(function (x) { return x[0] === S.tab; })) S.tab = t.length ? t[0][0] : 'comments';
      draw();
    }).catch(fail);
  }
  api('GET', '/api/me').then(function (d) { if (d.user) { S.csrf = d.csrf; S.user = d.user; S.me = d; load(); } else login(); }).catch(function () { login(); });
})();
