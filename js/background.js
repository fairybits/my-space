// Fundo da página: poeira de estrelas e brilho que segue o mouse
(function () {
  var DUST_COUNT = window.innerWidth < 700 ? 40 : 90;
  var dustLayer = document.querySelector("[data-cosmos-dust]");
  var glow = document.querySelector("[data-cursor-glow]");
  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hasMouse = window.matchMedia("(pointer: fine)").matches;

  function createDust() {
    for (var i = 0; i < DUST_COUNT; i++) {
      var dust = document.createElement("span");
      dust.className = "dust";
      dust.style.left = Math.random() * 100 + "%";
      dust.style.top = Math.random() * 100 + "%";
      dust.style.setProperty("--duration", 4 + Math.random() * 6 + "s");
      dust.style.setProperty("--delay", -Math.random() * 8 + "s");
      dustLayer.appendChild(dust);
    }
  }

  function followMouse() {
    var target = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    var current = { x: target.x, y: target.y };
    var running = false;

    // o brilho "alcança" o mouse aos poucos e para de calcular quando chega
    function move() {
      current.x += (target.x - current.x) * 0.08;
      current.y += (target.y - current.y) * 0.08;
      glow.style.transform = "translate3d(" + current.x + "px," + current.y + "px,0)";

      var arrived = Math.abs(target.x - current.x) < 0.1 && Math.abs(target.y - current.y) < 0.1;
      if (arrived) running = false;
      else requestAnimationFrame(move);
    }

    window.addEventListener("pointermove", function (e) {
      target.x = e.clientX;
      target.y = e.clientY;
      glow.classList.add("is-active");
      if (!running) {
        running = true;
        requestAnimationFrame(move);
      }
    });
  }

  if (dustLayer) createDust();
  if (glow && hasMouse && !prefersReducedMotion) followMouse();
})();
