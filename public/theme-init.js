(function () {
  try {
    var f = localStorage.getItem('sai_font_scale');
    var root = document.documentElement;
    root.classList.add('theme-clean');
    root.classList.remove('dark', 'theme-royal');
    root.style.colorScheme = 'light';
    if (localStorage.getItem('sai_site_theme') === 'royal') {
      localStorage.setItem('sai_site_theme', 'clean');
    }
    if (f === 'large') {
      root.classList.add('font-large');
    }
  } catch (e) {}
})();
