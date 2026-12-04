// Cartões que abrem e fecham (cursos e experiências)
(function () {
  document.querySelectorAll(".card").forEach(function (card) {
    var button = card.querySelector(".card__button");
    if (!button) return;

    button.addEventListener("click", function () {
      var isOpen = card.classList.toggle("is-open");
      button.setAttribute("aria-expanded", String(isOpen));
    });
  });
})();
