/* BookVault — "book pull-out" animation personality (Uniqueness pass).
   Identity: Old Library Shelf. The brass plaque drops onto the green
   wall, stat plates screw in, shelf tabs stamp down like a date
   stamp, and book cards slide in from the left with a slight
   rotation settle — as if pulled out of a shelf row.
   Safe by design:
   - No GSAP (CDN fail / offline)  -> does nothing, site works as before.
   - prefers-reduced-motion        -> does nothing.
   - Never hides content via CSS; initial states are set by GSAP only,
     with a safety timer that force-clears anything left hidden.
   - Transform/opacity only. Inputs, selects and form controls are
     never animated. Re-rendered book cards (filter/search/add) are
     left alone — only the first shelf load pulls out. */
(function () {
  "use strict";
  if (typeof window === "undefined") return;
  if (window.__gsapEnhanceDone) return;
  window.__gsapEnhanceDone = true;

  var gsap = window.gsap;
  if (!gsap) return; // CDN failed: leave the page exactly as it was.
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var hasST = typeof window.ScrollTrigger !== "undefined";
  if (hasST) gsap.registerPlugin(window.ScrollTrigger);

  var CLEAR = "transform,opacity,visibility";

  function visible(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }
  function list(sel) {
    return Array.prototype.slice.call(document.querySelectorAll(sel)).filter(visible);
  }
  /* Safety net: nothing may stay hidden if a trigger never fires. */
  function safety(els) {
    setTimeout(function () {
      els.forEach(function (el) {
        if (gsap.getProperty(el, "opacity") === 0) {
          gsap.set(el, { clearProps: CLEAR });
        }
      });
    }, 4000);
  }

  function run() {
    /* 1. Wooden topbar shelf edge drops into place */
    var topbar = document.querySelector(".topbar");
    if (topbar && visible(topbar)) {
      gsap.from(topbar, {
        y: -34, autoAlpha: 0, duration: 0.55, ease: "power3.out",
        clearProps: CLEAR
      });
    }

    /* 2. Hero plaque drops onto the wall and settles level */
    var hero = document.querySelector(".hero");
    if (hero && visible(hero)) {
      gsap.from(hero, {
        y: -42, rotation: -0.7, autoAlpha: 0, duration: 0.8, delay: 0.08,
        ease: "back.out(1.15)", transformOrigin: "50% 0%", clearProps: CLEAR
      });
      var bits = list(".hero .eyebrow, .hero h1, .hero .sub");
      if (bits.length) {
        gsap.from(bits, {
          y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.1, delay: 0.3,
          ease: "power3.out", clearProps: CLEAR
        });
      }
    }

    /* 3. Brass stat plates drop in one by one */
    var stats = list(".stat");
    if (stats.length) {
      gsap.from(stats, {
        y: -18, rotation: -1.6, autoAlpha: 0, duration: 0.55, stagger: 0.08,
        delay: 0.45, ease: "back.out(1.7)", transformOrigin: "50% 0%",
        clearProps: CLEAR
      });
    }

    /* 4. Shelf tabs stamp down like a library date stamp */
    var tabs = list(".shelf-tabs .tab");
    if (tabs.length) {
      var stamp = function () {
        gsap.from(tabs, {
          scale: 1.18, rotation: -4, autoAlpha: 0, duration: 0.32,
          stagger: 0.06, ease: "power4.in", clearProps: CLEAR
        });
      };
      if (hasST) {
        window.ScrollTrigger.create({
          trigger: tabs[0], start: "top 94%", once: true, onEnter: stamp
        });
      } else {
        stamp();
      }
    }

    /* 5. Signature: book cards pull out from the shelf row —
       slide in from the left, spine first, slight rotation settle. */
    var books = list(".book");
    if (books.length) {
      var pullOut = function (batch) {
        gsap.fromTo(batch,
          { x: -52, rotation: -2.4, autoAlpha: 0 },
          {
            x: 0, rotation: 0, autoAlpha: 1, duration: 0.68, stagger: 0.07,
            ease: "back.out(1.35)", transformOrigin: "0% 85%",
            overwrite: true, clearProps: CLEAR
          });
      };
      if (hasST) {
        gsap.set(books, { autoAlpha: 0 });
        window.ScrollTrigger.batch(books, {
          start: "top 94%",
          once: true,
          onEnter: pullOut
        });
        safety(books);
      } else {
        pullOut(books.slice(0, 8));
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
