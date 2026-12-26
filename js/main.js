/* Renders the profile from js/data.js and wires up the interactive parts. */
(function () {
  "use strict";
  var P = window.PROFILE;
  if (!P) return;

  // ---------- helpers ----------
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k.indexOf("on") === 0) n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function icon(name) { return el("i", { class: "bi " + name, "aria-hidden": "true" }); }
  function $(sel) { return document.querySelector(sel); }
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var projectIds = Object.keys(P.projects);
  var categoryLabel = {};
  P.categories.forEach(function (c) { categoryLabel[c.id] = c.label; });

  // ---------- basic text ----------
  document.querySelectorAll("[data-bind]").forEach(function (n) { n.textContent = P[n.getAttribute("data-bind")] || ""; });
  $("#year").textContent = new Date().getFullYear();
  if (P.heroBackground) {
    $("#top").setAttribute("data-bg", P.heroBackground);
    document.body.setAttribute("data-bg", P.heroBackground);
  }

  // ---------- network background ----------
  (function network() {
    var canvas = $("#netCanvas");
    if (!canvas || P.heroBackground !== "network" || !canvas.getContext) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var hero = $("#top"), pts = [], w = 0, h = 0, dpr = 1, mouse = null, running = true, frame = null;
    var LINK = 140;
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = hero.clientWidth; h = hero.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(90, Math.round(w * h / 15000));
      while (pts.length < n) pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35 });
      pts.length = n;
    }
    // Colors come from the CSS variables, so the points follow the light or dark theme
    var col = {};
    function readColors() {
      var cs = getComputedStyle(hero);
      col.line = cs.getPropertyValue("--net-line").trim() || "15, 118, 110";
      col.pointer = cs.getPropertyValue("--net-pointer").trim() || "37, 99, 235";
      col.dot = cs.getPropertyValue("--net-dot").trim() || "rgba(15, 118, 110, .55)";
      col.lineAlpha = document.documentElement.getAttribute("data-bs-theme") === "dark" ? 0.28 : 0.22;
    }
    readColors();
    new MutationObserver(function () { readColors(); start(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-bs-theme"] });
    function draw() {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i];
        if (!reduceMotion) {
          a.x += a.vx; a.y += a.vy;
          if (a.x < 0 || a.x > w) a.vx *= -1;
          if (a.y < 0 || a.y > h) a.vy *= -1;
        }
        for (var j = i + 1; j < pts.length; j++) {
          var b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
          if (d < LINK) {
            ctx.strokeStyle = "rgba(" + col.line + "," + (col.lineAlpha * (1 - d / LINK)).toFixed(3) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        if (mouse) {
          var mx = a.x - mouse.x, my = a.y - mouse.y, md = Math.sqrt(mx * mx + my * my);
          if (md < LINK * 1.3) {
            ctx.strokeStyle = "rgba(" + col.pointer + "," + (0.5 * (1 - md / (LINK * 1.3))).toFixed(3) + ")";
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
          }
        }
        ctx.fillStyle = col.dot;
        ctx.beginPath(); ctx.arc(a.x, a.y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      if (running && !reduceMotion) frame = requestAnimationFrame(draw);
    }
    function start() { if (frame) cancelAnimationFrame(frame); frame = requestAnimationFrame(draw); }
    hero.addEventListener("mousemove", function (e) {
      var r = hero.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (reduceMotion) start();
    });
    hero.addEventListener("mouseleave", function () { mouse = null; if (reduceMotion) start(); });
    window.addEventListener("resize", function () { size(); start(); });
    // Pause the animation while the header is scrolled out of view
    if ("IntersectionObserver" in window) {
      var heroObserver = new IntersectionObserver(function (en) {
        running = en[0].isIntersecting;
        if (running) start();
      });
      heroObserver.observe(hero);
    }
    size(); start();
  })();

  // ---------- typed focus line ----------
  (function typed() {
    var target = $("#typed"), words = P.focus || [], w = 0, i = 0, deleting = false;
    if (!target || !words.length) return;
    if (reduceMotion) { target.textContent = words.join(", "); return; }
    (function tick() {
      var word = words[w];
      i += deleting ? -1 : 1;
      target.textContent = word.slice(0, i);
      var delay = deleting ? 35 : 70;
      if (!deleting && i === word.length) { deleting = true; delay = 1800; }
      else if (deleting && i === 0) { deleting = false; w = (w + 1) % words.length; delay = 350; }
      setTimeout(tick, delay);
    })();
  })();

  // ---------- highlights ----------
  var hl = $("#highlights");
  P.highlights.forEach(function (h, idx) {
    hl.appendChild(el("div", { class: "col-md-6 col-lg-4 reveal", style: "transition-delay:" + (idx * 60) + "ms" }, [
      el("div", { class: "feature-card" }, [
        el("span", { class: "icon-bubble" }, [icon(h.icon)]),
        el("h3", { class: "h5 fw-bold", text: h.title }),
        el("p", { class: "text-body-secondary mb-0", text: h.text })
      ])
    ]));
  });

  // ---------- project dialog ----------
  var modalEl = $("#projectModal");
  var modal = new bootstrap.Modal(modalEl);
  function openProject(id) {
    var p = P.projects[id];
    if (!p) return;
    $("#projectModalTitle").textContent = p.title;
    $("#projectModalMeta").textContent = [p.client ? "Client: " + p.client : null, p.company].filter(Boolean).join(" · ");
    var body = $("#projectModalBody");
    body.textContent = "";
    var tags = el("div", { class: "mb-3" });
    p.tags.forEach(function (t) { tags.appendChild(el("span", { class: "tag", text: t })); });
    body.appendChild(tags);
    if (p.intro) body.appendChild(el("p", { text: p.intro }));
    if (p.widgets) {
      var row = el("div", { class: "row g-2 mb-2" });
      p.widgets.forEach(function (w) {
        row.appendChild(el("div", { class: "col-sm-6" }, [
          el("div", { class: "border rounded-3 p-2 h-100" }, [el("div", { class: "fw-semibold", text: w.name }), el("div", { class: "small text-body-secondary", text: w.text })])
        ]));
      });
      body.appendChild(row);
    }
    if (p.points) {
      var ul = el("ul");
      p.points.forEach(function (pt) { ul.appendChild(el("li", { text: pt })); });
      body.appendChild(ul);
    }
    if (p.tech) body.appendChild(el("p", { class: "small text-body-secondary mb-0" }, [el("strong", { text: "Technologies: " }), p.tech]));
    modal.show();
  }

  // ---------- experience timeline ----------
  var tl = $("#timeline");
  P.experience.forEach(function (job, idx) {
    var bodyId = "job-" + idx;
    var open = idx === 0;
    var chips = el("div", { class: "d-flex flex-wrap gap-2" });
    job.projects.forEach(function (pid) {
      var p = P.projects[pid];
      if (!p) return;
      chips.appendChild(el("button", { type: "button", class: "project-chip", onclick: function () { openProject(pid); } }, [
        p.title, p.client ? el("span", { class: "opacity-75", text: " · " + p.client }) : null
      ]));
    });
    tl.appendChild(el("li", { class: "timeline-item reveal" + (job.current ? " current" : "") }, [
      el("div", { class: "timeline-card" }, [
        el("button", { class: "timeline-toggle d-flex justify-content-between align-items-start gap-3", type: "button",
          "data-bs-toggle": "collapse", "data-bs-target": "#" + bodyId, "aria-expanded": String(open), "aria-controls": bodyId }, [
          el("div", null, [
            el("div", { class: "small fw-semibold text-accent", text: job.period + (job.current ? " · Current" : "") }),
            el("h3", { class: "h5 fw-bold mb-0", text: job.company }),
            el("div", { class: "text-body-secondary", text: job.role + (job.location ? " · " + job.location : "") })
          ]),
          el("span", { class: "d-flex align-items-center gap-2 flex-shrink-0 mt-1" }, [
            el("span", { class: "badge rounded-pill bg-body-secondary text-body-secondary border d-none d-sm-inline", text: job.projects.length + (job.projects.length === 1 ? " project" : " projects") }),
            el("i", { class: "bi bi-chevron-down chev", "aria-hidden": "true" })
          ])
        ]),
        el("div", { id: bodyId, class: "collapse" + (open ? " show" : "") }, [
          el("div", { class: "timeline-body" }, [el("p", { class: "text-body-secondary", text: job.summary }), chips])
        ])
      ])
    ]));
  });

  // ---------- projects grid with filters ----------
  var grid = $("#projectGrid"), filtersBox = $("#projectFilters"), search = $("#projectSearch");
  var activeCat = "all";
  function haystack(p) {
    return [p.title, p.client, p.company, p.blurb, p.intro, p.tech, (p.tags || []).join(" "), (p.points || []).join(" "),
      (p.widgets || []).map(function (w) { return w.name + " " + w.text; }).join(" ")].join(" ").toLowerCase();
  }
  var cards = projectIds.map(function (id) {
    var p = P.projects[id];
    var card = el("article", { class: "project-card", tabindex: "0", role: "button", "aria-label": "Open details for " + p.title,
      onclick: function () { openProject(id); },
      onkeydown: function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openProject(id); } } }, [
      el("div", { class: "d-flex justify-content-between align-items-start gap-2 mb-2" }, [
        el("span", { class: "client", text: (p.client ? p.client + " · " : "") + p.company }),
        el("span", { class: "small text-body-secondary text-nowrap", text: categoryLabel[p.categories[0]] })
      ]),
      el("h3", { class: "h5 fw-bold", text: p.title }),
      el("p", { class: "text-body-secondary", text: p.blurb }),
      el("div", { class: "mb-3" }, p.tags.slice(0, 4).map(function (t) { return el("span", { class: "tag", text: t }); })),
      el("span", { class: "more" }, ["View details ", icon("bi-arrow-right")])
    ]);
    var col = el("div", { class: "col-md-6 col-xl-4 project-col" }, [card]);
    grid.appendChild(col);
    return { id: id, col: col, cats: p.categories, text: haystack(p) };
  });
  function applyProjectFilter() {
    var q = search.value.trim().toLowerCase(), shown = 0;
    cards.forEach(function (c) {
      var ok = (activeCat === "all" || c.cats.indexOf(activeCat) !== -1) && (!q || c.text.indexOf(q) !== -1);
      c.col.classList.toggle("d-none", !ok);
      if (ok) shown++;
    });
    $("#projectEmpty").classList.toggle("d-none", shown > 0);
  }
  [{ id: "all", label: "All" }].concat(P.categories).forEach(function (c) {
    var count = c.id === "all" ? cards.length : cards.filter(function (x) { return x.cats.indexOf(c.id) !== -1; }).length;
    var b = el("button", { type: "button", class: "btn btn-sm btn-outline-secondary filter-btn" + (c.id === "all" ? " active" : ""), "aria-pressed": String(c.id === "all"),
      onclick: function () {
        activeCat = c.id;
        filtersBox.querySelectorAll(".filter-btn").forEach(function (x) { x.classList.remove("active"); x.setAttribute("aria-pressed", "false"); });
        b.classList.add("active"); b.setAttribute("aria-pressed", "true");
        applyProjectFilter();
      } }, [c.label + " ", el("span", { class: "opacity-75", text: "(" + count + ")" })]);
    filtersBox.appendChild(b);
  });
  search.addEventListener("input", applyProjectFilter);

  // ---------- widgets ----------
  document.querySelectorAll("[data-widgets]").forEach(function (box) {
    var p = P.projects[box.getAttribute("data-widgets")];
    if (!p || !p.widgets) return;
    p.widgets.forEach(function (w, i) {
      box.appendChild(el("div", { class: "col-sm-6 col-lg-3" }, [
        el("div", { class: "widget-card" }, [
          el("div", { class: "widget-num mb-2", text: String(i + 1).padStart(2, "0") }),
          el("h3", { text: w.name }),
          el("p", { class: "small text-body-secondary mb-0", text: w.text })
        ])
      ]));
    });
  });

  // ---------- skills ----------
  var cloud = $("#skillCloud"), skillFilters = $("#skillFilters"), skillSearch = $("#skillSearch");
  var palette = ["#0f766e", "#2563eb", "#9333ea", "#d97706", "#db2777", "#0891b2"];
  var activeSkillCat = "all", badges = [];
  var usedIn = el("div", { class: "used-in mt-3 d-none", "aria-live": "polite" });
  cloud.after(usedIn);

  function skillKeys(skill) {
    return skill.split(/\s+\/\s+|\s+&\s+|,\s*/).map(function (k) {
      k = k.replace(/\b\d+(\.[\dx]+)*(\.x)?\b/gi, "").replace(/\s+/g, " ").trim();
      return k;
    }).filter(function (k) { return k.length > 1; });
  }
  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function projectsUsing(skill) {
    var keys = skillKeys(skill).map(function (k) { return new RegExp("(^|[^a-z0-9])" + escapeRe(k.toLowerCase()) + "(?![a-z0-9])", "i"); });
    return cards.filter(function (c) { return keys.some(function (re) { return re.test(c.text); }); }).map(function (c) { return c.id; });
  }
  function showUsedIn(skill, btn) {
    badges.forEach(function (b) { b.el.setAttribute("aria-pressed", "false"); });
    btn.setAttribute("aria-pressed", "true");
    var ids = projectsUsing(skill);
    usedIn.textContent = "";
    usedIn.classList.remove("d-none");
    usedIn.appendChild(el("div", { class: "small fw-semibold mb-2" }, [icon("bi-diagram-2 me-1 text-accent"), skill + ": " +
      (ids.length ? "used in " + ids.length + (ids.length === 1 ? " project" : " projects") : "part of my everyday toolkit, not tied to one project here")]));
    var row = el("div", { class: "d-flex flex-wrap gap-2" });
    ids.forEach(function (id) {
      row.appendChild(el("button", { type: "button", class: "project-chip", onclick: function () { openProject(id); } }, [P.projects[id].title]));
    });
    usedIn.appendChild(row);
  }
  P.skills.forEach(function (cat, ci) {
    cat.items.forEach(function (s) {
      var b = el("button", { type: "button", class: "skill-badge", "aria-pressed": "false", title: cat.label, onclick: function () { showUsedIn(s, b); } }, [
        el("span", { class: "cat-dot", style: "background:" + palette[ci % palette.length], "aria-hidden": "true" }), s
      ]);
      cloud.appendChild(b);
      badges.push({ el: b, cat: cat.id, text: s.toLowerCase() });
    });
  });
  function applySkillFilter() {
    var q = skillSearch.value.trim().toLowerCase();
    badges.forEach(function (b) {
      var inCat = activeSkillCat === "all" || b.cat === activeSkillCat;
      var hit = q && b.text.indexOf(q) !== -1;
      b.el.classList.toggle("d-none", !inCat);
      b.el.classList.toggle("dim", !!q && !hit);
      b.el.classList.toggle("match", !!hit);
    });
  }
  [{ id: "all", label: "All" }].concat(P.skills).forEach(function (c, ci) {
    var b = el("button", { type: "button", class: "btn btn-sm btn-outline-secondary filter-btn" + (c.id === "all" ? " active" : ""), "aria-pressed": String(c.id === "all"),
      onclick: function () {
        activeSkillCat = c.id;
        skillFilters.querySelectorAll(".filter-btn").forEach(function (x) { x.classList.remove("active"); x.setAttribute("aria-pressed", "false"); });
        b.classList.add("active"); b.setAttribute("aria-pressed", "true");
        applySkillFilter();
      } }, [
      c.id === "all" ? null : el("span", { class: "cat-dot d-inline-block rounded-circle me-1", style: "width:8px;height:8px;background:" + palette[(ci - 1) % palette.length], "aria-hidden": "true" }),
      c.label
    ]);
    skillFilters.appendChild(b);
  });
  skillSearch.addEventListener("input", applySkillFilter);

  // ---------- education & certifications ----------
  P.education.forEach(function (e) {
    $("#educationList").appendChild(el("div", { class: "edu-card reveal" }, [
      el("div", { class: "edu-year", text: e.year }),
      el("div", null, [el("div", { class: "fw-semibold", text: e.degree }), el("div", { class: "small text-body-secondary", text: e.school })])
    ]));
  });
  P.certifications.forEach(function (c) {
    $("#certList").appendChild(el("div", { class: "edu-card reveal" }, [
      el("div", { class: "edu-year" }, [icon("bi-award")]), el("div", { class: "fw-semibold", text: c })
    ]));
  });

  // ---------- contact ----------
  var emailLink = $("#emailLink");
  emailLink.href = "mailto:" + P.email;
  $("#emailText").textContent = P.email;
  if (P.phone) {
    var ph = $("#phoneLink");
    ph.href = "tel:" + P.phone.replace(/[^\d+]/g, "");
    $("#phoneText").textContent = P.phone;
    ph.classList.remove("d-none");
  }
  // Only https links are used, so a mistyped value can't turn into a script link
  function showLink(ids, url) {
    if (!/^https:\/\//i.test(url || "")) return;
    ids.forEach(function (id) { var a = $(id); a.href = url; a.classList.remove("d-none"); });
  }
  showLink(["#githubLink", "#footGithub"], P.github);
  showLink(["#linkedinLink", "#footLinkedin"], P.linkedin);
  if (P.resumeUrl) { var rb = $("#resumeBtn"); rb.href = P.resumeUrl; rb.classList.remove("d-none"); }
  var toast = new bootstrap.Toast($("#copyToast"), { delay: 2000 });
  $("#copyEmail").addEventListener("click", function () {
    var done = function () { toast.show(); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(P.email).then(done, fallback);
    else fallback();
    function fallback() {
      var t = el("textarea", { style: "position:fixed;opacity:0" }); t.value = P.email;
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* ignore */ }
      t.remove();
    }
  });

  // ---------- counters ----------
  var years = Math.floor((Date.now() - new Date(P.careerStart).getTime()) / (365.25 * 24 * 3600 * 1000));
  document.querySelectorAll(".counter").forEach(function (c) {
    var to = c.hasAttribute("data-count-years") ? years
      : c.getAttribute("data-count-from") === "experience" ? P.experience.length
      : c.getAttribute("data-count-from") === "projects" ? projectIds.length
      : parseInt(c.getAttribute("data-count-to"), 10) || 0;
    if (reduceMotion) { c.textContent = to; return; }
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var k = Math.min(1, (ts - start) / 1400);
      c.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  });

  // ---------- reveal on scroll ----------
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    reveals.forEach(function (r) { io.observe(r); });
  } else reveals.forEach(function (r) { r.classList.add("visible"); });

  // ---------- nav, theme, back to top ----------
  var nav = $("#mainNav"), toTop = $("#toTop");
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("scrolled", y > 20);
    toTop.classList.toggle("show", y > 600);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  toTop.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }); });

  var navCollapse = $("#navLinks");
  navCollapse.querySelectorAll(".nav-link").forEach(function (a) {
    a.addEventListener("click", function () {
      if (navCollapse.classList.contains("show")) bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
    });
  });

  var themeBtn = $("#themeToggle");
  function setThemeIcon() {
    var dark = document.documentElement.getAttribute("data-bs-theme") === "dark";
    themeBtn.querySelector("i").className = "bi " + (dark ? "bi-sun-fill" : "bi-moon-stars-fill");
    themeBtn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }
  themeBtn.addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-bs-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-bs-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) { /* storage blocked */ }
    setThemeIcon();
  });
  setThemeIcon();

  // Scrollspy must re-measure now that the sections are filled in.
  var spy = bootstrap.ScrollSpy.getInstance(document.body);
  if (spy) spy.refresh();

  // Open a project straight from a link such as index.html#project-earthquake
  if (location.hash.indexOf("#project-") === 0) openProject(location.hash.slice(9));
})();
