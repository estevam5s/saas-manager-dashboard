/* Saastra — pixel de visitas. Instale em cada SaaS:
   <script src="https://saas-manager-three.vercel.app/track.js" data-saas="SLUG"></script>
   (SLUG = ex.: gestaoze, pytrack, zentrya, etc.) */
(function () {
  try {
    var s = document.currentScript;
    var slug = (s && s.getAttribute("data-saas")) || "";
    var base = "https://saas-manager-three.vercel.app/api/track";
    var qs =
      "?p=" + encodeURIComponent(slug) +
      "&path=" + encodeURIComponent(location.pathname) +
      "&r=" + encodeURIComponent(document.referrer || "");
    // pixel (cross-origin sem CORS)
    var img = new Image();
    img.src = base + qs + "&t=" + Date.now();
  } catch (e) {}
})();
