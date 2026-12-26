/* Saastra: medidor de visitas. Cole no <head> do seu SaaS:
   <script src="https://manager.sysresearch.com.br/track.js" data-saas="SLUG"></script>
*/
(() => {
  const slug = document.currentScript?.getAttribute("data-saas") || "";
  const dados = new URLSearchParams({
    p: slug,
    path: location.pathname,
    r: document.referrer || "",
    t: String(Date.now()),
  });
  // pixel (cross-origin sem CORS)
  new Image().src = `https://manager.sysresearch.com.br/api/track?${dados}`;
})();
