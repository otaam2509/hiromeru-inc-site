// Full-viewport drawing and the service reel are separate. The reel runs only in view.
(() => {
  "use strict";
  const { sin, cos, PI, min, max } = Math,
    turn = PI * 2;
  const clamp = (x) => min(1, max(0, x));
  const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const q = (selector) => document.querySelector(selector);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = matchMedia("(hover: hover) and (pointer: fine)");
  const canvas = q("#orbits"),
    ctx = canvas.getContext("2d"),
    cursor = q("#cursor");
  const percent = q("#percent"),
    progress = q("#scroll"),
    words = [...document.querySelectorAll(".word")];
  const reel = q("#reel"),
    footer = q("footer");
  let width = 0,
    height = 0,
    unit = 0,
    dirty = true,
    lastDraw = -100;
  let x = 0,
    y = 0,
    mx = 0,
    my = 0,
    px = 0,
    py = 0,
    following = false,
    frame = 0;

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(render);
  }
  function changed() {
    dirty = true;
    schedule();
  }
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = min(devicePixelRatio || 1, 2);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    unit = width * 0.2145;
    changed();
  }
  function ring(x, y, r, opacity, weight = 0.74) {
    ctx.beginPath();
    ctx.arc(x, y, max(0, r), 0, turn);
    ctx.strokeStyle = "rgba(236,240,244," + opacity + ")";
    ctx.lineWidth = weight;
    ctx.stroke();
  }
  // Four pairs of circles converge into one outline as the introduction scrolls away.
  function drawLoops(t, pitch, fold) {
    const strength = 1 - fold,
      pulse = (sin(t * 0.45) + 1) / 2;
    const tilt = 0.055 * sin(t * 0.44) + px * 0.135 + py * 0.07;
    for (let arm = 0; arm < 4; arm++) {
      ctx.save();
      ctx.rotate((PI / 2) * arm);
      for (const inner of [false, true]) {
        const r = pitch * (inner ? 0.5 : 1),
          cx = r * strength,
          radius = cx + unit * 2 * fold;
        ring(cx, 0, radius, (inner ? 0.47 : 0.56) * strength, 0.84);
        const layers = inner ? 20 : 9;
        for (let i = 1; i <= layers; i++) {
          const f = i / layers;
          const angle =
            tilt + sin(t * 0.5 + arm * 1.57 + (inner ? 0 : 2)) * f * 0.07;
          const offset =
            f *
            r *
            (inner ? 0.38 + 0.25 * pulse : 0.12 + 0.08 * (1 - pulse)) *
            strength;
          const dx = cx + offset / 2 + r * 0.06 * f * px * strength;
          const dy =
            (inner ? -1 : 1) *
            offset *
            (0.54 + 4 * angle) *
            sin(f * 2.3 + 0.56 * t + arm * 0.46);
          const roll =
            (angle + (inner ? 0.28 : 0.15) * f * sin(t * 0.5 + arm * 1.1)) *
            (inner ? -1 : 1) *
            strength;
          ring(
            dx * cos(roll) - dy * sin(roll),
            dx * sin(roll) + dy * cos(roll),
            radius + offset / 2 + (Math.hypot(dx, dy) - dx) * 0.94,
            ((inner ? 0.29 : 0.125) * (1 - f) ** 0.65 + 0.014) * strength,
            0.6,
          );
        }
        if (inner && !reduce.matches) {
          const a = t * 0.39 + arm * 1.09;
          ctx.fillStyle = "rgba(255,255,255," + 0.87 * strength + ")";
          ctx.beginPath();
          ctx.arc(cx + cos(a) * radius, sin(a) * radius, 1.6, 0, turn);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  }
  function render(ms) {
    frame = 0;
    if (document.hidden) return;
    const top = scrollY,
      bottom = footer.offsetTop,
      atEdge = top < height * 1.14 || top > bottom - height;
    if (following) {
      x += (mx - x) * 0.155;
      y += (my - y) * 0.155;
      cursor.style.transform =
        "translate3d(" + x + "px," + y + "px,0) translate(-50%,-50%)";
      px += (mx / width - 0.5 - px) * 0.05;
      py += (my / height - 0.5 - py) * 0.05;
    }
    if (
      !reduce.matches &&
      (atEdge || (following && Math.abs(mx - x) + Math.abs(my - y) > 0.1))
    )
      schedule();
    if (!dirty && (!atEdge || ms - lastDraw < 29)) return;
    const t = reduce.matches ? 3 : ms / 1000;
    const fold = smooth(top / (height * 0.98)),
      end = smooth((top + height - bottom) / (height * 0.93));
    const portrait = width <= 740 && width < height;
    const cy = height * (0.5 - (portrait ? 0.069 : 0) * (1 - fold)),
      pitch = unit * (portrait ? 1.09 : 1);
    if (dirty) {
      const total = max(1, document.documentElement.scrollHeight - innerHeight);
      percent.textContent = Math.round(clamp(top / total) * 100);
      progress.style.opacity = clamp((top - 23) / 75);
      const step =
        (height * 0.89 - words[0].getBoundingClientRect().top) /
        (height * 0.51);
      words.forEach(
        (w, i) =>
          (w.style.opacity = reduce.matches
            ? 1
            : 0.245 + 0.755 * smooth(step * words.length - i + 1)),
      );
    }
    dirty = false;
    lastDraw = ms;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha =
      1 -
      0.93 *
        smooth((top + height * 0.72 - reel.offsetTop) / (height * 0.7)) *
        (1 -
          smooth(
            (top - reel.offsetTop - reel.offsetHeight + height) /
              (height * 0.6),
          ));
    ctx.lineWidth = 0.72;
    ctx.strokeStyle = "rgba(207,214,225,.275)";
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const x = width / 2 + i * unit;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(223,229,238," + (1 - fold + end) * 0.28 + ")";
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      const y = cy + (i * pitch) / 2;
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
    ctx.save();
    ctx.translate(width / 2, cy);
    if (fold < 0.999) drawLoops(t, pitch, fold);
    if (fold > 0.001)
      for (let i = 0; i < 7; i++) {
        const a = i * 0.93 + t * 0.27;
        ring(
          sin(a) * i * 0.39,
          cos(a) * i * 0.28,
          unit * 2 - i * 0.49,
          (i ? 0.115 : 0.39) * fold,
          0.86,
        );
      }
    if (end > 0.01)
      for (let i = -3; i <= 3; i++) ring(unit * i * 0.5, 0, unit, end * 0.19);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  function stopFollowing() {
    following = false;
    cursor.style.opacity = 0;
    document.documentElement.classList.remove("animate-pointer");
  }
  addEventListener(
    "pointermove",
    (e) => {
      if (reduce.matches || e.pointerType !== "mouse" || !pointer.matches)
        return stopFollowing();
      mx = e.clientX;
      my = e.clientY;
      if (!following) {
        x = mx;
        y = my;
        following = true;
        document.documentElement.classList.add("animate-pointer");
        cursor.style.opacity = 1;
      }
      cursor.classList.toggle(
        "hover",
        !!e.target.closest("button,a,summary,input"),
      );
      schedule();
    },
    { passive: true },
  );
  document.documentElement.addEventListener("mouseleave", stopFollowing);
  addEventListener("scroll", changed, { passive: true });
  document.addEventListener("visibilitychange", changed);
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  observer.observe(document.body);
  resize();

  // Project a ribbon onto the reel canvas. Each five-second chapter has its own shape.
  const player = q(".player"),
    film = q(".art canvas"),
    pen = film.getContext("2d");
  const chapters = [
    [
      "Sales Mail",
      "次の商談を、絶やさない。",
      "営業先と文面を整理し、返信を担当者へ。",
    ],
    [
      "LINE AI",
      "次の来店に、つなげる。",
      "よくある質問に答え、予約希望を受け付ける。",
    ],
    [
      "Short Video",
      "一本の動画から、次の出会いを。",
      "長い映像の見どころを、短く伝わる一本に。",
    ],
    [
      "AI Workflow",
      "判断する時間を、人の手に。",
      "AIが要点と下書きをまとめ、人が確認する。",
    ],
  ];
  const track = q(".track input"),
    toggle = q(".track button"),
    sizeButton = q(".rtop button");
  const caption = [q(".filmType"), q(".caption h3"), q(".caption p")];
  let playing = !reduce.matches,
    visible = false,
    position = 0,
    previous = 0,
    reelFrame = 0,
    chapter = -1;
  let points = new Float32Array(0);
  function project(progress) {
    const w = film.clientWidth,
      h = film.clientHeight;
    if (!w || !h) return;
    const scale = min(2, devicePixelRatio || 1, 1760 / max(w, h));
    const W = Math.round(w * scale),
      H = Math.round(h * scale);
    if (film.width !== W || film.height !== H) {
      film.width = W;
      film.height = H;
    }
    pen.resetTransform();
    pen.clearRect(0, 0, W, H);
    const t = turn * progress,
      scene = progress * 4,
      fade = smooth(((scene % 1) - 0.55) / 0.45);
    const [mail, line, video, work] = [0, 1, 2, 3].map((i) =>
      i === Math.floor(scene)
        ? 1 - fade
        : i === (Math.floor(scene) + 1) % 4
          ? fade
          : 0,
    );
    const bands = w < 600 ? 54 : 84,
      steps = w < 600 ? 144 : 184;
    if (points.length !== bands * steps * 2)
      points = new Float32Array(bands * steps * 2);
    const tilt = 0.19 + 0.32 * sin(2 * t + 0.45),
      spin = -0.27 + 0.27 * sin(t + 0.3) + 0.25 * cos(3 * t + 1),
      yaw = 0.34 * sin(2 * t - 0.8);
    let left = Infinity,
      right = -Infinity,
      up = Infinity,
      down = -Infinity,
      index = 0;
    for (let i = 0; i < bands; i++) {
      const b = i / (bands - 1) - 0.5,
        phase =
          (0.55 * mail + 0.88 * line + 0.41 * video + 0.52 * work) * turn * b +
          t * 2;
      for (let j = 0; j < steps; j++) {
        const a = (turn * j) / steps + b * (0.18 + 0.58 * video + 0.32 * work);
        const r =
          0.99 +
          0.29 * cos(2 * a + phase) +
          0.09 * cos(3 * a + t * 3) +
          work * 0.31 * cos(5 * a - t * 2 + b);
        const x =
          cos(a) * r * (1.13 + 0.23 * mail + 0.14 * video) +
          0.14 * b * sin(2 * a) +
          0.17 * work * cos(2 * a);
        const y =
          sin(a) *
            r *
            (0.45 * mail + 0.97 * line + 0.08 * video + 0.85 * work) +
          (0.36 * mail + 0.64 * video) * sin(2 * a) +
          (0.13 * work + 0.08 * line) * cos(3 * a) +
          (0.13 + 0.23 * video) * sin(2 * a + phase) +
          0.24 * b;
        const z =
          0.44 * sin(2 * a + phase) +
          0.23 * sin(3 * a - t) +
          0.72 * sin(a) * (mail + video) +
          0.33 * cos(3 * a) * work +
          0.13 * sin(3 * a) * line;
        const rx = x * cos(yaw) + z * sin(yaw),
          rz = z * cos(yaw) - x * sin(yaw),
          ry = y * cos(tilt) - rz * sin(tilt);
        const perspective = 4.7 / (4.7 - y * sin(tilt) - rz * cos(tilt));
        const u = (rx * cos(spin) - ry * sin(spin)) * perspective,
          v = (ry * cos(spin) + rx * sin(spin)) * perspective;
        points[index++] = u;
        points[index++] = v;
        left = min(left, u);
        right = max(right, u);
        up = min(up, v);
        down = max(down, v);
      }
    }
    const fit = min((0.9 * W) / (right - left), (0.83 * H) / (down - up)),
      sx = min(fit * 1.32, (0.9 * W) / (right - left)),
      sy = min(fit * 1.12, (0.76 * H) / (down - up));
    pen.save();
    pen.translate(
      W * 0.5 - ((right + left) * sx) / 2,
      H * 0.435 - ((down + up) * sy) / 2,
    );
    pen.strokeStyle = "#fff";
    pen.lineJoin = "round";
    pen.globalCompositeOperation = "lighter";
    index = 0;
    for (let i = 0; i < bands; i++) {
      const f = i / (bands - 1),
        edge = !i || i === bands - 1;
      const glow =
        0.25 +
        0.4 *
          ((1 + cos(3 * turn * f + t * 2 + 1.2 * sin(turn * f + t))) / 2) ** 2;
      pen.beginPath();
      for (let j = 0; j < steps; j++)
        pen.lineTo(points[index++] * sx, points[index++] * sy);
      pen.closePath();
      pen.globalAlpha = edge ? 0.84 : glow;
      pen.lineWidth = (edge ? 1.08 : 0.66) * scale;
      pen.stroke();
      if (i % 9 === 0) {
        pen.lineWidth = 6 * scale;
        pen.globalAlpha = 0.051 * glow;
        pen.stroke();
      }
    }
    pen.restore();
    const gradient = pen.createLinearGradient(0, 0, W, 0);
    gradient.addColorStop(0, "#acbacb");
    gradient.addColorStop(0.19 + 0.14 * cos(t), "#edf7ff");
    gradient.addColorStop(0.47 + 0.12 * sin(t * 2), "#b6c1d4");
    gradient.addColorStop(0.76 + 0.1 * sin(t * 3), "#f1f8ff");
    gradient.addColorStop(1, "#adbacc");
    pen.globalCompositeOperation = "source-in";
    pen.fillStyle = gradient;
    pen.fillRect(0, 0, W, H);
    pen.globalCompositeOperation = "source-over";
  }
  function paint() {
    const active = Math.floor(position / 5000);
    if (active !== chapter) {
      chapter = active;
      caption.forEach((el, i) => (el.textContent = chapters[active][i]));
    }
    const seconds = Math.floor(position / 1000);
    track.value = Math.floor(position);
    track.setAttribute("aria-valuetext", seconds + "秒");
    track.style.background =
      "linear-gradient(to right,white " +
      position / 200 +
      "%,#545454 " +
      position / 200 +
      "%)";
    q(".track span").textContent =
      "00:" + String(seconds).padStart(2, "0") + " / 00:20";
    project(position / 20000);
  }
  function tick(ms) {
    if (!previous) previous = ms;
    if (ms - previous >= 33) {
      position = (position + min(ms - previous, 500)) % 20000;
      previous = ms;
      paint();
    }
    reelFrame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(reelFrame);
    previous = 0;
    toggle.textContent = playing ? "Ⅱ　PAUSE" : "▷　PLAY";
    toggle.setAttribute("aria-label", playing ? "一時停止" : "再生");
    if (visible && !document.hidden) {
      paint();
      if (playing) reelFrame = requestAnimationFrame(tick);
    }
  }
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      sync();
    },
    { threshold: 0.01 },
  ).observe(player);
  new ResizeObserver(() => {
    if (visible) paint();
  }).observe(film);
  document.addEventListener("visibilitychange", sync);
  reduce.addEventListener("change", () => {
    stopFollowing();
    playing = !reduce.matches;
    changed();
    sync();
  });
  toggle.onclick = () => {
    playing = !playing;
    sync();
  };
  track.oninput = () => {
    position = Number(track.value);
    paint();
  };
  function full(on) {
    player.classList.toggle("wide", on);
    sizeButton.textContent = on ? "{ CLOSE }" : "{ FULL SCREEN }";
    sizeButton.setAttribute("aria-pressed", on);
    for (const el of document.querySelectorAll(
      "main > :not(#reel),body > header,body > footer,.backtop",
    ))
      el.inert = on;
  }
  sizeButton.onclick = () => full(!player.classList.contains("wide"));
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && player.classList.contains("wide")) full(false);
  });
})();
