/* Evolve Church — shared site footer (v2, dynamic/modern)
   Hosted at: https://evolvechurch.github.io/revampSite/evolveFooter.js
   Injected into every page via:
     <div id="evolve-footer-mount"></div>
     <script src="evolveFooter.js?v=YYYYMMDD"></script>  (bump v= after edits)
   Edit copy/links/style ONCE here — every page picks it up automatically.

   NOTE ON LINKS: page hrefs below point to https://www.evolvenation.org/<slug>
   with target="_top" so clicking breaks OUT of the embed iframe and navigates
   the real TCC site (same pattern already used in evolveNextGen.html). Slugs
   are my best guess based on your existing nav — double check them against
   your actual TCC page URLs and adjust any that don't match. */
(function () {
  var STYLE_ID = 'evolve-footer-styles-v2';

  if (!document.getElementById(STYLE_ID)) {
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      "@import url('https://fonts.googleapis.com/css2?family=Dynalight&family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&display=swap');" +

      ".ef-footer{position:relative;font-family:'Barlow',sans-serif;line-height:normal;text-align:left;background:#1e6d84;color:#ffffff;padding:72px 24px 0;overflow:hidden;width:100%;box-sizing:border-box;}" +
      ".ef-footer *{box-sizing:border-box;}" +
      ".ef-footer a{text-decoration:none;}" +

      ".ef-shell{position:relative;max-width:1160px;margin:0 auto;}" +

      /* ---- top grid: brand + nav columns ---- */
      ".ef-grid{display:grid;grid-template-columns:1.3fr 1fr 1fr 1fr;gap:40px;padding-bottom:48px;border-bottom:1px solid rgba(255,255,255,0.18);}" +
      "@media (max-width:900px){.ef-grid{grid-template-columns:1fr 1fr;}}" +
      "@media (max-width:560px){.ef-grid{grid-template-columns:1fr;text-align:center;}}" +

      /* staggered reveal when the footer scrolls into view */
      ".ef-reveal{opacity:0;transform:translateY(22px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.7,.2,1);}" +
      ".ef-in .ef-reveal{opacity:1;transform:none;}" +
      ".ef-in .ef-reveal:nth-child(2){transition-delay:.08s;}" +
      ".ef-in .ef-reveal:nth-child(3){transition-delay:.16s;}" +
      ".ef-in .ef-reveal:nth-child(4){transition-delay:.24s;}" +

      ".ef-logo-link{display:inline-block;transition:transform .25s ease,opacity .25s ease;}" +
      ".ef-logo-link:hover{transform:translateY(-2px);opacity:.9;}" +
      ".ef-logo{display:block;height:60px;width:auto;margin:0 0 18px;}" +

      ".ef-addr{font-size:14px;line-height:1.75;color:rgba(255,255,255,0.88);margin:0 0 22px;}" +
      ".ef-addr a{color:rgba(255,255,255,0.88);transition:color .2s ease;}" +
      ".ef-addr a:hover{color:#ffffff;}" +

      ".ef-social{display:flex;gap:12px;}" +
      "@media (max-width:560px){.ef-social{justify-content:center;}}" +
      ".ef-social a{display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:14px;background:rgba(255,255,255,0.12);color:#ffffff;transition:transform .25s ease,background .25s ease,color .25s ease,box-shadow .25s ease;}" +
      ".ef-social a:hover{background:#ffffff;color:#1e6d84;transform:translateY(-4px) rotate(-4deg);box-shadow:0 12px 24px rgba(7,30,38,0.28);}" +
      ".ef-social svg{width:19px;height:19px;}" +

      ".ef-col h2{font-family:'Barlow Condensed',sans-serif;font-weight:600;letter-spacing:2.5px;text-transform:uppercase;font-size:12.5px;color:#dff7fc;margin:0 0 18px;}" +
      ".ef-col ul{list-style:none;margin:0;padding:0;}" +
      ".ef-col li{margin-bottom:12px;}" +
      ".ef-col a{position:relative;font-size:14.5px;color:rgba(255,255,255,0.9);transition:color .2s ease;}" +
      ".ef-col li a::after{content:'';position:absolute;left:0;bottom:-3px;width:100%;height:2px;border-radius:2px;background:#dff7fc;transform:scaleX(0);transform-origin:left;transition:transform .3s ease;}" +
      ".ef-col li a:hover{color:#ffffff;}" +
      ".ef-col li a:hover::after{transform:scaleX(1);}" +

      /* ---- quick-action CTA row ---- */
      ".ef-actions{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;padding:36px 0;}" +
      ".ef-action{font-family:'Barlow Condensed',sans-serif;font-weight:600;letter-spacing:0.6px;text-transform:uppercase;font-size:14px;color:#ffffff;padding:13px 26px;border-radius:999px;border:1px solid rgba(255,255,255,0.55);transition:transform .25s ease,background .25s ease,box-shadow .25s ease,color .25s ease;display:inline-flex;align-items:center;gap:8px;}" +
      ".ef-action:hover{transform:translateY(-2px);background:#ffffff;color:#1e6d84;border-color:#ffffff;box-shadow:0 12px 26px rgba(7,30,38,0.25);}" +
      ".ef-action svg{width:14px;height:14px;}" +

      /* ---- bottom bar ---- */
      ".ef-bottom{border-top:1px solid rgba(255,255,255,0.18);padding:20px 0 26px;display:flex;flex-wrap:wrap;gap:12px 24px;justify-content:space-between;align-items:center;font-size:12.5px;color:rgba(255,255,255,0.8);}" +
      "@media (max-width:560px){.ef-bottom{flex-direction:column;justify-content:center;text-align:center;}}" +
      ".ef-top{display:inline-flex;align-items:center;gap:8px;font-family:'Barlow Condensed',sans-serif;font-weight:600;letter-spacing:1.5px;text-transform:uppercase;font-size:12.5px;color:#ffffff;background:none;border:0;cursor:pointer;padding:0;}" +
      ".ef-top span{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50%;border:1px solid rgba(255,255,255,0.55);transition:transform .25s ease,background .25s ease,color .25s ease;}" +
      ".ef-top:hover span{background:#ffffff;color:#1e6d84;transform:translateY(-3px);}" +
      ".ef-top svg{width:14px;height:14px;}" +
      "@media (prefers-reduced-motion:reduce){.ef-reveal{opacity:1;transform:none;transition:none;}}";
    document.head.appendChild(style);
  }

  /* ---- Sitewide accessibility: every page loads this file ---- */
  if (!document.getElementById('evolve-a11y-styles')) {
    var a11y = document.createElement('style');
    a11y.id = 'evolve-a11y-styles';
    var REVEALS = ':is(.reveal,.reveal-l,.reveal-r,.fade-in,.ec-reveal,.disc-reveal,.dt-reveal,.fw-reveal,.egm-reveal,.kd-reveal,.ng-reveal,.eb-reveal,.eb-reveal-left,.eb-reveal-right,.sw-reveal,.et-reveal,.vol-card)';
    a11y.textContent =
      /* keyboard focus ring: white + dark so it shows on any background */
      ":focus-visible{outline:3px solid #ffffff !important;outline-offset:2px !important;box-shadow:0 0 0 7px #07141a !important;}" +
      "@media (prefers-reduced-motion:reduce){" +
        "*,*::before,*::after{animation-duration:.01ms !important;animation-delay:0s !important;animation-iteration-count:1 !important;transition-duration:.01ms !important;transition-delay:0s !important;scroll-behavior:auto !important;}" +
        REVEALS + "{opacity:1 !important;transform:none !important;}" +
      "}" +
      /* added below only if scroll reveals never fire */
      "html.evolve-show-all " + REVEALS + "{opacity:1 !important;transform:none !important;}";
    document.head.appendChild(a11y);

    // Safety net: if something on screen is still invisible well after load,
    // the reveal script did not run, so show everything.
    var checkReveals = function () {
      var stuck = Array.prototype.some.call(document.querySelectorAll(REVEALS), function (el) {
        var b = el.getBoundingClientRect();
        var mid = b.top + Math.min(b.height, window.innerHeight) / 2;
        return b.height > 0 && mid > 0 && mid < window.innerHeight * 0.8 && getComputedStyle(el).opacity === '0';
      });
      if (stuck || !window.IntersectionObserver) document.documentElement.classList.add('evolve-show-all');
    };
    setTimeout(checkReveals, 3000);
  }

  var year = new Date().getFullYear();
  var TOP = '_top'; // links break out of the iframe to the real TCC site

  var ICONS = {
    facebook: '<path d="M13.5 21v-7.5h2.5l.4-3H13.5V8.4c0-.87.24-1.46 1.5-1.46h1.6V4.35A21 21 0 0 0 14.3 4c-2.24 0-3.77 1.37-3.77 3.88V10.5H8v3h2.53V21h3Z"/>',
    instagram: '<rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.3" cy="6.7" r="1.2"/>',
    youtube: '<path d="M22 12s0-3.2-.4-4.7a2.9 2.9 0 0 0-2-2C17.9 5 12 5 12 5s-5.9 0-7.6.3a2.9 2.9 0 0 0-2 2C2 8.8 2 12 2 12s0 3.2.4 4.7a2.9 2.9 0 0 0 2 2C6.1 19 12 19 12 19s5.9 0 7.6-.3a2.9 2.9 0 0 0 2-2C22 15.2 22 12 22 12Z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 9.2 15 12l-5 2.8Z"/>'
  };

  var ACTION_ICONS = {
    up: '<path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    pin: '<path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21Z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="9.5" r="2.3" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    play: '<path d="M6 4.5v15l14-7.5Z"/>',
    heart: '<path d="M12 20s-7.5-4.6-10-9.4C.4 7.3 2.4 4 6 4c2 0 3.6 1.1 4.5 2.6C11.4 5.1 13 4 15 4c3.6 0 5.6 3.3 4 6.6C19.5 15.4 12 20 12 20Z"/>'
  };

  function icon(name, set) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">' + (set[name] || '') + '</svg>';
  }

  var html =
    '<footer class="ef-footer" id="efFooterRoot">' +
      
      '<div class="ef-shell">' +

        '<div class="ef-grid">' +

          '<div class="ef-col ef-reveal">' +
            '<a class="ef-logo-link" href="https://www.evolvenation.org/home" target="' + TOP + '" aria-label="Evolve Church home">' +
              '<img class="ef-logo" src="https://media.thechurchcoassets.com/accounts/5782/fc5e70e2-1d2d-4702-9d85-16fc7fc33efd-imported-asset__largepreview__.webp" alt="Evolve Church">' +
            '</a>' +
            '<p class="ef-addr">' +
              '6550 N 76th St<br>Milwaukee, WI 53223<br>' +
              '<a href="tel:4145104131">414-510-4131</a><br>' +
              '<a href="mailto:connect@evolvenation.org">connect@evolvenation.org</a>' +
            '</p>' +
            '<div class="ef-social">' +
              '<a href="https://facebook.com/evolvenationmke" target="_blank" rel="noopener" aria-label="Evolve Church on Facebook (@evolvenationmke)">' + icon('facebook', ICONS) + '</a>' +
              '<a href="https://instagram.com/evolvenationmke" target="_blank" rel="noopener" aria-label="Evolve Church on Instagram (@evolvenationmke)">' + icon('instagram', ICONS) + '</a>' +
              '<a href="https://youtube.com/@evolvenationmke" target="_blank" rel="noopener" aria-label="Evolve Church on YouTube (@evolvenationmke)">' + icon('youtube', ICONS) + '</a>' +
            '</div>' +
          '</div>' +

          '<div class="ef-col ef-reveal">' +
            '<h2>About</h2>' +
            '<ul>' +
              '<li><a href="https://www.evolvenation.org/planyourvisit" target="' + TOP + '">Plan a Visit</a></li>' +
              '<li><a href="https://www.evolvenation.org/staff" target="' + TOP + '">Meet the Staff</a></li>' +
              '<li><a href="https://www.evolvenation.org/our-beliefs" target="' + TOP + '">Our Beliefs</a></li>' +
              '<li><a href="https://www.evolvenation.org/knowing-jesus" target="' + TOP + '">Knowing Jesus</a></li>' +
            '</ul>' +
          '</div>' +

          '<div class="ef-col ef-reveal">' +
            '<h2>Ministries</h2>' +
            '<ul>' +
              '<li><a href="https://www.evolvenation.org/evolve-kids" target="' + TOP + '">Kids</a></li>' +
              '<li><a href="https://www.evolvenation.org/evolve-teens" target="' + TOP + '">Teens</a></li>' +
              '<li><a href="https://www.evolvenation.org/forward-ministry" target="' + TOP + '">FRWD (18&ndash;29)</a></li>' +
              '<li><a href="https://www.evolvenation.org/life-groups" target="' + TOP + '">Life Groups</a></li>' +
              '<li><a href="https://www.evolvenation.org/evolve-discipleship" target="' + TOP + '">Discipleship</a></li>' +
              '<li><a href="https://www.evolvenation.org/mental-health-ministry" target="' + TOP + '">Mental Health</a></li>' +
              '<li><a href="https://www.evolvenation.org/grieving-ministry-2" target="' + TOP + '">Grieving Ministry</a></li>' +
            '</ul>' +
          '</div>' +

          '<div class="ef-col ef-reveal">' +
            '<h2>Get Involved</h2>' +
            '<ul>' +
              '<li><a href="https://www.evolvenation.org/evolve-events" target="' + TOP + '">Events</a></li>' +
              '<li><a href="https://www.evolvenation.org/evolve-volunteer" target="' + TOP + '">Volunteer</a></li>' +
              '<li><a href="https://www.evolvenation.org/business-directory" target="' + TOP + '">Business Directory</a></li>' +
              '<li><a href="https://youtube.com/@evolvenationmke" target="_blank" rel="noopener">Sermons</a></li>' +
            '</ul>' +
          '</div>' +

        '</div>' +

            
       '<div class="ef-actions">' +
          '<a class="ef-action" href="https://www.evolvenation.org/church-online" target="' + TOP + '">' + icon('play', ACTION_ICONS) + ' Watch Online</a>' +
          '<a class="ef-action" href="https://www.evolvenation.org/giving" target="' + TOP + '">' + icon('heart', ACTION_ICONS) + ' Give</a>' +
        /* ----    '<a class="ef-action ef-action--solid" href="https://www.evolvenation.org/planyourvisit" target="' + TOP + '">' + icon('pin', ACTION_ICONS) + ' Plan Your Visit</a>' +   ---- */
        /*----  '<a class="ef-action" href="https://youtube.com/@evolvenationmke" target="_blank" rel="noopener">' + icon('play', ACTION_ICONS) + ' Watch Online</a>' + -----*/
        '</div>' +

        '<div class="ef-bottom">' +
          '<span>&copy; ' + year + ' Evolve Church. All rights reserved.</span>' +
          '<button type="button" class="ef-top" id="efToTop">Back to top <span>' + icon('up', ACTION_ICONS) + '</span></button>' +
        '</div>' +

      '</div>' +
    '</footer>';

  var mount = document.getElementById('evolve-footer-mount');
  if (mount) {
    mount.innerHTML = html;

    var toTop = document.getElementById('efToTop');
    if (toTop) {
      toTop.addEventListener('click', function () {
        // Inside the TCC iframe, scroll the parent page; otherwise scroll this window.
        try { if (window.top !== window) { window.top.scrollTo({ top: 0, behavior: 'smooth' }); return; } } catch (e) {}
        window.scrollTo({ top: 0, behavior: 'smooth' });
        window.parent.postMessage({ type: 'scrollToTop' }, '*');
      });
    }

    var root = document.getElementById('efFooterRoot');
    if (root) {
      var prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReduced) {
        root.classList.add('ef-in');
      } else if (window.IntersectionObserver) {
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              root.classList.add('ef-in');
              io.unobserve(entry.target);
            }
          });
        }, { threshold: 0.15 });
        io.observe(root);
      } else {
        root.classList.add('ef-in');
      }
      // safety net: never leave the columns hidden
      setTimeout(function () { root.classList.add('ef-in'); }, 2500);
    }

    // Nudge the iframe-height reporter now that the footer changed the page's height.
    // (Each page's own ResizeObserver on document.body will also catch this automatically.)
    if (typeof sendHeight === 'function') {
      sendHeight();
    } else {
      window.parent.postMessage(
        { type: 'iframeHeight', height: document.documentElement.scrollHeight },
        '*'
      );
    }
  }
})();