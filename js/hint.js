// Botão "Preciso de uma dica!": mostra o texto e destaca os espelhos
(function () {
  var button = document.querySelector("[data-hint-button]");
  var text = document.querySelector("[data-hint-text]");
  var puzzle = document.querySelector("[data-puzzle]");
  if (!button || !text) return;

  button.addEventListener("click", function () {
    var isOpen = text.classList.toggle("is-visible");
    button.setAttribute("aria-expanded", String(isOpen));
    if (puzzle) puzzle.classList.toggle("is-hinted", isOpen);
  });
})();
