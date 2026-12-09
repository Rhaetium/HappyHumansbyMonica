/* Consentement aux cookies et Google Analytics 4 (mode « de base »).
   Tant que le visiteur n'a pas cliqué sur « Tout accepter », le script de Google n'est PAS chargé : aucun cookie, aucune requête vers Google.
   Le choix est gardé dans le navigateur (localStorage, clé hh_consent) et peut être changé via « Gérer les cookies » (pied de page). */
(function () {
  var GA_ID = 'G-ZWVFTSVVH3';
  var KEY = 'hh_consent';
  var loaded = false;

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* navigateur sans stockage : le choix ne sera pas mémorisé */ } }

  function loadGa() {
    if (loaded) return;
    loaded = true;
    window['ga-disable-' + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    window.gtag('consent', 'update', { analytics_storage: 'granted' });
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
  }

  // Refus (ou retrait du consentement) : on coupe GA et on efface ses cookies (_ga, _ga_XXXX).
  function stopGa() {
    window['ga-disable-' + GA_ID] = true;
    var host = location.hostname.split('.');
    var domains = ['', location.hostname, '.' + location.hostname];
    if (host.length > 2) domains.push('.' + host.slice(-2).join('.'));
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (name === '_ga' || name.indexOf('_ga_') === 0) {
        domains.forEach(function (d) {
          document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
        });
      }
    });
  }

  function closeBanner() {
    var b = document.getElementById('hh-consent');
    if (b && b.parentNode) b.parentNode.removeChild(b);
  }

  function choose(v) {
    write(v);
    closeBanner();
    if (v === 'granted') loadGa(); else stopGa();
  }

  function showBanner() {
    if (document.getElementById('hh-consent')) return;
    var css = document.createElement('style');
    css.id = 'hh-consent-css';
    css.textContent =
      '#hh-consent{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;background:#fff;color:#12214a;border-top:1px solid #e6e8ef;box-shadow:0 -6px 24px rgba(18,33,74,.12);font:16px/1.5 Figtree,system-ui,sans-serif}' +
      '#hh-consent .in{max-width:1120px;margin:0 auto;padding:16px 28px;display:flex;gap:16px 28px;align-items:center;flex-wrap:wrap}' +
      '#hh-consent p{margin:0;flex:1 1 380px;font-size:15px}' +
      '#hh-consent a{color:#2740c4;text-decoration:underline}' +
      '#hh-consent .btns{display:flex;gap:12px;flex:0 0 auto}' +
      '#hh-consent button{font:inherit;font-weight:600;min-width:150px;padding:12px 20px;border-radius:999px;border:2px solid #12214a;background:#12214a;color:#fff;cursor:pointer}' +
      '#hh-consent button:focus-visible{outline:3px solid #c01b62;outline-offset:2px}' +
      '@media(max-width:560px){#hh-consent .in{padding:14px 16px}#hh-consent .btns{width:100%}#hh-consent button{flex:1;min-width:0}}';
    if (!document.getElementById('hh-consent-css')) document.head.appendChild(css);

    var box = document.createElement('div');
    box.id = 'hh-consent';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Cookies et mesure d’audience');
    box.innerHTML =
      '<div class="in"><p>Ce site utilise Google Analytics pour mesurer sa fréquentation, ce qui dépose des cookies. ' +
      'Rien n’est déposé sans votre accord. <a href="/mentions-legales#cookies">En savoir plus</a></p>' +
      '<div class="btns"><button type="button" data-c="denied">Tout refuser</button><button type="button" data-c="granted">Tout accepter</button></div></div>';
    box.addEventListener('click', function (e) {
      var c = e.target && e.target.getAttribute && e.target.getAttribute('data-c');
      if (c) choose(c);
    });
    document.body.appendChild(box);
  }

  window.hhCookies = showBanner;

  document.addEventListener('click', function (e) {
    var t = e.target;
    while (t && t !== document) {
      if (t.hasAttribute && t.hasAttribute('data-hh-cookies')) { e.preventDefault(); showBanner(); return; }
      t = t.parentNode;
    }
  });

  var saved = read();
  if (saved === 'granted') loadGa();
  else if (saved !== 'denied') showBanner();
})();
