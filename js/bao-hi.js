/**
 * Thiệp báo hỉ (bao-hi.html). Dùng chung dữ liệu với index.html:
 * WEDDING_EVENTS["bao-hi"], WEDDING_GUESTS, WEDDING_GIFT, WEDDING_RSVP_URL (js/events.js, js/guests/*.js).
 */
(function () {
  "use strict";

  window.__bhReady = true;

  var EVENT_ID = "bao-hi";
  var EVENT = window.WEDDING_EVENTS[EVENT_ID];
  var ROUTE = window.WEDDING_ROUTE || {};
  var GUEST = findGuest(ROUTE.code) || guestFromLink(ROUTE.code);

  /** XUNG = gọi khách, MINH = cô dâu chú rể tự xưng. Không có khách → "quý khách"/"chúng tôi". */
  var XUNG = GUEST ? GUEST.xung || "bạn" : "quý khách";
  var MINH = GUEST
    ? GUEST.minh || window.weddingSelfPronoun(XUNG)
    : "chúng tôi";

  var COUPLE = { trai: "Tuấn Điệp", gai: "Thu Thảo" };
  var COUPLE_FULL = { trai: "Đặng Tuấn Điệp", gai: "Nguyễn Thị Thu Thảo" };
  var COUPLE_ROLE = { trai: "Quý Nam", gai: "Út Nữ" };
  var FIRST = EVENT.firstSide === "gai" ? "gai" : "trai";
  var SECOND = FIRST === "gai" ? "trai" : "gai";
  var WEEKDAYS = [
    "Chủ Nhật",
    "Thứ Hai",
    "Thứ Ba",
    "Thứ Tư",
    "Thứ Năm",
    "Thứ Sáu",
    "Thứ Bảy",
  ];

  var html = document.documentElement;
  var prefersReduced =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── Tiện ích ─────────────────────────────────────────────── */
  function $(id) {
    return document.getElementById(id);
  }
  function pad(n) {
    return String(n).padStart(2, "0");
  }
  function cap(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function each(list, fn) {
    Array.prototype.forEach.call(list, fn);
  }
  function bindText(key, text) {
    each(document.querySelectorAll('[data-bind="' + key + '"]'), function (el) {
      el.textContent = text;
    });
  }
  /** Gán nhiều dòng, xuống dòng bằng <br>. Không dùng innerHTML vì có tên khách. */
  function setLines(el, lines) {
    if (!el) return;
    el.textContent = "";
    lines.forEach(function (line, i) {
      if (i) el.appendChild(document.createElement("br"));
      el.appendChild(document.createTextNode(line));
    });
  }

  function findGuest(code) {
    if (!code) return null;
    var lists = window.WEDDING_GUESTS || [];
    for (var i = 0; i < lists.length; i++) {
      var groups = lists[i].groups || [];
      for (var j = 0; j < groups.length; j++) {
        var guests = groups[j].guests || [];
        for (var k = 0; k < guests.length; k++) {
          if (String(guests[k].code).toLowerCase() === code) return guests[k];
        }
      }
    }
    return null;
  }

  /** Khách tạo nhanh ở links.html: tên + xưng hô nằm trong link (&n=…&x=…&m=…). */
  function guestFromLink(code) {
    if (!code) return null;
    var params = new URLSearchParams(location.search);
    var name = (params.get("n") || "").trim().slice(0, 80);
    if (!name) return null;
    return {
      code: code,
      name: name,
      xung: (params.get("x") || "").trim().slice(0, 30) || "bạn",
      minh: (params.get("m") || "").trim().slice(0, 30) || undefined,
    };
  }

  /** Ngày theo giờ Việt Nam, đọc thẳng từ chuỗi ISO. */
  function dateParts(iso) {
    var y = Number(iso.slice(0, 4));
    var m = Number(iso.slice(5, 7));
    var d = Number(iso.slice(8, 10));
    return {
      y: y,
      m: m,
      d: d,
      weekday: WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()],
    };
  }

  /* ── Nội dung theo sự kiện + khách ───────────────────────── */
  function applyContent() {
    bindText("name-first", COUPLE[FIRST]);
    bindText("name-second", COUPLE[SECOND]);
    bindText("full-first", COUPLE_FULL[FIRST]);
    bindText("full-second", COUPLE_FULL[SECOND]);
    bindText("role-first", COUPLE_ROLE[FIRST]);
    bindText("role-second", COUPLE_ROLE[SECOND]);
    bindText("ceremony-title", "Thông tin " + EVENT.ceremony.toLowerCase());
    bindText("invite-verb", EVENT.inviteVerb);

    var families = $("bh-families");
    var firstFamily = families && families.querySelector('[data-side="' + FIRST + '"]');
    if (firstFamily && families.firstElementChild !== firstFamily) {
      var divider = families.querySelector(".bh-families__divider");
      families.insertBefore(firstFamily, families.firstChild);
      families.insertBefore(divider, firstFamily.nextSibling);
    }

    if (EVENT.iso) {
      var p = dateParts(EVENT.iso);
      bindText("date-text", p.d + " tháng " + p.m + ", " + p.y);
      bindText("date-long", p.weekday + " · " + pad(p.d) + " · " + pad(p.m) + " · " + p.y);
      bindText("date-short", pad(p.d) + " · " + pad(p.m) + " · " + p.y);
      bindText("time", EVENT.time || "");
      bindText("weekday", p.weekday);
      bindText("day", String(p.d));
      bindText("month", "Tháng " + p.m);
      bindText("year", String(p.y));
      bindText("calendar-title", "Tháng " + p.m + " / " + p.y);
      var lunar = window.solarToLunar ? window.solarToLunar(p.d, p.m, p.y) : null;
      if (lunar) {
        bindText(
          "lunar",
          "(Tức ngày " +
            pad(lunar.day) +
            " tháng " +
            pad(lunar.month) +
            (lunar.leap ? " nhuận" : "") +
            " năm " +
            lunar.yearName +
            ")",
        );
      }
      buildCalendar($("bh-calendar-body"), p);
      var gcal = $("bh-gcal");
      if (gcal) gcal.href = calendarUrl();
    }

    var venue = EVENT.venue;
    if (venue) {
      bindText("venue-name", venue.name);
      bindText("venue-address", venue.address);
      var q = encodeURIComponent(venue.mapQuery || venue.name + ", " + venue.address);
      var link = $("bh-map-link");
      if (link) link.href = "https://www.google.com/maps/search/?api=1&query=" + q;
      lazyMap("https://www.google.com/maps?q=" + q + "&output=embed");
    }

    // Lời theo xưng hô của khách
    var name = GUEST ? GUEST.name : "Quý khách";
    bindText("guest-name", name);
    bindText("Xung", cap(XUNG));
    setLines(document.querySelector('[data-bind="invite-message"]'), [
      "Cảm ơn " + XUNG + " đã luôn đồng hành cùng " + MINH + ".",
      "Mong được đón " + XUNG + " trong ngày vui này.",
    ]);
    setLines(document.querySelector('[data-bind="gift-lead"]'), [
      "Sự hiện diện của " + XUNG + " là món quà quý giá nhất với " + MINH + ".",
      "Nếu muốn gửi thêm chút tấm lòng, " + MINH + " xin trân trọng nhận.",
    ]);
    bindText("rsvp-kicker", "Hẹn gặp " + XUNG + " trong ngày vui");
    bindText("footer-text", "Trân trọng cảm ơn · Hẹn gặp " + XUNG + " trong ngày vui");
    var nameInput = $("bh-name");
    if (nameInput) {
      nameInput.placeholder = "Nhập tên của " + XUNG;
      if (GUEST && !nameInput.value) nameInput.value = GUEST.name;
    }
    var guestInput = $("bh-rsvp-guest");
    if (guestInput && GUEST) guestInput.value = GUEST.code;

    var title = COUPLE[FIRST] + " & " + COUPLE[SECOND] + " · Báo hỉ";
    document.title = GUEST ? title + " · Gửi " + name : title;
  }

  function buildCalendar(tbody, p) {
    if (!tbody) return;
    tbody.textContent = "";
    // Tuần bắt đầu từ Thứ Hai.
    var lead = (new Date(Date.UTC(p.y, p.m - 1, 1)).getUTCDay() + 6) % 7;
    var days = new Date(Date.UTC(p.y, p.m, 0)).getUTCDate();
    var row = null;
    for (var cell = 0; cell < lead + days || cell % 7; cell++) {
      if (cell % 7 === 0) row = tbody.appendChild(document.createElement("tr"));
      var td = row.appendChild(document.createElement("td"));
      var day = cell - lead + 1;
      if (day < 1 || day > days) continue;
      if (day === p.d) {
        td.className = "is-marked";
        td.appendChild(document.createElement("span")).textContent = day;
      } else {
        td.textContent = day;
      }
    }
  }

  /** Link "Thêm vào lịch" (Google Calendar), tiệc kéo dài 4 tiếng. */
  function calendarUrl() {
    var start = new Date(EVENT.iso);
    var end = new Date(start.getTime() + 4 * 3600 * 1000);
    function fmt(d) {
      return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    }
    var venue = EVENT.venue;
    return (
      "https://calendar.google.com/calendar/render?action=TEMPLATE" +
      "&text=" +
      encodeURIComponent("Tiệc báo hỉ " + COUPLE[FIRST] + " & " + COUPLE[SECOND]) +
      "&dates=" +
      fmt(start) +
      "/" +
      fmt(end) +
      (venue ? "&location=" + encodeURIComponent(venue.name + ", " + venue.address) : "")
    );
  }

  /** Bản đồ chỉ tải khi khách cuộn gần tới. */
  function lazyMap(src) {
    var frame = $("bh-map");
    if (!frame) return;
    if (!("IntersectionObserver" in window)) {
      frame.src = src;
      return;
    }
    var io = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return;
        frame.src = src;
        io.disconnect();
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(frame);
  }

  /* ── Đếm ngược ───────────────────────────────────────────── */
  function initCountdown() {
    if (!EVENT.iso) return;
    var target = new Date(EVENT.iso).getTime();
    var els = {
      d: $("bh-cd-days"),
      h: $("bh-cd-hours"),
      m: $("bh-cd-mins"),
      s: $("bh-cd-secs"),
    };
    function tick() {
      var diff = target - Date.now();
      if (diff <= 0) {
        $("bh-countdown-grid").hidden = true;
        $("bh-countdown-done").hidden = false;
        return false;
      }
      var s = Math.floor(diff / 1000);
      els.d.textContent = pad(Math.floor(s / 86400));
      els.h.textContent = pad(Math.floor((s % 86400) / 3600));
      els.m.textContent = pad(Math.floor((s % 3600) / 60));
      els.s.textContent = pad(s % 60);
      return true;
    }
    if (tick()) {
      var timer = setInterval(function () {
        if (!tick()) clearInterval(timer);
      }, 1000);
    }
  }

  /* ── Quà mừng: QR VietQR, nội dung chuyển khoản kèm tên khách ── */
  function toAscii(s) {
    return String(s)
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .replace(/[^A-Za-z0-9 ]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function copyText(text, btn) {
    function done() {
      var old = btn.textContent;
      btn.textContent = "Đã sao chép";
      btn.classList.add("is-done");
      setTimeout(function () {
        btn.textContent = old;
        btn.classList.remove("is-done");
      }, 1400);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        done();
      } catch (err) {
        /* khách vẫn đọc được STK trên màn hình */
      }
      ta.remove();
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  function renderGift() {
    var grid = $("bh-gift-grid");
    if (!grid) return;
    var gift = window.WEDDING_GIFT || {};
    var note = toAscii((GUEST ? GUEST.name + " " : "") + "mung cuoi Diep Thao");
    var firstCard = grid.querySelector('[data-side="' + FIRST + '"]');
    if (firstCard) grid.insertBefore(firstCard, grid.firstChild);

    each(grid.querySelectorAll(".bh-gift__card"), function (card) {
      var info = gift[card.getAttribute("data-side")];
      var qr = card.querySelector(".bh-gift__qr");
      qr.hidden = !info;
      card.querySelector(".bh-gift__info").hidden = !info;
      card.querySelector(".bh-gift__pending").hidden = !!info;
      if (!info) return;
      var url =
        "https://img.vietqr.io/image/" +
        encodeURIComponent(info.bankId) +
        "-" +
        encodeURIComponent(info.account) +
        "-compact.png?accountName=" +
        encodeURIComponent(info.holder) +
        "&addInfo=" +
        encodeURIComponent(note);
      qr.href = url;
      qr.querySelector("img").src = url;
      card.querySelector(".bh-gift__bank").textContent = info.bankName;
      card.querySelector(".bh-gift__account").textContent = info.account;
      card.querySelector(".bh-gift__holder").textContent = info.holder;
      var btn = card.querySelector(".bh-gift__copy");
      btn.addEventListener("click", function () {
        copyText(info.account, btn);
      });
    });
  }

  /* ── Nhạc nền ────────────────────────────────────────────── */
  var audio = $("bh-music");
  var musicBtn = $("bh-music-toggle");

  function setMusicUi(playing) {
    if (!musicBtn) return;
    musicBtn.classList.toggle("is-playing", playing);
    musicBtn.setAttribute("aria-pressed", playing ? "true" : "false");
    musicBtn.setAttribute("aria-label", playing ? "Tắt nhạc nền" : "Bật nhạc nền");
  }

  function playMusic() {
    if (!audio) return;
    audio.volume = 0.6;
    var pr = audio.play();
    if (pr && typeof pr.then === "function") pr.catch(function () {});
  }

  if (audio && musicBtn) {
    audio.addEventListener("play", function () {
      setMusicUi(true);
    });
    audio.addEventListener("pause", function () {
      setMusicUi(false);
    });
    musicBtn.addEventListener("click", function () {
      if (audio.paused) playMusic();
      else audio.pause();
    });
  }

  /* ── Màn bìa + hiệu ứng mở đầu Hero ──────────────────────── */
  function startIntro() {
    if (html.classList.contains("bh-play")) return;
    html.classList.add("bh-play");
  }

  function spawnHearts(box) {
    if (!box || prefersReduced) return;
    var colors = ["#7a1f26", "#a8323b", "#c9a24a", "#ece4d8"];
    var count = window.innerWidth < 480 ? 14 : 22;
    for (var i = 0; i < count; i++) {
      var h = document.createElement("span");
      h.className = "bh-heart";
      h.textContent = "♥";
      var dur = 10 + Math.random() * 9;
      h.style.setProperty("--x", (Math.random() * 100).toFixed(1) + "%");
      h.style.setProperty("--s", (0.55 + Math.random() * 0.75).toFixed(2) + "rem");
      h.style.setProperty("--c", colors[i % colors.length]);
      h.style.setProperty("--o", (0.35 + Math.random() * 0.45).toFixed(2));
      h.style.setProperty("--sway", (Math.random() * 60 - 30).toFixed(0) + "px");
      h.style.setProperty("--dur", dur.toFixed(1) + "s");
      h.style.setProperty("--delay", (-Math.random() * dur).toFixed(1) + "s");
      box.appendChild(h);
    }
  }

  function initGate() {
    var gate = $("bh-gate");
    var openBtn = $("bh-gate-open");
    if (!gate || !gate.open) {
      startIntro();
      return;
    }
    spawnHearts($("bh-gate-hearts"));
    var opening = false;

    function finish() {
      if (gate.open) gate.close();
      html.classList.remove("bh-lock", "bh-gated");
      gate.parentNode.removeChild(gate);
      document.dispatchEvent(new CustomEvent("bh:opened"));
    }

    function openGate() {
      if (opening) return;
      opening = true;
      playMusic();
      try {
        sessionStorage.setItem("bhGateSeen:" + (ROUTE.code || ""), "1");
      } catch (err) {}
      if (prefersReduced) {
        gate.classList.add("is-leaving");
        startIntro();
        setTimeout(finish, 320);
        return;
      }
      gate.classList.add("is-opening");
      // Thẻ nhấc lên + hoa bay ra, rồi cả màn bìa mờ dần để lộ Hero đang chạy hiệu ứng.
      setTimeout(function () {
        gate.classList.add("is-leaving");
        startIntro();
      }, 620);
      setTimeout(finish, 1550);
    }

    openBtn.addEventListener("click", openGate);
    gate.addEventListener("cancel", function (e) {
      e.preventDefault();
      openGate();
    });
  }

  /* ── Hiện dần khi cuộn tới ───────────────────────────────── */
  function initReveal() {
    var els = document.querySelectorAll("[data-reveal]");
    if (prefersReduced || !("IntersectionObserver" in window)) {
      each(els, function (el) {
        el.classList.add("is-in");
      });
      each(document.querySelectorAll(".bh-deco"), function (el) {
        el.classList.add("is-in");
      });
      return;
    }
    // Hoa của một mục hiện theo phần tử đầu tiên của mục đó (card / tiêu đề), không tự hiện trước.
    function revealDecos(target) {
      var sec = target.closest ? target.closest("section") : null;
      if (!sec) return;
      each(sec.querySelectorAll(".bh-deco"), function (el) {
        el.classList.add("is-in");
      });
    }
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealDecos(entry.target);
          io.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    each(els, function (el) {
      io.observe(el);
    });
  }

  /* ── Hoa trôi chậm hơn nội dung khi cuộn (parallax nhẹ, tối đa 40px) ── */
  function initParallax() {
    var decos = document.querySelectorAll("[data-parallax]");
    if (prefersReduced || !decos.length) return;
    var ticking = false;
    function update() {
      ticking = false;
      var mid = window.innerHeight / 2;
      each(decos, function (el) {
        // Đo theo khối cha (không bị transform) để tránh vòng lặp đo đạc.
        var r = el.parentNode.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        var f = Number(el.getAttribute("data-parallax")) || 0.14;
        var y = -(r.top + r.height / 2 - mid) * f;
        y = Math.max(-40, Math.min(40, y));
        el.style.transform = "translate3d(0," + y.toFixed(1) + "px,0)";
      });
    }
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(update);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  /* ── Album vòng quay 3D ──────────────────────────────────── */
  var coverflow = null;

  function initCoverflow() {
    var root = $("bh-cf");
    var stage = $("bh-cf-stage");
    if (!root || !stage) return;
    var slides = Array.prototype.slice.call(stage.querySelectorAll(".bh-cf__slide"));
    var n = slides.length;
    if (!n) return;
    var countEl = $("bh-cf-count");
    var captionEl = $("bh-cf-caption");
    var active = 0;
    var AUTOPLAY_MS = 3800;
    var HOLD_MS = 7000;
    var holdUntil = 0;
    var inView = false;
    var hovering = false;
    var dragging = false;
    var suppressClick = false;
    var startX = 0;
    var startY = 0;

    function offsetOf(i) {
      var d = (((i - active) % n) + n) % n;
      if (d > n / 2) d -= n;
      return d;
    }

    function loadSlide(s) {
      var img = s.querySelector("img");
      var src = img.getAttribute("data-src");
      if (src) {
        img.src = src;
        img.removeAttribute("data-src");
      }
    }

    function layout() {
      slides.forEach(function (s, i) {
        var d = offsetOf(i);
        var a = Math.abs(d);
        var scale = a === 0 ? 1 : a === 1 ? 0.85 : 0.7;
        var op = a === 0 ? 1 : a === 1 ? 0.75 : a === 2 ? 0.5 : a === 3 ? 0.3 : 0;
        s.style.transform =
          "translate(-50%, -50%) translateX(" +
          60 * d +
          "%) translateZ(" +
          -150 * a +
          "px) rotateY(" +
          45 * d +
          "deg) scale(" +
          scale +
          ")";
        s.style.opacity = op;
        s.style.zIndex = String(100 - a);
        s.style.visibility = a > 3 ? "hidden" : "visible";
        // Chỉ tải ảnh đang thấy và ảnh kế tiếp, album nhiều ảnh vẫn nhẹ
        if (a <= 4) loadSlide(s);
        s.tabIndex = a === 0 ? 0 : -1;
        s.setAttribute("aria-hidden", a === 0 ? "false" : "true");
        var label = s.querySelector("img").alt;
        s.setAttribute(
          "aria-label",
          a === 0 ? 'Xem ảnh "' + label + '" toàn màn hình' : label,
        );
      });
      if (countEl) countEl.textContent = active + 1 + " / " + n;
      if (captionEl) {
        var text = slides[active].querySelector("img").alt;
        if (prefersReduced) {
          captionEl.textContent = text;
        } else if (captionEl.textContent !== text) {
          captionEl.classList.add("is-swapping");
          setTimeout(function () {
            captionEl.textContent = text;
            captionEl.classList.remove("is-swapping");
          }, 260);
        }
      }
    }

    function go(i) {
      active = ((i % n) + n) % n;
      layout();
    }

    function hold() {
      holdUntil = Date.now() + HOLD_MS;
    }

    function canAutoplay() {
      return (
        !prefersReduced &&
        inView &&
        !hovering &&
        !dragging &&
        !document.hidden &&
        !document.querySelector(".pswp") &&
        Date.now() >= holdUntil
      );
    }

    (function loop() {
      setTimeout(function () {
        if (canAutoplay()) go(active + 1);
        loop();
      }, AUTOPLAY_MS);
    })();

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        function (entries) {
          inView = entries[0].isIntersecting;
        },
        { threshold: 0.35 },
      ).observe(stage);
    } else {
      inView = true;
    }

    root.querySelector(".bh-cf__nav--prev").addEventListener("click", function () {
      hold();
      go(active - 1);
    });
    root.querySelector(".bh-cf__nav--next").addEventListener("click", function () {
      hold();
      go(active + 1);
    });

    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") {
        hold();
        go(active - 1);
        e.preventDefault();
      } else if (e.key === "ArrowRight") {
        hold();
        go(active + 1);
        e.preventDefault();
      }
    });

    // Rê chuột (máy tính) thì dừng tự chạy
    stage.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse") hovering = true;
    });
    stage.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") hovering = false;
    });

    // Vuốt ngang để đổi ảnh, vuốt dọc vẫn cuộn trang (touch-action: pan-y)
    stage.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true;
      suppressClick = false;
      startX = e.clientX;
      startY = e.clientY;
    });
    window.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      if (Math.abs(e.clientX - startX) > 10) suppressClick = true;
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        hold();
        go(active + (dx < 0 ? 1 : -1));
      }
    }
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", function () {
      dragging = false;
    });

    slides.forEach(function (s, i) {
      s.addEventListener("click", function () {
        if (suppressClick) {
          suppressClick = false;
          return;
        }
        hold();
        if (i === active) openViewer(i);
        else go(i);
      });
    });

    layout();
    coverflow = {
      slides: slides,
      go: go,
      hold: hold,
    };
  }

  /* ── Xem ảnh toàn màn hình (PhotoSwipe) ──────────────────── */
  var ICON_CHEVRON =
    '<svg class="pswp__icn" viewBox="0 0 32 32" aria-hidden="true">' +
    '<path d="M19.5 7.5 11 16l8.5 8.5"/></svg>';
  var ICON_CLOSE =
    '<svg class="pswp__icn" viewBox="0 0 32 32" aria-hidden="true">' +
    '<path d="M9.5 9.5l13 13M22.5 9.5l-13 13"/></svg>';
  var viewer = null;

  var THUMB_H = 180;

  function viewerSlides() {
    return coverflow.slides.map(function (s) {
      var img = s.querySelector("img");
      var thumb = s.getAttribute("data-thumb") || "";
      // Ảnh trên vòng quay đã tải thì làm ảnh chờ, chưa thì dùng ảnh nhỏ của dải
      var loaded = img.complete && img.naturalWidth > 0;
      return {
        src: s.getAttribute("data-full"),
        srcset: s.getAttribute("data-srcset") || undefined,
        msrc: loaded ? img.currentSrc || img.src : thumb,
        width: Number(s.getAttribute("data-w")),
        height: Number(s.getAttribute("data-h")),
        thumb: thumb,
        thumbW: Math.round(
          (THUMB_H * Number(img.getAttribute("width"))) / Number(img.getAttribute("height")),
        ),
        alt: img.alt,
        element: img,
        thumbCropped: true,
        title: img.alt,
        desc: s.getAttribute("data-desc") || "",
      };
    });
  }

  function registerCaption() {
    viewer.pswp.ui.registerElement({
      name: "caption",
      order: 9,
      isButton: false,
      appendTo: "root",
      onInit: function (el, pswp) {
        el.classList.add("pswp__hide-on-close");
        el.setAttribute("aria-live", "polite");
        var title = el.appendChild(document.createElement("p"));
        title.className = "pswp__caption-title";
        var desc = el.appendChild(document.createElement("p"));
        desc.className = "pswp__caption-desc";
        pswp.on("change", function () {
          var data = pswp.currSlide.data;
          title.textContent = data.title || "";
          desc.textContent = data.desc || "";
          desc.hidden = !data.desc;
        });
      },
    });
  }

  function registerThumbs() {
    viewer.pswp.ui.registerElement({
      name: "thumbs",
      order: 10,
      isButton: false,
      appendTo: "root",
      onInit: function (el, pswp) {
        el.classList.add("pswp__hide-on-close");
        el.setAttribute("role", "group");
        el.setAttribute("aria-label", "Danh sách ảnh");
        var buttons = [];
        var current = -1;
        var total = pswp.getNumItems();
        for (var i = 0; i < total; i++) {
          var data = pswp.getItemData(i);
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "pswp__thumb";
          btn.setAttribute("aria-label", "Ảnh " + (i + 1) + ": " + (data.alt || ""));
          var img = btn.appendChild(document.createElement("img"));
          img.alt = "";
          img.width = data.thumbW || 120;
          img.height = THUMB_H;
          img.loading = "lazy";
          img.decoding = "async";
          img.src = data.thumb || data.msrc || "";
          btn.addEventListener(
            "click",
            (function (idx) {
              return function () {
                pswp.goTo(idx);
              };
            })(i),
          );
          el.appendChild(btn);
          buttons.push(btn);
        }
        // Lăn chuột dọc trên dải thì cuộn ngang dải, không phóng to ảnh
        el.addEventListener(
          "wheel",
          function (e) {
            e.stopPropagation();
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              el.scrollLeft += e.deltaY;
              e.preventDefault();
            }
          },
          { passive: false },
        );
        function update(smooth) {
          var idx = pswp.currIndex;
          if (idx === current || !buttons[idx]) return;
          if (buttons[current]) {
            buttons[current].classList.remove("is-active");
            buttons[current].removeAttribute("aria-current");
          }
          current = idx;
          var btn = buttons[idx];
          btn.classList.add("is-active");
          btn.setAttribute("aria-current", "true");
          var left = btn.offsetLeft - (el.clientWidth - btn.offsetWidth) / 2;
          if (smooth && !prefersReduced && el.scrollTo) {
            el.scrollTo({ left: left, behavior: "smooth" });
          } else {
            el.scrollLeft = left;
          }
        }
        pswp.on("change", function () {
          update(true);
        });
        update(false);
        requestAnimationFrame(function () {
          if (buttons[current]) {
            el.scrollLeft =
              buttons[current].offsetLeft - (el.clientWidth - buttons[current].offsetWidth) / 2;
          }
        });
      },
    });
  }

  function openViewer(index) {
    if (!coverflow) return;
    if (!window.PhotoSwipeLightbox || !window.PhotoSwipe) {
      window.open(coverflow.slides[index].getAttribute("data-full"), "_blank", "noopener");
      return;
    }
    if (!viewer) {
      viewer = new window.PhotoSwipeLightbox({
        pswpModule: window.PhotoSwipe,
        mainClass: "pswp--wedding",
        bgOpacity: 1,
        showHideAnimationType: prefersReduced ? "fade" : "zoom",
        showAnimationDuration: 380,
        hideAnimationDuration: 320,
        easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        // Chừa chỗ cho dải ảnh nhỏ ở dưới
        paddingFn: function (viewport) {
          if (viewport.x < 768) return { top: 0, bottom: 68, left: 0, right: 0 };
          var side = viewport.x >= 1200 ? 104 : 72;
          return { top: 64, bottom: 180, left: side, right: side };
        },
        arrowPrevSVG: ICON_CHEVRON,
        arrowNextSVG: ICON_CHEVRON,
        closeSVG: ICON_CLOSE,
        closeTitle: "Đóng",
        zoomTitle: "Phóng to",
        arrowPrevTitle: "Ảnh trước",
        arrowNextTitle: "Ảnh sau",
        indexIndicatorSep: " / ",
        errorMsg: "Không tải được ảnh",
      });
      viewer.on("uiRegister", registerCaption);
      viewer.on("uiRegister", registerThumbs);
      // Đóng xem ảnh: vòng quay dừng ở đúng ảnh vừa xem
      viewer.on("close", function () {
        var idx = viewer.pswp ? viewer.pswp.currIndex : null;
        if (idx !== null) {
          coverflow.hold();
          coverflow.go(idx);
        }
      });
      viewer.init();
    }
    viewer.options.dataSource = viewerSlides();
    viewer.loadAndOpen(index);
  }

  /* ── Form xác nhận tham dự ───────────────────────────────── */
  function initRsvp() {
    var modal = $("bh-rsvp");
    var form = $("bh-rsvp-form");
    var status = $("bh-form-status");
    if (!modal || !form) return;
    var rsvpUrl = window.WEDDING_RSVP_URL || "";
    var submitBtn = form.querySelector('button[type="submit"]');

    function openModal() {
      if (typeof modal.showModal === "function") modal.showModal();
      else modal.setAttribute("open", "");
    }
    function closeModal() {
      if (typeof modal.close === "function") modal.close();
      else modal.removeAttribute("open");
    }
    each(document.querySelectorAll("[data-open-rsvp]"), function (btn) {
      btn.addEventListener("click", openModal);
    });
    each(modal.querySelectorAll("[data-close-rsvp]"), function (btn) {
      btn.addEventListener("click", closeModal);
    });
    // Chạm ra ngoài khung form thì đóng
    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeModal();
    });

    function setStatus(text) {
      if (status) status.textContent = text;
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!rsvpUrl) {
        setStatus("Chưa mở nhận xác nhận, " + XUNG + " vui lòng thử lại sau nhé.");
        return;
      }
      if (typeof window.fetch !== "function") {
        setStatus("Trình duyệt chưa hỗ trợ gửi, " + XUNG + " nhắn trực tiếp cho " + MINH + " nhé.");
        return;
      }
      var data = new FormData(form);
      var attending = data.get("attending") === "yes";
      if (submitBtn) submitBtn.disabled = true;
      setStatus("Đang gửi…");
      fetch(rsvpUrl, { method: "POST", body: new URLSearchParams(data) })
        .then(function (res) {
          return res.json();
        })
        .then(function (result) {
          if (!result || !result.ok) throw new Error("rsvp failed");
          setStatus(
            attending
              ? "Cảm ơn " + XUNG + "! " + cap(MINH) + " đã nhận được xác nhận, hẹn gặp " + XUNG + " nhé."
              : "Cảm ơn " +
                  XUNG +
                  " đã gửi lời chúc! " +
                  cap(MINH) +
                  " trân trọng tấm lòng của " +
                  XUNG +
                  " và mong sớm được gặp " +
                  XUNG +
                  " nhé.",
          );
          if (submitBtn) submitBtn.textContent = "Gửi lại";
        })
        .catch(function () {
          setStatus("Gửi chưa được, " + XUNG + " thử lại giúp " + MINH + " nhé.");
        })
        .then(function () {
          if (submitBtn) submitBtn.disabled = false;
        });
    });
  }

  /* ── Tự cuộn trang ───────────────────────────────────────────
     Sau khi mở thiệp, trang tự trôi xuống chậm. Khách chạm, vuốt, lăn chuột
     hay bấm phím là dừng hẳn (không có nút bật lại). Tạm dừng khi đang mở form
     xác nhận, xem ảnh hoặc chuyển tab; tự tắt ở cuối trang. */
  function initAutoScroll() {
    var SPEED = window.innerWidth < 768 ? 40 : 48; // px mỗi giây
    var running = false;
    var raf = 0;
    var startTimer = 0;
    var pos = 0;
    var lastSet = -1;
    var lastTime = 0;

    function maxScroll() {
      var el = document.scrollingElement || html;
      return el.scrollHeight - window.innerHeight;
    }

    function blocked() {
      var rsvp = $("bh-rsvp");
      return document.hidden || (rsvp && rsvp.open) || !!document.querySelector(".pswp");
    }

    function frame(now) {
      raf = 0;
      if (!running) return;
      var dt = lastTime ? Math.min(now - lastTime, 250) : 0;
      lastTime = now;
      if (!blocked()) {
        var y = window.scrollY || window.pageYOffset;
        // Khách tự kéo thanh cuộn hoặc nhảy tới mục khác: theo vị trí mới và dừng.
        if (lastSet >= 0 && Math.abs(y - lastSet) > 4) {
          stop();
          return;
        }
        pos += (SPEED * dt) / 1000;
        var max = maxScroll();
        if (pos >= max - 1) {
          window.scrollTo(0, max);
          stop();
          return;
        }
        window.scrollTo(0, pos);
        lastSet = window.scrollY || window.pageYOffset;
      } else {
        lastTime = 0;
      }
      raf = requestAnimationFrame(frame);
    }

    function start() {
      clearTimeout(startTimer);
      if (running) return;
      var y = window.scrollY || window.pageYOffset;
      if (y >= maxScroll() - 2) return;
      running = true;
      pos = y;
      lastSet = -1;
      lastTime = 0;
      // scroll-behavior: smooth của trang làm từng bước cuộn bị trễ, tắt tạm khi tự cuộn.
      html.style.scrollBehavior = "auto";
      if (!raf) raf = requestAnimationFrame(frame);
    }

    function stop() {
      clearTimeout(startTimer);
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      html.style.scrollBehavior = "";
    }

    function schedule(delay) {
      if (prefersReduced) return;
      clearTimeout(startTimer);
      startTimer = setTimeout(start, delay);
    }

    function onUser() {
      if (running || startTimer) stop();
    }

    var opts = { passive: true };
    ["wheel", "touchstart", "pointerdown", "keydown"].forEach(function (type) {
      window.addEventListener(type, onUser, opts);
    });

    // Màn bìa còn mở: chờ khách bấm "Mở thiệp", để Hero chạy xong hiệu ứng rồi mới cuộn.
    var gate = $("bh-gate");
    if (gate && gate.open) {
      document.addEventListener("bh:opened", function () {
        schedule(1600);
      });
    } else if ((window.scrollY || window.pageYOffset) < 40) {
      schedule(3200);
    }
  }

  applyContent();
  renderGift();
  initCountdown();
  initGate();
  initReveal();
  initParallax();
  initCoverflow();
  initRsvp();
  initAutoScroll();
})();
