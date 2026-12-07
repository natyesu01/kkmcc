/* ===== Content layer =====
   The admin panel saves data to /api/content. Without a server, the built-in defaults below are used. */
var CONTENT = { masses: null, news: null, events: null, videos: null, images: {}, text: [] },
  TEXT = {};
var MASS_DEFAULT = [
  { day: 'Saturday vigil', time: '5:00 PM', place: 'Main Sanctuary', home: true },
  {
    day: 'Sunday Solemn Liturgy',
    time: '6:30 AM and 9:00 AM',
    place: 'Main Sanctuary',
    home: true,
  },
  { day: 'Daily Holy Mass', time: '6:15 AM', place: 'St. Gabriel Chapel', home: true },
  {
    day: 'Reconciliation',
    time: 'Saturday 3:00 PM, or by appointment',
    place: 'Confessionals',
    home: true,
  },
  {
    day: 'Eucharistic Adoration',
    time: 'Thursday 5:30 to 7:00 PM',
    place: 'Blessed Sacrament Chapel',
  },
  { day: 'Rosary', time: 'Saturday 8:30 to 9:15 AM', place: 'Sanctuary' },
];
var NEWS_DEFAULT = [
  [
    'Lux Building appeal',
    'Our building fund is 65% reached. Gifts of any size help complete classrooms, the clinic and the hall.',
    'Fundraising',
    '<a href="#donate">Give to the Lux Building</a>',
  ],
  [
    'Annual Feast of the Covenant of Mercy',
    'Solemn liturgy followed by a community banquet.',
    'Feb 16, 9:00 AM',
    '',
  ],
  ['Family Day', 'Games, shared meals and fellowship for all ages.', 'Mar 10, 12:00 PM', ''],
  [
    'Thanksgiving outreach',
    'Gather food and supplies for local families in need.',
    'Nov 23, 10:00 AM',
    '',
  ],
  [
    'Catechism registration',
    'Open for First Communion and Confirmation classes. Bring a baptismal certificate.',
    'Ongoing',
    '<a href="#contact">Register at the office</a>',
  ],
  [
    'Choir welcomes new voices',
    'Learn Ge’ez chant and sacred music.',
    'Ongoing',
    '<a href="#communities">See communities</a>',
  ],
];
var EVENTS_DEFAULT = [
  [
    'Annual Feast of the Covenant of Mercy',
    'A patronal feast with solemn liturgy and a community banquet.',
    'Liturgy and feast',
    'Feb 16, 9:00 AM',
    'b',
  ],
  [
    'Family Day',
    'A joyful gathering with games, shared meals and bonds.',
    'Community',
    'Mar 10, 12:00 PM',
    'c',
  ],
  [
    'Thanksgiving Day',
    'Gratitude and outreach to support local families in need.',
    'Service',
    'Nov 23, 10:00 AM',
    '',
  ],
];
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function slug(s) {
  return String(s)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
function massRows(homeOnly) {
  var rows = CONTENT.masses && CONTENT.masses.length ? CONTENT.masses : MASS_DEFAULT;
  return rows
    .filter(function (m) {
      return !homeOnly || m.home;
    })
    .map(function (m) {
      return (
        '<tr><td>' +
        esc(m.day) +
        '</td><td>' +
        esc(m.time) +
        '</td><td>' +
        esc(m.place) +
        '</td></tr>'
      );
    })
    .join('');
}
function eventItems() {
  return CONTENT.events && CONTENT.events.length
    ? CONTENT.events.map(function (x, i) {
        return [esc(x.title), esc(x.body), esc(x.tag), esc(x.meta), ['b', 'c', ''][i % 3]];
      })
    : EVENTS_DEFAULT;
}
function listCards(list, fallback) {
  return cards(
    list && list.length
      ? list.map(function (x) {
          return [esc(x.title), esc(x.body), esc(x.tag), esc(x.meta)];
        })
      : fallback,
  );
}
function applyContent(c) {
  ['masses', 'news', 'events', 'videos'].forEach(function (k) {
    if (Array.isArray(c[k]) && c[k].length) CONTENT[k] = c[k];
  });
  CONTENT.images = c.images || {};
  (c.text || []).forEach(function (t) {
    if (!t.orig) return;
    if (t.en) TEXT[t.orig] = t.en;
    if (t.am) {
      D[t.orig] = t.am;
      if (t.en) D[t.en] = t.am;
    }
  });
}
/* Photos: a banner uses key "hero-<page>", a picture box uses the slug of its label */
function applyImages() {
  document.querySelectorAll('.ph,.hero').forEach(function (el) {
    var key = el.classList.contains('hero')
      ? 'hero-' + (location.hash.slice(1) || 'home')
      : slug(el.textContent);
    var u = CONTENT.images[key];
    if (u) {
      el.style.backgroundImage =
        'linear-gradient(rgba(0,0,0,.28),rgba(0,0,0,.28)),url("' + encodeURI(u) + '")';
      el.style.backgroundSize = 'cover';
      el.style.backgroundPosition = 'center';
    }
  });
}
/* ===== End content layer ===== */

/* ===== Videos, animations and extra translations ===== */
Object.assign(D, {
  Videos: 'ቪዲዮዎች',
  'Latest videos': 'የቅርብ ጊዜ ቪዲዮዎች',
  'All videos': 'ሁሉም ቪዲዮዎች',
  'Share a moment': 'ቅጽበትዎን ያጋሩ',
});
function videoCard(v) {
  var thumb = v.provider === 'youtube' ? 'https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/hqdefault.jpg' : '';
  return (
    '<div class="card vcard" data-k="' + esc(slug(v.tag || 'all')) + '">' +
    '<button class="vid" data-p="' + esc(v.provider) + '" data-id="' + esc(v.id) + '" aria-label="Play video: ' + esc(v.title) + '">' +
    '<span class="vthumb"' + (thumb ? ' style="background-image:url(' + thumb + ')"' : '') + '></span>' +
    '<span class="play" aria-hidden="true">&#9654;</span></button>' +
    (v.tag ? '<div class="tag">' + esc(v.tag) + '</div>' : '') +
    '<h3>' + esc(v.title) + '</h3>' + (v.body ? '<p>' + esc(v.body) + '</p>' : '') + '</div>'
  );
}
function videosPage() {
  var L = CONTENT.videos || [], tags = [];
  L.forEach(function (v) { if (v.tag && tags.indexOf(v.tag) < 0) tags.push(v.tag); });
  var chips = tags.length
    ? '<div class="chips"><button class="chip on" data-vf="all">All videos</button>' +
      tags.map(function (t) { return '<button class="chip" data-vf="' + esc(slug(t)) + '">' + esc(t) + '</button>'; }).join('') + '</div>'
    : '';
  return (
    hero('Videos', 'Watch our liturgies, feasts, teachings and parish life.') +
    sec(chips + (L.length ? '<div class="grid">' + L.map(videoCard).join('') + '</div>' : '<p>Videos will appear here soon.</p>')) +
    cta('Share a moment', 'Send us your parish videos and photos for the community to enjoy.')
  );
}
/* Click a thumbnail to load the player (nothing is loaded from YouTube/Vimeo until then) */
document.addEventListener('click', function (e) {
  var b = e.target.closest && e.target.closest('.vid');
  if (b) {
    var f = document.createElement('iframe');
    f.src = b.dataset.p === 'vimeo'
      ? 'https://player.vimeo.com/video/' + encodeURIComponent(b.dataset.id) + '?autoplay=1'
      : 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(b.dataset.id) + '?autoplay=1&rel=0';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true; f.title = b.getAttribute('aria-label'); f.className = 'vframe';
    b.replaceWith(f); return;
  }
  var c = e.target.closest && e.target.closest('[data-vf]');
  if (c) {
    document.querySelectorAll('[data-vf]').forEach(function (x) { x.classList.toggle('on', x === c); });
    document.querySelectorAll('.vcard').forEach(function (k) { k.style.display = c.dataset.vf === 'all' || k.dataset.k === c.dataset.vf ? '' : 'none'; });
  }
});
/* Runs after every page render: latest videos on Home, and fade-in on scroll */
function enhance() {
  var app = document.getElementById('app');
  if ((location.hash.slice(1) || 'home') === 'home' && CONTENT.videos && CONTENT.videos.length) {
    var s = document.createElement('section');
    s.className = 'alt-bg';
    s.innerHTML = '<div class="wrap"><h2>Latest videos</h2><div class="grid">' + CONTENT.videos.slice(0, 3).map(videoCard).join('') + '</div><p><a class="btn alt" href="#videos">All videos</a></p></div>';
    app.insertBefore(s, app.lastElementChild);
  }
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var io = new IntersectionObserver(function (en) {
    en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
  }, { threshold: 0.1 });
  app.querySelectorAll('.card,.split,.wrap>h2').forEach(function (e) { e.classList.add('rv'); io.observe(e); });
}
(function progressBar() {
  var pb = document.createElement('div');
  pb.id = 'pg';
  document.body.prepend(pb);
  addEventListener('scroll', function () {
    var h = document.documentElement;
    pb.style.width = (h.scrollTop / (h.scrollHeight - h.clientHeight || 1)) * 100 + '%';
  }, { passive: true });
})();

var pages = [
  ['home', 'Home'],
  ['masses', 'Mass times'],
  ['about', 'About'],
  ['sacraments', 'Sacraments'],
  ['services', 'Services'],
  ['communities', 'Communities'],
  ['gallery', 'Gallery'],
  ['videos', 'Videos'],
  ['news', 'News'],
  ['contact', 'Contact'],
];
var $ = function (s) {
  return document.querySelector(s);
};
function hero(t, p, x) {
  return (
    '<section class="hero"><div class="wrap"><h1>' +
    t +
    '</h1><p>' +
    p +
    '</p>' +
    (x || '') +
    '</div></section>'
  );
}
function sec(inner, cls) {
  return '<section class="' + (cls || '') + '"><div class="wrap">' + inner + '</div></section>';
}
function cards(a) {
  return (
    '<div class="grid">' +
    a
      .map(function (c) {
        return (
          '<div class="card">' +
          (c[2] ? '<div class="tag">' + c[2] + '</div>' : '') +
          '<h3>' +
          c[0] +
          '</h3><p>' +
          c[1] +
          '</p>' +
          (c[3] ? '<div class="meta">' + c[3] + '</div>' : '') +
          '</div>'
        );
      })
      .join('') +
    '</div>'
  );
}
function cta(t, p) {
  return sec(
    '<h2>' +
      t +
      '</h2><p>' +
      p +
      '</p><p><a class="btn" href="#contact">Contact the office</a> <a class="btn alt" href="#donate">Support our mission</a></p>',
    'band',
  );
}
var sacs = [
  [
    'Sacraments of Initiation',
    [
      [
        'Baptism',
        'The gateway to life in the Spirit. We are freed from sin, reborn as children of God and made members of the Church.',
        '“Go therefore and make disciples of all nations, baptizing them.” Matthew 28:19',
        'Request baptism',
      ],
      [
        'Confirmation',
        'Confirmation perfects baptismal grace and roots us more deeply in the divine filiation.',
        '“Then they laid their hands on them and they received the Holy Spirit.” Acts 8:17',
        'Strengthen faith',
      ],
      [
        'Holy Eucharist',
        'The source and summit of the Christian life, the unity of the People of God.',
        '“Whoever eats my flesh and drinks my blood has eternal life.” John 6:54',
        'View Mass times',
      ],
    ],
  ],
  [
    'Sacraments of Healing',
    [
      [
        'Penance and Reconciliation',
        'We obtain pardon from God’s mercy and are reconciled with the Church. Confessions: Saturday 3:00 PM.',
        '“If you forgive the sins of any, they are forgiven them.” John 20:23',
        'Learn more',
      ],
      [
        'Anointing of the Sick',
        'A gift of healing for the soul and body of those seriously ill or elderly.',
        '“Let him call for the elders of the church.” James 5:14',
        'For urgent requests call +251 91 124 8890',
      ],
    ],
  ],
  [
    'Sacraments at the Service of Communion',
    [
      [
        'Holy Orders',
        'The mission entrusted by Christ to his apostles continues in the Church: episcopate, presbyterate and diaconate.',
        '“Every high priest is appointed to act on behalf of men.” Hebrews 5:1',
        'Explore the vocation office',
      ],
      [
        'Holy Matrimony',
        'A covenant by which a man and a woman establish a partnership of the whole of life.',
        '“What therefore God has joined together, let not man separate.” Mark 10:9',
        'Start wedding planning',
      ],
    ],
  ],
];
function svc() {
  var a = [
    [
      'Catechism',
      'Forming youth and adults in the light of the Catholic faith through study, shared reflection and the wisdom of our traditions.',
      'Explore catechesis',
      'ph',
    ],
    [
      'Retreats',
      'Sacred times of silence, prayer and renewal. Guided experiences in peaceful places to reconnect with the divine.',
      'Find renewal',
      'ph b',
    ],
    [
      'Seminars',
      'Intellectual and spiritual growth through seminars on theology, scripture and contemporary Christian living.',
      'Join the dialogue',
      'ph c',
    ],
    [
      'Spiritual guidance',
      'Personalized pastoral care and direction for individuals and families seeking deeper connection.',
      'Request guidance',
      'ph d',
    ],
    [
      'The library',
      'A curated collection of theological texts, historical documents and spiritual literature for parish use.',
      'Browse the collection',
      'ph b',
    ],
    [
      'Hall and utilities',
      'Spaces for parish gatherings, educational events and community service.',
      'Book a space',
      'ph c',
    ],
  ];
  function row(s, i) {
    return (
      '<div class="split' +
      ((i % 3) % 2 ? ' r' : '') +
      '"><div><div class="tag">Stage 0' +
      (i + 1) +
      '</div><h2 style="font-size:1.8rem">' +
      s[0] +
      '</h2><p>' +
      s[1] +
      '</p><a class="btn alt" href="#contact">' +
      s[2] +
      '</a></div><div class="' +
      s[3] +
      '" style="aspect-ratio:16/10">' +
      s[0] +
      '</div></div>'
    );
  }
  return (
    hero(
      'Parish services',
      'Comprehensive support for your spiritual growth, from foundational learning to sacred spaces for communal gathering.',
    ) +
    sec('<h2>Part one: spiritual journey</h2>' + a.slice(0, 3).map(row).join('')) +
    sec(
      '<h2>Part two: parish resources</h2>' +
        a
          .slice(3)
          .map(function (s, i) {
            return row(s, i + 3);
          })
          .join(''),
      'alt-bg',
    ) +
    cta(
      'Further inquiries',
      'Our parish office is here to help you navigate our services or discuss specific needs.',
    )
  );
}
function homeMore() {
  return (
    sec(
      '<div class="split"><div class="ph d">Parish, 1924</div><div><div class="tag">Our heritage</div><h2>Serving the parish community since 1924</h2><p>For a century our parish has been a beacon of hope and faith. From a humble prayer group to a majestic sanctuary, our history is woven into the life of Addis Ababa.</p><a class="btn alt" href="#gallery">Explore our archives</a></div></div>',
      'alt-bg',
    ) +
    sec(
      '<h2>Pastors of the parish</h2><div class="card hp" style="display:grid;gap:1.5rem;grid-template-columns:160px 1fr;align-items:center;margin-bottom:1.5rem"><div class="ph c" style="aspect-ratio:1"></div><div><div class="tag">Current parish priest</div><h3>Father Michael Brennan</h3><p class="verse">“We walk together on this journey of faith, carrying the light of those who came before us.”</p></div></div><div class="grid">' +
        [
          'Monsignor Joseph O’Malley',
          'Father Thomas Wright',
          'Father Patrick Sullivan',
          'Father James K. Fitzgerald',
        ]
          .map(function (p) {
            return (
              '<div class="card"><div class="ph d" style="aspect-ratio:1;margin-bottom:.7rem"></div><h3 style="font-size:1.05rem;margin:0">' +
              p +
              '</h3><div class="tag" style="margin:0">Former pastor</div></div>'
            );
          })
          .join('') +
        '</div>',
    ) +
    sec(
      '<h2>Resources and documents</h2>' +
        cards([
          [
            'Church network',
            'Ethiopian Catholic Bishops<br>Archdiocese of Addis Ababa<br>Vatican News<br>Pax Catholic TV<br>The Holy See',
            'Links',
          ],
          [
            'Parish documents',
            'Weekly bulletin<br>Liturgical calendar<br>Parish registration form<br>Sacramental preparation guidelines',
            'Downloads',
          ],
        ]),
      'alt-bg',
    )
  );
}
function council() {
  return (
    '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr))">' +
    [
      ['John Doe', 'Council Chair'],
      ['Jane Smith', 'Vice Chair'],
      ['Michael Brown', 'Secretary'],
      ['Sarah Davis', 'Finance Liaison'],
      ['David Wilson', 'Community Outreach'],
      ['Maria Garcia', 'Youth Ministry'],
      ['Robert Miller', 'Liturgy Coordinator'],
      ['Elizabeth Taylor', 'Parish Relations'],
    ]
      .map(function (p) {
        return (
          '<div style="text-align:center"><div style="width:84px;height:84px;border-radius:50%;margin:0 auto .6rem;background:linear-gradient(135deg,var(--navy),var(--gold));color:var(--on);display:grid;place-items:center;font:600 1.3rem Inter" aria-hidden="true">' +
          p[0]
            .split(' ')
            .map(function (w) {
              return w[0];
            })
            .join('') +
          '</div><b style="color:var(--navy)">' +
          p[0] +
          '</b><div style="font-size:.82rem;color:var(--mut)">' +
          p[1] +
          '</div></div>'
        );
      })
      .join('') +
    '</div>'
  );
}
function homeEnd() {
  return (
    sec(
      '<h2>Location and directions</h2><div class="split"><div class="ph d" style="aspect-ratio:16/10">Map view</div><div class="card"><div class="tag">Parish address</div><h3>Kebena District, Woreda 03</h3><p>Addis Ababa, next to the Bel Air and German Embassy corridor. Our doors are always open to those seeking guidance or a peaceful place for prayer.</p><a class="btn" href="#masses">Get directions and times</a></div></div>',
    ) +
    sec(
      '<h2>Contact us</h2><div class="split"><p>Have a question about the sacraments, our services or how to get involved? Our parish office is here to help.<br><b>Office:</b> +251 11 123 4567<br><b>Hours:</b> Mon to Fri 9:00 AM to 4:00 PM</p><div><a class="btn" href="#contact">Send us a message</a></div></div>',
      'alt-bg',
    )
  );
}
var R = {
  videos: function () {
    return videosPage();
  },
  masses: function () {
    return (
      hero(
        'Mass times',
        'Join us for the Divine Liturgy in the Ge’ez Rite. Everyone is welcome, whether you are a parishioner or visiting Addis Ababa.',
      ) +
      sec(
        '<h2>Weekly schedule</h2><table><tr><th>Day</th><th>Time</th><th>Place</th></tr>' +
          massRows(false) +
          '</table><p class="meta">Times can change on feast days. Please check News or call +251 11 123 4567.</p>',
      ) +
      sec(
        '<h2>Special devotions</h2>' +
          cards([
            [
              'First Friday vigil',
              'Adoration and reparation to the Sacred Heart, from 7:00 PM to midnight.',
              'Monthly',
              'Blessed Sacrament Chapel',
            ],
            [
              'Monthly feast of Kidane Meheret',
              'Procession and Ge’ez chant on the 16th of each Ethiopian month.',
              'Monthly',
              'Main Sanctuary',
            ],
            [
              'Mass for benefactors',
              'A Holy Mass for all who support the parish, on the 21st of each Ethiopian month.',
              'Monthly',
              'Main Sanctuary',
            ],
          ]),
        'alt-bg',
      ) +
      sec(
        '<h2>Feasts and fasting seasons</h2><p>Great feasts such as Genna, Timkat, Fasika, Meskel and the Assumption follow the Ethiopian calendar. Dates and extra liturgies are announced two weeks ahead in News and at the end of Sunday Mass.</p>',
      ) +
      sec(
        '<div class="split"><div><h2>Your first visit</h2><p>Arrive 15 minutes early. Many wear a white netela or shawl, and shoes are removed in the sanctuary only where marked. Ushers will help you find a seat, and the Welcome desk serves new parishioners after the 9:00 AM Mass.</p></div><div class="card"><div class="tag">Directions</div><h3>Kebena District, Woreda 03</h3><p>Addis Ababa, next to the Bel Air and German Embassy corridor. Parking inside the church grounds.</p><a class="btn alt" href="#contact">Ask for help</a></div></div>',
        'alt-bg',
      ) +
      cta(
        'Questions about the liturgy?',
        'Our parish office can help with Mass intentions, special Masses and accessibility.',
      )
    );
  },
  news: function () {
    return (
      hero(
        'Parish news',
        'Announcements, upcoming events and weekly bulletins for the Kebena Kidane Meheret family.',
      ) +
      sec('<h2>Announcements</h2>' + listCards(CONTENT.news, NEWS_DEFAULT)) +
      sec(
        '<h2>Bulletin and documents</h2>' +
          cards([
            [
              'Weekly bulletin',
              'Readings, Mass intentions and announcements. Ask the secretariat for a printed copy.',
              'Latest',
            ],
            ['Liturgical calendar', 'Feast days and fasts for the Ethiopian year.', 'Calendar'],
            ['Parish registration form', 'Pick up at the Welcome desk or the office.', 'Form'],
            [
              'Sacramental preparation guide',
              'Requirements for baptism, confirmation and marriage.',
              'Guide',
            ],
          ]),
        'alt-bg',
      ) +
      cta(
        'Have news to share?',
        'Send announcements to the parish secretariat before Thursday for the Sunday bulletin.',
      )
    );
  },
  home: function () {
    return (
      hero(
        'Kebena Kidane Meheret Ethiopian Catholic Church',
        'Archeparchy of Addis Ababa. A parish praying in the Ge’ez Rite, serving the poor and growing in faith together.',
        '<p class="q">“My soul magnifies the Lord, and my spirit rejoices in God my Savior.” Luke 1:46</p><p><a class="btn" href="#services">Start your journey</a> <a class="btn alt" href="#masses">Mass times</a></p>',
      ) +
      sec(
        '<h2>Liturgy schedule</h2><div class="split"><table><tr><th>Day</th><th>Time</th><th>Place</th></tr>' +
          massRows(true) +
          '</table><div class="card"><div class="tag">Today’s readings</div><p>First reading: Isaiah 55:10-11<br>Psalm: 34:4-5, 6-7, 16-17, 18-19<br>Gospel: Matthew 6:7-15</p></div></div>',
      ) +
      sec(
        '<div class="split"><div><div class="tag">New parish project</div><h2>Building our future: the Lux Building</h2><p>A multi-purpose facility with Sunday school classrooms, a parish clinic, archives and a hall for community events.</p><div class="bar2"><i style="width:65%"></i></div><p style="font-size:.85rem;color:var(--mut)">65% of target funded</p><a class="btn" href="#donate">Donate to the Lux Building</a></div><div class="ph b">Lux Building, rendering</div></div>',
        'alt-bg',
      ) +
      sec(
        '<h2>Parish calendar</h2>' +
          cards([
            [
              'Annual Feast of the Covenant of Mercy',
              'A patronal feast with solemn liturgy and a community banquet.',
              'Liturgy and feast',
              'Feb 16, 9:00 AM',
            ],
            [
              'Family Day',
              'Games, shared meals and building community bonds.',
              'Community',
              'Mar 10, 12:00 PM',
            ],
            [
              'Thanksgiving outreach',
              'Gratitude and service to local families in need.',
              'Service',
              'Nov 23, 10:00 AM',
            ],
          ]),
      ) +
      sec(
        '<h2>Get involved</h2>' +
          cards([
            [
              'Religious communities',
              'Consecrated life serving our parish.',
              '',
              '<a href="#communities">Learn more</a>',
            ],
            [
              'Movements',
              'Lay movements fostering spiritual renewal.',
              '',
              '<a href="#communities">Learn more</a>',
            ],
            [
              'Parish choir',
              'Sacred music and Ge’ez chant. All voices welcome.',
              '',
              '<a href="#communities">Learn more</a>',
            ],
          ]),
        'alt-bg',
      ) +
      homeMore() +
      homeEnd() +
      cta(
        'Support our mission',
        'Your generosity sustains our sanctuary, our outreach to the poor and the next generation.',
      )
    );
  },
  about: function () {
    return (
      hero(
        'Rooted in faith, growing in love',
        'Since 1924, Kebena Kidane Meheret has been a spiritual landmark in Addis Ababa.',
      ) +
      sec(
        '<div class="split"><div class="ph d">Parish, 1924</div><div><div class="tag">Our heritage</div><h2>A century of divine presence</h2><p>What began as a small prayer group in the Kebena district has blossomed into a vibrant community of thousands, united by the Ge’ez Rite and the warmth of Ethiopian Catholic tradition.</p><p>We grew from a local chapel into a cornerstone of social service and spiritual guidance for the faithful across generations.</p></div></div>',
      ) +
      sec(
        '<div class="split r"><div class="ph c">Father Michael Brennan</div><div><div class="tag">Current parish priest</div><h2>Reverend Father Michael Brennan</h2><p class="verse">“We walk together on this journey of faith, carrying the light of those who came before us.”</p><p>Father Michael brings theological wisdom and a compassionate heart, honoring the long line of clergy who have shepherded this parish.</p></div></div><h2>Former parish priests</h2><div class="grid">' +
          [
            'Monsignor Joseph O’Malley',
            'Father Thomas Wright',
            'Father Patrick Sullivan',
            'Father James K. Fitzgerald',
          ]
            .map(function (n) {
              return (
                '<div class="card"><div class="ph d" style="aspect-ratio:1"></div><h3 style="margin-top:.8rem">' +
                n +
                '</h3></div>'
              );
            })
            .join('') +
          '</div>',
        'alt-bg',
      ) +
      sec(
        '<h2>The Parish Council</h2><p>A consultative body of lay leaders who advise on pastoral activity, coordinate volunteer ministries and promote unity in the community.</p>' +
          council(),
      ) +
      cta('Support our mission', 'Help us preserve our historic parish for future generations.')
    );
  },
  sacraments: function () {
    return (
      hero(
        'The Seven Sacraments',
        '“The sacraments are efficacious signs of grace, instituted by Christ and entrusted to the Church.” Catechism of the Catholic Church',
      ) +
      sacs
        .map(function (g, i) {
          return sec(
            '<h2>' +
              g[0] +
              '</h2>' +
              g[1]
                .map(function (s, j) {
                  return (
                    '<div class="split' +
                    (j % 2 ? ' r' : '') +
                    '"><div><h3>' +
                    s[0] +
                    '</h3><p>' +
                    s[1] +
                    '</p><p class="verse">' +
                    s[2] +
                    '</p><a class="btn alt" href="#contact">' +
                    s[3] +
                    '</a></div><div class="ph ' +
                    'bcd'[i % 3] +
                    '">' +
                    s[0] +
                    '</div></div>'
                  );
                })
                .join(''),
            i == 1 ? 'alt-bg' : '',
          );
        })
        .join('') +
      cta(
        'Sacramental preparation',
        'Our pastoral team will walk with you through these milestones. Certificates take 3 to 5 business days and need a valid ID.',
      )
    );
  },
  services: function () {
    return svc();
  },
  svcOld: function () {
    var a = [
      [
        'Catechism',
        'Forming youth and adults in the Catholic faith through study and shared reflection.',
        'Formation',
        'Explore catechesis',
      ],
      [
        'Retreats',
        'Guided days of silence, prayer and renewal in peaceful settings.',
        'Formation',
        'Find renewal',
      ],
      [
        'Seminars',
        'Theology, scripture and Christian living for all parishioners.',
        'Formation',
        'Join the dialogue',
      ],
      [
        'Spiritual guidance',
        'Pastoral care for individuals and families seeking deeper connection.',
        'Resources',
        'Request guidance',
      ],
      [
        'The library',
        'Theological texts, historical documents and spiritual literature for parish use.',
        'Resources',
        'Browse the collection',
      ],
      [
        'Hall and utilities',
        'Spaces for parish gatherings, educational events and community service.',
        'Resources',
        'Book a space',
      ],
    ];
    return (
      hero(
        'Parish services',
        'Support for your spiritual growth, from foundational learning to sacred spaces for gathering.',
      ) +
      sec(
        '<h2>Spiritual journey</h2>' +
          cards(
            a.slice(0, 3).map(function (c) {
              c[3] = '<a href="#contact">' + c[3] + '</a>';
              return c;
            }),
          ),
      ) +
      sec(
        '<h2>Parish resources</h2>' +
          cards(
            a.slice(3).map(function (c) {
              c[3] = '<a href="#contact">' + c[3] + '</a>';
              return c;
            }),
          ),
        'alt-bg',
      ) +
      cta('Further inquiries', 'Our parish office is here to help you navigate our services.')
    );
  },
  communities: function () {
    return (
      hero(
        'Parish communities and fellowships',
        '“They devoted themselves to the apostles’ teaching and to fellowship, to the breaking of bread and to prayer.” Acts 2:42',
      ) +
      sec(
        '<h2>Religious communities</h2>' +
          cards([
            [
              'Missionaries of Charity',
              'Care for the poor, the sick and the abandoned, with regular home visits and Eucharistic adoration.',
              'Poor and vulnerable care',
              'Holy Hour and Rosary: Mon and Thu, 5:00 PM',
            ],
            [
              'Franciscan Capuchin Friars',
              'Pastoral leadership, Ge’ez Qurbana, confessions and spiritual direction.',
              'St. Francis Priory',
              'Liturgy of the Hours daily 6:15 AM',
            ],
            [
              'Daughters of Saint Anne',
              'Catechism for First Communion and Confirmation, and liturgical vestments.',
              'Education and liturgy',
              'Sunday catechism 9:00 AM',
            ],
          ]),
      ) +
      sec(
        '<h2>Parish and lay movements</h2>' +
          cards([
            [
              'Catholic Youth Movement',
              'University students and young professionals: weekly Gospel reflection, praise and volunteering.',
              'CYM',
              'Saturdays 4:00 PM, Youth Center',
            ],
            [
              'Men’s Fellowship (St. Joseph)',
              'Spiritual brotherhood, parish maintenance and seasonal retreats.',
              'Men',
              '1st and 3rd Sundays 11:30 AM',
            ],
            [
              'Women’s Association (St. Anne)',
              'Altar linens, flowers, charitable food baskets and feast hospitality.',
              'Women',
              'Every Sunday 10:30 AM',
            ],
            [
              'Focolare',
              'Living the Word of Life, bridging communal relationships across cultures.',
              'Unity',
              'Monthly 2nd Saturday 3:00 PM',
            ],
          ]),
        'alt-bg',
      ) +
      sec(
        '<h2>Spiritual and prayer groups</h2>' +
          cards([
            [
              'Kidane Meheret Devotional Group',
              'Ethiopian chant (Deggwa), monthly feast day procession on the 16th, and family intercession.',
              'Marian',
              '16th of each month, Thursdays 5:30 PM',
            ],
            [
              'Legion of Mary',
              'Weekly Catena Legionis recitation and visits to families and hospital patients.',
              'Apostolic',
              'Sundays 9:00 AM',
            ],
            [
              'Charismatic Renewal Group',
              'Praise, worship, Bible study and seasonal Life in the Spirit seminars.',
              'Praise',
              'Fridays 6:00 PM',
            ],
            [
              'Sacred Heart Fraternity',
              'Reparation and Eucharistic adoration. First Friday vigil.',
              'Eucharistic',
              '1st Friday 7:00 PM to midnight',
            ],
          ]),
      ) +
      cta(
        'Find your spiritual home',
        'Whether you feel called to prayer, fraternal service or apostolic youth mission, there is a place for you.',
      )
    );
  },
  gallery: function () {
    var e = [
      [
        '2016 E.C.',
        'Patronal Feast of Kidane Meheret',
        'Major feast',
        'Thousands gather in white netela shawls for the annual outdoor procession with Ge’ez Deggwa chants.',
        'feast',
        '26 photos',
      ],
      [
        '2016 E.C.',
        'Paschal Vigil and Resurrection Liturgy',
        'Liturgical season',
        'Midnight bells announce Christ’s triumph over death as the paschal candle is consecrated.',
        'pascha',
        '24 photos',
      ],
      [
        '2015 E.C.',
        'CYM Youth Mountain Retreat',
        'Youth',
        'Young leaders spent three days on Mount Entoto in theological immersion and prayer.',
        'youth',
        '22 photos',
      ],
      [
        '2015 E.C.',
        'Epiphany (Timkat) Consecration',
        'Communal worship',
        'The blessing of the baptismal waters within our courtyard cloister.',
        'feast',
        '30 photos',
      ],
      [
        'Archive',
        'Foundations of Faith: Historical Shepherds',
        'Archival heritage',
        'Dedication stones and pastoral leadership of past pastors, 1920 to 2010.',
        'archive',
        '22 scans',
      ],
    ];
    return (
      hero(
        'Parish life and liturgical gallery',
        'A visual chronicle of worship, patronal processions, sacred feasts and communal milestones.',
      ) +
      sec(
        '<div class="chips" id="chips">' +
          [
            'all:All milestones',
            'feast:Feasts',
            'pascha:Holy Week',
            'youth:Youth',
            'archive:Archive',
          ]
            .map(function (c, i) {
              var p = c.split(':');
              return (
                '<button class="chip' +
                (i ? '' : ' on') +
                '" data-f="' +
                p[0] +
                '">' +
                p[1] +
                '</button>'
              );
            })
            .join('') +
          '</div><div class="tl" id="tl">' +
          e
            .map(function (x, i) {
              return (
                '<div class="card" data-k="' +
                x[4] +
                '"><div class="tag">' +
                x[2] +
                ' | ' +
                x[0] +
                '</div><div class="col"><div class="ph ' +
                'bcd'[i % 3] +
                '" style="grid-row:span 2;aspect-ratio:auto">' +
                x[1] +
                '</div><div class="ph b" style="aspect-ratio:auto"></div><div class="ph d" style="aspect-ratio:auto"></div></div><h3>' +
                x[1] +
                '</h3><p>' +
                x[3] +
                '</p><div class="meta">' +
                x[5] +
                '</div></div>'
              );
            })
            .join('') +
          '</div>',
      ) +
      cta(
        'Do you have archival photos?',
        'Share baptismal portraits, wedding celebrations or historic procession memories to enrich our parish memory.',
      )
    );
  },
  contact: function () {
    return (
      hero(
        'Contact our parish',
        'Reach out to our clergy, parish office or pastoral ministries with any spiritual, sacramental or community inquiries.',
      ) +
      sec(
        '<div class="grid"><div class="card"><div class="tag">Pastoral care</div><h3>Parish priest and pastoral office</h3><p>Guidance, confession appointments and family blessings.</p><div class="meta">Office +251 11 123 4567<br>24/7 emergency line +251 91 124 8890<br>pastor@kidane-meheret.org<br>Tue to Fri, 9:00 AM to 12:30 PM</div></div><div class="card"><div class="tag">Administration</div><h3>Parish secretary</h3><p>Certificates, hall bookings, Mass intentions and stewardship receipts.</p><div class="meta">+251 11 123 4568<br>secretary@kidane-meheret.org<br>Mon to Fri 8:30 AM to 5:00 PM, Sat 9:00 AM to 1:00 PM</div></div><div class="card"><div class="tag">Find us</div><h3>Kebena District, Woreda 03</h3><p>Addis Ababa, next to the Bel Air and German Embassy corridor. Secure parking inside the church perimeter.</p><div class="meta">Sunday liturgy 6:30 AM and 9:00 AM<br>Adoration Thursdays 5:30 to 7:00 PM</div></div></div>',
      ) +
      sec(
        '<h2>Send us a message</h2><form id="cf" style="max-width:640px"><label for="d">Department</label><select id="d"><option>Parish priest (spiritual and confession)</option><option>Parish secretary (records and bookings)</option><option>General parish (ministries and choirs)</option></select><label for="n">Full name</label><input id="n" required><label for="e">Email</label><input id="e" type="email" required><label for="m">Message</label><textarea id="m" rows="5" required></textarea><p style="margin-top:1rem"><button class="btn" id="send">Send message</button></p></form><div id="res"></div>',
        'alt-bg',
      ) +
      sec(
        '<h2>Immediate pastoral assistance</h2>' +
          cards([
            [
              'Sacramental certificates',
              'Baptism, Confirmation and Matrimony records take 3 to 5 business days. Bring a valid ID and parish ledger reference.',
            ],
            [
              'Emergency sick calls',
              'For Viaticum or Anointing at hospitals or homes, call +251 91 124 8890, 24/7.',
            ],
            [
              'New parishioner registration',
              'The Welcome desk is open every Sunday after the 9:00 AM Mass.',
            ],
          ]),
      )
    );
  },
  donate: function () {
    return (
      hero(
        'Support our sacred mission',
        'Your tithes and donations sustain the Divine Liturgy, the Lux Building, clergy care and charitable outreach.',
        '<p class="q">“God loves a cheerful giver.” 2 Corinthians 9:7</p>',
      ) +
      sec(
        '<h2>Choose what you wish to support</h2><div class="chips" id="fund">' +
          [
            'Lux Parish Hall (priority)',
            'General operations and liturgy',
            'Charitable outreach',
            'Clergy and seminary',
            'Vestments and manuscripts',
          ]
            .map(function (f, i) {
              return '<button class="chip' + (i ? '' : ' on') + '">' + f + '</button>';
            })
            .join('') +
          '</div><p style="color:var(--mut)">100% of each gift goes to the ministry you choose. Include it in your transfer reference.</p>',
      ) +
      sec(
        '<h2>Give in Ethiopia</h2><div class="card"><div class="tag">Fastest option</div><h3>Telebirr SuperApp</h3><p>Merchant code <b class="acct">784521</b> or parish mobile <b class="acct">+251 91 123 4567</b>. Confirmation is sent to the church treasury.</p></div><br><div class="grid">' +
          [
            ['CBE', 'Kebena Kidane Meheret Church', '1000123456789'],
            ['Awash Bank', 'Kebena Kidane Meheret Parish Council', '0130412345000'],
            ['Dashen Bank', 'Kebena Kidane Meheret Eth. Catholic', '5013456789100'],
          ]
            .map(function (b) {
              return (
                '<div class="card"><h3>' +
                b[0] +
                '</h3><p style="margin:0;font-size:.88rem">' +
                b[1] +
                '</p><p class="acct">' +
                b[2] +
                '</p><button class="btn alt" data-copy="' +
                b[2] +
                '">Copy account</button></div>'
              );
            })
            .join('') +
          '</div><div class="card" style="margin-top:1.25rem"><div class="tag">Diaspora and international</div><h3>Giving from abroad</h3><p>Email secretary@kidane-meheret.org for wire instructions and official receipts.</p></div><p class="meta">After a bank transfer, bring or WhatsApp a copy of the slip to the parish secretariat for your stamped receipt.</p>',
        'alt-bg',
      ) +
      sec(
        '<div class="split"><div><div class="tag">Parish infrastructure</div><h2>Building for future generations</h2><p>The Lux Building will hold 600+ Sunday school students, a parish clinic, archives and a hall for weddings and memorial feasts.</p><div class="bar2"><i style="width:65%"></i></div><p style="font-size:.85rem;color:var(--mut)">$98,450 raised of $150,000 goal. $51,550 remaining.</p></div><div class="ph b">Lux Building site</div></div>',
      ) +
      sec(
        '<h2>Trust and transparency</h2>' +
          cards([
            [
              'Financial oversight',
              'The Parish Finance Council reviews accounts monthly and submits annual audits to the Archeparchy.',
            ],
            ['Receipts', 'Stamped receipts and year-end summaries for tax declarations.'],
            [
              'Perpetual prayers',
              'A Holy Mass is celebrated on the 21st of each Ethiopian month for all benefactors.',
            ],
          ]),
        'alt-bg',
      ) +
      cta(
        'Questions about your gift?',
        'Call +251 11 123 4568 or write to secretary@kidane-meheret.org for wire confirmations, memorial endowments or legacy gifts.',
      )
    );
  },
};
function ph2(l, t, r) {
  return (
    '<div class="part"><div><div class="tag">' +
    l +
    '</div><h2>' +
    t +
    '</h2></div><span>' +
    r +
    '</span></div>'
  );
}
function stg(n, t, p, l, c, f) {
  return (
    '<div class="stage' +
    (f ? ' f' : '') +
    '"><div class="st"><div class="tag">Stage ' +
    n +
    '</div><h3>' +
    t +
    '</h3><p>' +
    p +
    '</p><a href="#contact">' +
    l +
    '</a></div><div class="ph ' +
    c +
    '"></div></div>'
  );
}
function mv(t, p, tag, m, btn) {
  return (
    '<div class="card"><div class="tag">' +
    tag +
    '</div><h3>' +
    t +
    '</h3><p>' +
    p +
    '</p><div class="meta">' +
    m +
    '</div>' +
    (btn
      ? '<p style="margin:.8rem 0 0"><a class="btn" href="#contact" style="padding:.4rem .9rem;font-size:.8rem">' +
        btn +
        '</a></p>'
      : '') +
    '</div>'
  );
}
Object.assign(R, {
  services: function () {
    return (
      hero(
        'Parish services',
        'Comprehensive support for your spiritual growth, from foundational learning to sacred spaces for communal gathering.',
      ) +
      sec(
        ph2('Part one', 'Spiritual journey', 'Formation and growth') +
          stg(
            1,
            'Catechism',
            'Forming our youth and adults in the light of the Catholic faith through study, shared reflection and the wisdom of our traditions.',
            'Explore catechesis ↗',
            '',
          ) +
          stg(
            2,
            'Retreats',
            'Sacred times of silence, prayer and renewal. Guided experiences in peaceful places to reconnect with the divine.',
            'Find renewal ↗',
            'b',
            1,
          ) +
          stg(
            3,
            'Seminars',
            'Intellectual and spiritual growth through seminars on theology, scripture and contemporary Christian living for all parishioners.',
            'Join the dialogue ↗',
            'c',
          ),
      ) +
      sec(
        ph2('Part two', 'Parish resources', 'Support and facilities') +
          stg(
            4,
            'Spiritual guidance',
            'Personalized pastoral care and direction for individuals and families seeking deeper connection.',
            'Request guidance ↗',
            'd',
          ) +
          stg(
            5,
            'The library',
            'A curated collection of theological texts, historical documents and spiritual literature for parish use.',
            'Browse the collection ↗',
            '',
            1,
          ) +
          stg(
            6,
            'Hall and utilities',
            'Communal spaces for parish gatherings, educational events and community service.',
            'Book a space ↗',
            'b',
          ),
        'alt-bg',
      ) +
      cta(
        'Further inquiries',
        'Our parish office is here to help you navigate our services or discuss specific needs.',
      )
    );
  },
  home: function () {
    return (
      hero(
        'Kebena Kidane Meheret Ethiopian Catholic Church',
        'Archeparchy of Addis Ababa',
        '<p class="q">“My soul magnifies the Lord, and my spirit rejoices in God my Savior, for he has looked on the humble estate of his servant.”</p><p><a class="btn" href="#services">New here? Start your journey</a> <a class="btn alt" href="#masses">Mass times</a></p>',
      ) +
      sec(
        '<div class="split" style="align-items:start"><div><h2>Liturgy schedule</h2><table><tr><th>Day</th><th>Time</th><th>Place</th></tr>' +
          massRows(true) +
          '</table></div><div class="card"><div class="tag">Daily reflection</div><h3>Today’s readings</h3><p>First reading: Isaiah 55:10-11<br>Psalm: 34:4-5, 6-7, 16-17, 18-19<br>Gospel: Matthew 6:7-15</p><a class="btn alt" href="#news">Read full text</a></div></div>',
      ) +
      sec(
        '<div class="split"><div class="ph d" style="aspect-ratio:16/10;align-items:center;justify-content:center">Map view</div><div><div class="tag">Visit us</div><h2>Location and directions</h2><p>Our doors are always open to those seeking spiritual guidance or a peaceful place for prayer.</p><div class="card"><div class="tag">Parish address</div><p style="margin:0">Kebena District, Woreda 03, Addis Ababa<br>Next to the Bel Air and German Embassy corridor</p></div><br><a class="btn" href="#contact">Get directions</a></div></div>',
        'alt-bg',
      ) +
      sec(
        '<div class="split"><div><div class="tag">New parish project</div><h2>Building our future: the Lux Building</h2><p>A multi-purpose facility for our growing community, with meeting spaces, a dedicated youth center and expanded parish offices.</p><div class="card"><div class="tag">Bank details</div><div class="dl"><b>Bank</b><span>CBE (Commercial Bank of Ethiopia)</span><b>Account name</b><span>Kebena Kidane Meheret Parish</span><b>Account no.</b><span class="acct">1000123456789</span><b>Branch</b><span>Kebena Branch</span></div></div><br><a class="btn" href="#donate">Donate to the Lux Building</a></div><div class="ph b" style="aspect-ratio:3/4">The Lux Building</div></div>',
      ) +
      sec(
        '<div class="part"><div><div class="tag">Join us</div><h2>Parish calendar</h2></div><span><a href="#news">View full calendar</a></span></div><div class="grid">' +
          eventItems()
            .map(function (c) {
              return (
                '<div class="card" style="padding:0"><div class="ph ' +
                c[4] +
                '" style="border-radius:0;aspect-ratio:16/9"></div><div style="padding:1.2rem"><div class="tag">' +
                c[2] +
                '</div><h3>' +
                c[0] +
                '</h3><p>' +
                c[1] +
                '</p><div class="meta">' +
                c[3] +
                '</div></div></div>'
              );
            })
            .join('') +
          '</div>',
        'alt-bg',
      ) +
      sec(
        '<div class="split"><div class="ph d">Est. 1924</div><div><h2>Serving the parish community since 1924</h2><p>For a century, Kebena Kidane Meheret has stood as a beacon of hope and faith. From a humble gathering place it has grown into a majestic sanctuary and a legacy of devotion within these walls.</p><a class="btn alt" href="#about">Explore our story</a></div></div>',
        'band',
      ) +
      sec(
        '<div class="part"><div><div class="tag">Spiritual leadership</div><h2>Pastors of the parish</h2></div></div><div class="split"><div class="ph c" style="aspect-ratio:1">Father Michael Brennan</div><div><div class="tag">Current parish priest</div><h3>Father Michael Brennan</h3><p class="verse">“We walk together on this journey of faith, carrying the light of those who came before us.”</p></div></div><div class="grid">' +
          [
            'Monsignor Joseph O’Malley',
            'Father Thomas Wright',
            'Father Patrick Sullivan',
            'Father James K. Fitzgerald',
          ]
            .map(function (n) {
              return (
                '<div><div class="ph d" style="aspect-ratio:1"></div><p style="margin-top:.6rem"><b>' +
                n +
                '</b></p></div>'
              );
            })
            .join('') +
          '</div>',
      ) +
      sec(
        ph2('Get involved', 'Parish communities', '') +
          cards([
            ['Religious communities', 'Consecrated life serving our parish.'],
            ['Movements', 'Ecclesial movements fostering spiritual renewal.'],
            ['Youth group', 'Building faith and lasting friendships through service.'],
            ['Parish choir', 'Sacred music and Ge’ez chant. All voices welcome.'],
            ['Men’s ministry', 'Faith through prayer, study and service.'],
          ]),
        'alt-bg',
      ) +
      sec(
        ph2('Resources', 'Resources and documents', '') +
          '<div class="grid"><div><h3>Church network</h3>' +
          cards([
            ['Ethiopian Catholic bishops', ''],
            ['Archdiocese of Addis Ababa', ''],
            ['Vatican News', ''],
          ]) +
          '</div><div><h3>Parish documents</h3>' +
          cards([
            ['Weekly bulletin', 'Latest edition'],
            ['Liturgical calendar', ''],
            ['Parish registration form', ''],
            ['Sacramental prep guidelines', ''],
          ]) +
          '</div></div>',
      ) +
      cta(
        'Contact us',
        'Have a question about the sacraments, our services, or how to get involved? Our parish office is here to help.',
      )
    );
  },
  communities: function () {
    return (
      hero(
        'Parish communities and fellowships',
        'United in one body of Christ through consecrated life, apostolic movements and devotional prayer groups.',
        '<p class="q">“They devoted themselves to the apostles’ teaching and to fellowship, to the breaking of bread and to prayer.” Acts 2:42</p>',
      ) +
      sec(
        ph2('Part one', 'Religious communities', 'Three consecrated houses') +
          '<div class="split" style="align-items:start"><div class="ph c" style="aspect-ratio:3/4">Consecrated life is deeply rooted in the examples and teaching of Christ the Lord.</div><div>' +
          mv(
            'Missionaries of Charity',
            'Dedicated to the poorest of the poor, medical care for the sick and constant Eucharistic adoration.',
            'Poor and vulnerable care',
            'Holy Hour and Rosary: Mon and Thu, 5:00 PM',
          ) +
          '<br>' +
          mv(
            'Franciscan Capuchin Friars',
            'Pastoral leadership, liturgical celebrations in Ge’ez, confessions and retreats.',
            'Franciscan evangelical charism',
            'Liturgy of the Hours daily 6:15 AM, Confessions Sat 3:00 PM',
          ) +
          '<br>' +
          mv(
            'Daughters of Saint Anne',
            'Catechism for First Communion and Confirmation, and liturgical vestments.',
            'Education and liturgy',
            'Sunday catechism 9:00 AM',
          ) +
          '</div></div>',
      ) +
      sec(
        ph2('Part two', 'Parish and lay movements', 'Apostolic mission') +
          '<div class="ph b" style="aspect-ratio:21/6;margin-bottom:1.5rem">Active apostles in daily life</div><div class="grid">' +
          mv(
            'Catholic Youth Movement',
            'University students and young professionals: weekly Gospel reflection, praise and outreach.',
            'CYM',
            'Saturdays 4:00 PM, Youth Center',
            'Join movement',
          ) +
          mv(
            'Men’s Fellowship (St. Joseph)',
            'Spiritual brotherhood, parish maintenance and seasonal retreats for fathers.',
            'Men',
            '1st and 3rd Sundays 11:30 AM',
            'Join movement',
          ) +
          mv(
            'Women’s Association (St. Anne)',
            'Altar linens, flowers, charitable food baskets and feast hospitality.',
            'Women',
            'Every Sunday 10:30 AM',
            'Join movement',
          ) +
          mv(
            'Focolare',
            'Living the Word of Life and bridging relationships across cultures.',
            'Universal brotherhood',
            'Monthly 2nd Saturday 3:00 PM',
            'Join movement',
          ) +
          '</div>',
        'alt-bg',
      ) +
      sec(
        ph2('Part three', 'Spiritual and prayer groups', 'Perpetual intercession') +
          '<div class="split" style="align-items:start"><div class="pg">' +
          mv(
            'Kidane Meheret Devotional Group',
            'Chant, monthly feast day procession and family intercession.',
            'Marian fellowship',
            '16th of each month, Thursdays 5:30 PM',
            'Inquire',
          ) +
          mv(
            'Legion of Mary',
            'Weekly meetings and visits to families and hospital patients.',
            'Apostolic rosary',
            'Sundays 9:00 AM',
            'Inquire',
          ) +
          mv(
            'Charismatic Renewal Group',
            'Praise, Bible study and seasonal Life in the Spirit seminars.',
            'Praise and intercession',
            'Fridays 6:00 PM',
            'Inquire',
          ) +
          mv(
            'Sacred Heart Fraternity',
            'Reparation and Eucharistic adoration, with a First Friday vigil.',
            'Eucharistic vigil',
            '1st Friday 7:00 PM to midnight',
            'Inquire',
          ) +
          '</div><div><div class="ph c" style="aspect-ratio:4/3">In quiet and in trust shall be your strength before the altar of the Lord.</div><br><p class="verse">“Where two or three are gathered in my name, there am I among them.” Matthew 18:20</p></div></div>',
      ) +
      cta(
        'Discover your spiritual home',
        'Whether you feel called to contemplative prayer, fraternal service or apostolic youth mission, there is a place for you.',
      )
    );
  },
});
function render0() {
  var k = location.hash.slice(1);
  if (!R[k]) k = 'home';
  $('#app').innerHTML = R[k]();
  document.title =
    (k == 'home' ? '' : k[0].toUpperCase() + k.slice(1) + ' | ') + 'Kebena Kidane Meheret';
  $('#nav').innerHTML =
    pages
      .map(function (p) {
        return (
          '<a href="#' +
          p[0] +
          '"' +
          (p[0] == k ? ' class="on" aria-current="page"' : '') +
          '>' +
          p[1] +
          '</a>'
        );
      })
      .join('') +
    '<a class="give" href="#donate">Donate</a><button class="chip" id="lang" aria-label="Language">' +
    (lang == 'am' ? 'EN' : 'አማ') +
    '</button>';
  window.scrollTo(0, 0);
  var ch = $('#chips');
  if (ch)
    ch.onclick = function (e) {
      var f = e.target.dataset.f;
      if (!f) return;
      ch.querySelectorAll('.chip').forEach(function (c) {
        c.classList.toggle('on', c == e.target);
      });
      document.querySelectorAll('#tl .card').forEach(function (c) {
        c.style.display = f == 'all' || c.dataset.k == f ? '' : 'none';
      });
    };
  var fu = $('#fund');
  if (fu)
    fu.onclick = function (e) {
      if (e.target.className.indexOf('chip') < 0) return;
      fu.querySelectorAll('.chip').forEach(function (c) {
        c.classList.toggle('on', c == e.target);
      });
    };
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    b.onclick = function () {
      try {
        navigator.clipboard.writeText(b.dataset.copy);
      } catch (x) {}
      b.textContent = 'Copied';
    };
  });
  var s = $('#send');
  if (s)
    s.onclick = function (e) {
      e.preventDefault();
      var f = $('#cf');
      if (!f.checkValidity()) {
        f.reportValidity();
        return;
      }
      if (CONFIG.formEndpoint) {
        try {
          fetch(CONFIG.formEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              department: $('#d').value,
              name: $('#n').value,
              email: $('#e').value,
              message: $('#m').value,
            }),
          });
        } catch (x) {}
      }
      f.style.display = 'none';
      $('#res').innerHTML =
        '<div class="ok">Thank you, ' +
        $('#n').value.replace(/</g, '&lt;') +
        '. ' +
        (CONFIG.formEndpoint
          ? 'We have received your message and will reply soon.'
          : 'Email is not connected yet, so please call the parish office on +251 11 123 4567.') +
        '</div>';
    };
}
$('#fnav').innerHTML =
  pages
    .map(function (p) {
      return '<a href="#' + p[0] + '">' + p[1] + '</a>';
    })
    .join('') + '<a href="#donate">Donate</a>';

var lang = 'en';
try {
  lang = localStorage.getItem('lang') || 'en';
} catch (e) {}
function tr(root) {
  document.documentElement.lang = lang;
  var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT),
    n;
  while ((n = w.nextNode())) {
    var o = n.__o || (n.__o = n.nodeValue),
      t = o.trim();
    n.nodeValue = lang == 'am' && D[t] ? o.replace(t, D[t]) : TEXT[t] ? o.replace(t, TEXT[t]) : o;
  }
}
function render() {
  render0();
  var b = $('#lang');
  if (b)
    b.onclick = function () {
      lang = lang == 'am' ? 'en' : 'am';
      try {
        localStorage.setItem('lang', lang);
      } catch (e) {}
      var y = window.scrollY;
      render();
      window.scrollTo(0, y);
    };
  applyImages();
  enhance();
  tr(document.body);
}
function boot() {
  window.addEventListener('hashchange', render);
  render();
}
fetch('/api/content')
  .then(function (r) {
    return r.ok ? r.json() : null;
  })
  .then(function (c) {
    if (c) applyContent(c);
  })
  .catch(function () {})
  .then(boot);
