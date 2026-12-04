// Elementos com data-reveal aparecem aos poucos quando entram na tela
(function () {
  var items = document.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window)) return;

  items.forEach(function (item) {
    item.classList.add("reveal");
  });

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.25 });

  items.forEach(function (item) {
    observer.observe(item);
  });
})();
