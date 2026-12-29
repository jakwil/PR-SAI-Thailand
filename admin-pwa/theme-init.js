(function () {
  try {
    var root = document.documentElement;
    root.classList.add('theme-clean');
    root.classList.remove('dark', 'theme-royal');
    root.style.colorScheme = 'light';
  } catch (e) {}
})();
