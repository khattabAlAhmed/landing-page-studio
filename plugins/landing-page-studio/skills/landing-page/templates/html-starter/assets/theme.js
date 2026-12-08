// Inline this (minified) in <head> before the stylesheet: it sets data-theme before the first paint, so there is no
// flash and no layout shift. Order: ?theme= (used by the Lighthouse gate), the saved choice, the device setting.
(function () {
  var d = document.documentElement, t = null;
  try {
    var q = new URLSearchParams(location.search).get('theme');
    t = q === 'light' || q === 'dark' ? q : localStorage.getItem('theme');
  } catch (e) {}
  if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  d.dataset.theme = t;
})();
