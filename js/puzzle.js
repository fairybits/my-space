/*
  Puzzle do portal: um raio de luz sai do sol e precisa chegar à lua,
  passando pelas frestas dos muros e girando os espelhos.
  Para montar outra fase, mexa em SOURCE, WALLS, MOONS e MIRRORS.
  As coordenadas usam um quadro de 100 x 100 e os ângulos são em graus.
*/
(function () {
  var SOURCE = { x: 8, y: 85 };                    // de onde sai o raio (sempre para a direita)
  var WALLS = [                                    // muros de pedra: x1, y1, x2, y2
    { x1: 0,  y1: 70, x2: 62,  y2: 70 },
    { x1: 30, y1: 40, x2: 100, y2: 40 }
  ];
  var MOONS = [{ x: 88, y: 22 }];                  // o portal que precisa acender
  var MOON_RADIUS = 5.2;
  var SUN_RADIUS = 3.2;                            // o sol absorve a luz que volta para ele
  var MIRRORS = [
    { x: 75, y: 85, a: 60 },
    { x: 75, y: 55, a: 0 },
    { x: 20, y: 55, a: 90 },
    { x: 20, y: 22, a: 30 }
  ];
  var HALF = 7;     // metade do comprimento de cada peça
  var STEP = 15;    // giro de cada toque, em graus
  var SNAP = 5;     // o arrastar encaixa de 5 em 5 graus

  var puzzle = document.querySelector("[data-puzzle]");
  var svg = puzzle.querySelector("svg");
  var mirrorsLayer = puzzle.querySelector("[data-mirrors]");
  var beamsLayer = puzzle.querySelector("[data-beams]");
  var moonsLayer = puzzle.querySelector("[data-moons]");
  var wallsLayer = puzzle.querySelector("[data-walls]");
  var status = document.querySelector("[data-status]");
  var NS = "http://www.w3.org/2000/svg";
  var solved = false, running = false, litCount = -1;

  // Cenário fixo: muros e luas
  WALLS.forEach(function (w) {
    var line = document.createElementNS(NS, "line");
    line.setAttribute("class", "wall");
    line.setAttribute("x1", w.x1); line.setAttribute("y1", w.y1);
    line.setAttribute("x2", w.x2); line.setAttribute("y2", w.y2);
    wallsLayer.appendChild(line);
  });

  var moonShapes = MOONS.map(function (m) {
    var wrap = document.createElementNS(NS, "g");
    wrap.setAttribute("class", "moon-wrap");
    wrap.setAttribute("transform", "translate(" + m.x + " " + m.y + ")");
    // halo suave, lua apagada, camada furta-cor que acende e crateras
    [["circle", "moon-halo", { r: 9 }],
     ["circle", "moon", { r: 5.6 }],
     ["circle", "moon-lit", { r: 5.6 }],
     ["circle", "moon-crater", { cx: -1.9, cy: -1.7, r: 1.2 }],
     ["circle", "moon-crater", { cx: 2, cy: 0.9, r: 1.5 }],
     ["circle", "moon-crater", { cx: -0.6, cy: 3, r: 0.8 }]].forEach(function (part) {
      var el = document.createElementNS(NS, part[0]);
      el.setAttribute("class", part[1]);
      Object.keys(part[2]).forEach(function (k) { el.setAttribute(k, part[2][k]); });
      wrap.appendChild(el);
    });
    moonsLayer.appendChild(wrap);
    return wrap;
  });

  // Espelhos giratórios
  // Cada espelho tem o ângulo desejado (goal) e o mostrado (shown), que desliza até lá
  var mirrors = MIRRORS.map(function (m, i) {
    var g = document.createElementNS(NS, "g");
    g.setAttribute("class", "mirror");
    g.setAttribute("tabindex", "0");
    g.setAttribute("role", "button");
    g.setAttribute("aria-label", "Espelho " + (i + 1) + ". Setas giram, Enter vira um pouco.");
    g.innerHTML = '<circle class="mirror__halo" cx="' + m.x + '" cy="' + m.y + '" r="9"/>' +
                  '<circle fill="transparent" cx="' + m.x + '" cy="' + m.y + '" r="9"/>' +
                  '<line class="mirror__line"/><circle class="mirror__dot" cx="' + m.x + '" cy="' + m.y + '" r="1"/>';
    mirrorsLayer.appendChild(g);
    var mirror = { m: m, g: g, line: g.querySelector(".mirror__line"), goal: m.a, shown: m.a };
    bind(mirror);
    return mirror;
  });

  // Interação: arrastar gira livremente, tocar gira um pouco
  function toUnits(e) {
    var r = svg.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width * 100, y: (e.clientY - r.top) / r.height * 100 };
  }

  function bind(mirror) {
    var down = null;
    mirror.g.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      mirror.g.setPointerCapture(e.pointerId);
      down = { x: e.clientX, y: e.clientY, moved: false };
    });
    mirror.g.addEventListener("pointermove", function (e) {
      if (!down) return;
      if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return;
      down.moved = true;
      var p = toUnits(e);
      var angle = Math.atan2(p.y - mirror.m.y, p.x - mirror.m.x) * 180 / Math.PI;
      mirror.goal = Math.round(angle / SNAP) * SNAP;
      mirror.shown = mirror.goal;               // acompanha o dedo sem atraso
      startAnimation();
    });
    mirror.g.addEventListener("pointerup", function () {
      if (down && !down.moved) { mirror.goal += STEP; startAnimation(); }
      down = null;
    });
    mirror.g.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") mirror.goal -= STEP;
      else if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") mirror.goal += STEP;
      else return;
      e.preventDefault(); startAnimation();
    });
  }

  // Física da luz
  function mirrorDir(mirror) {
    var a = mirror.shown * Math.PI / 180;
    return { x: Math.cos(a), y: Math.sin(a) };
  }

  function exitDistance(p, d) {
    var t = 1e9;
    if (d.x > 0) t = Math.min(t, (100 - p.x) / d.x); else if (d.x < 0) t = Math.min(t, -p.x / d.x);
    if (d.y > 0) t = Math.min(t, (100 - p.y) / d.y); else if (d.y < 0) t = Math.min(t, -p.y / d.y);
    return t;
  }

  // Distância até o ponto em que o raio entra no círculo (ou null se não toca)
  function circleHit(p, d, center, radius) {
    var ox = p.x - center.x, oy = p.y - center.y;
    var b = ox * d.x + oy * d.y;
    var disc = b * b - (ox * ox + oy * oy - radius * radius);
    if (disc < 0) return null;
    var t = -b - Math.sqrt(disc);
    return t > 1e-3 ? t : null;
  }

  // Segue o raio a partir do sol: espelhos desviam, muros e o sol absorvem, a lua acende
  function traceBeam() {
    var p = { x: SOURCE.x, y: SOURCE.y };
    var d = { x: 1, y: 0 };
    var points = [p];
    var lit = MOONS.map(function () { return false; });

    for (var bounce = 0; bounce < 14; bounce++) {
      var hit = { t: exitDistance(p, d), type: "edge" };

      mirrors.forEach(function (mirror) {
        var u = mirrorDir(mirror);
        var cross = d.x * u.y - d.y * u.x;
        if (Math.abs(cross) < 1e-3) return;
        var wx = mirror.m.x - p.x, wy = mirror.m.y - p.y;
        var t = (wx * u.y - wy * u.x) / cross;
        var s = (wx * d.y - wy * d.x) / cross;
        if (t > 1e-3 && t < hit.t && Math.abs(s) <= HALF) hit = { t: t, type: "mirror", u: u };
      });

      WALLS.forEach(function (w) {
        var wx = w.x2 - w.x1, wy = w.y2 - w.y1;
        var cross = d.x * wy - d.y * wx;
        if (Math.abs(cross) < 1e-6) return;
        var qx = w.x1 - p.x, qy = w.y1 - p.y;
        var t = (qx * wy - qy * wx) / cross;
        var s = (qx * d.y - qy * d.x) / cross;
        if (t > 1e-3 && t < hit.t && s >= 0 && s <= 1) hit = { t: t, type: "wall" };
      });

      MOONS.forEach(function (moon, i) {
        var t = circleHit(p, d, moon, MOON_RADIUS);
        if (t !== null && t < hit.t) hit = { t: t, type: "moon", index: i };
      });

      var tSun = circleHit(p, d, SOURCE, SUN_RADIUS);
      if (tSun !== null && tSun < hit.t) hit = { t: tSun, type: "sun" };

      p = { x: p.x + d.x * hit.t, y: p.y + d.y * hit.t };
      points.push(p);

      if (hit.type === "moon") lit[hit.index] = true;
      if (hit.type !== "mirror") break;

      var dot = d.x * hit.u.x + d.y * hit.u.y;
      d = { x: 2 * dot * hit.u.x - d.x, y: 2 * dot * hit.u.y - d.y };
    }
    return { points: points, lit: lit };
  }

  // Desenho
  function render() {
    mirrors.forEach(function (mirror) {
      var u = mirrorDir(mirror);
      mirror.line.setAttribute("x1", mirror.m.x - u.x * HALF); mirror.line.setAttribute("y1", mirror.m.y - u.y * HALF);
      mirror.line.setAttribute("x2", mirror.m.x + u.x * HALF); mirror.line.setAttribute("y2", mirror.m.y + u.y * HALF);
    });

    var beam = traceBeam();
    var points = beam.points.map(function (q) { return q.x.toFixed(2) + "," + q.y.toFixed(2); }).join(" ");
    beamsLayer.innerHTML = '<polyline class="beam beam--halo" points="' + points + '"/>' +
                           '<polyline class="beam beam--core" points="' + points + '"/>';

    beam.lit.forEach(function (on, i) { moonShapes[i].classList.toggle("is-lit", on); });
    updateResult(beam.lit.filter(Boolean).length);
  }

  // Vitória: explosão de brilhinhos furta-cor sobre o portal
  var SPARK_COLORS = ["#ffffff", "#fffafd"];   // brilhinhos brancos e delicados
  var STAR_SHAPE = "M0 -1.1 L.3 -.3 L1.1 0 L.3 .3 L0 1.1 L-.3 .3 L-1.1 0 L-.3 -.3 Z";
  var sparkLayer = null;

  function burst(center, quantity, delayStart, calm) {
    for (var i = 0; i < quantity; i++) {
      // calm: brilhinhos suaves que sobem como poeira de fada; senão, explosão em todas as direções
      var angle = calm ? -Math.PI / 2 + (Math.random() - 0.5) * 2.4 : Math.random() * Math.PI * 2;
      var distance = calm ? 5 + Math.random() * 10 : 7 + Math.random() * 16;
      var holder = document.createElementNS(NS, "g");
      holder.setAttribute("transform", "translate(" + center.x + " " + center.y + ")");

      var shape = document.createElementNS(NS, i % 3 === 0 ? "circle" : "path");
      if (i % 3 === 0) shape.setAttribute("r", (0.2 + Math.random() * 0.3).toFixed(2));
      else shape.setAttribute("d", STAR_SHAPE);
      shape.setAttribute("class", "spark");
      shape.setAttribute("fill", SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)]);
      shape.style.setProperty("--dx", (Math.cos(angle) * distance).toFixed(1) + "px");
      shape.style.setProperty("--dy", (Math.sin(angle) * distance).toFixed(1) + "px");
      shape.style.setProperty("--duration", (calm ? 1.8 + Math.random() * 1.4 : 1.1 + Math.random() * 0.9).toFixed(2) + "s");
      shape.style.setProperty("--delay", (delayStart + Math.random() * 0.25).toFixed(2) + "s");
      shape.addEventListener("animationend", function (e) { e.target.parentNode.remove(); });   // limpa depois de brilhar
      holder.appendChild(shape);
      sparkLayer.appendChild(holder);
    }
  }

  function celebrate() {
    if (!sparkLayer) { sparkLayer = document.createElementNS(NS, "g"); svg.appendChild(sparkLayer); }
    sparkLayer.innerHTML = "";
    MOONS.forEach(function (moon) {
      var ring = document.createElementNS(NS, "circle");
      ring.setAttribute("class", "spark-ring");
      ring.setAttribute("cx", moon.x); ring.setAttribute("cy", moon.y); ring.setAttribute("r", MOON_RADIUS);
      sparkLayer.appendChild(ring);
      burst(moon, 16, 0);       // primeira onda, delicada
      burst(moon, 9, 0.35);      // segunda onda, menor
    });
    startAmbientSparkles();
  }

  // Depois da explosão, o portal solta brilhinhos sem parar (até a luz sair dele)
  var ambientTimer = null;

  function startAmbientSparkles() {
    clearInterval(ambientTimer);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    ambientTimer = setInterval(function () {
      if (document.hidden) return;              // pausa com a aba escondida
      MOONS.forEach(function (moon) { burst(moon, 1, 0, true); });
    }, 420);
  }

  function stopAmbientSparkles() {
    clearInterval(ambientTimer);
    ambientTimer = null;
    if (sparkLayer) sparkLayer.innerHTML = "";
  }

  function updateResult(count) {
    if (count === litCount) return;
    litCount = count;
    var done = count === MOONS.length;
    document.body.classList.toggle("is-awakened", done);
    if (done && !solved) celebrate();
    if (!done) stopAmbientSparkles();
    solved = done;
    status.textContent = done ? "Você conseguiu! O portal se abriu!" : "";
  }

  // Os espelhos deslizam suavemente até o ângulo desejado
  function startAnimation() { if (!running) { running = true; requestAnimationFrame(frame); } }
  function frame() {
    var moving = false;
    mirrors.forEach(function (mirror) {
      var diff = mirror.goal - mirror.shown;
      if (Math.abs(diff) > 0.05) { mirror.shown += diff * 0.22; moving = true; } else mirror.shown = mirror.goal;
    });
    render();
    if (moving) requestAnimationFrame(frame); else running = false;
  }

  render();
})();
