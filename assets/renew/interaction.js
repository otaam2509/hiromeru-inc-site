(() => {
  "use strict";
  const q = (s) => document.querySelector(s);
  const all = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const intro = q(".intro");
  function startIntro() {
    try {
      if (
        location.hash ||
        reduce.matches ||
        sessionStorage.getItem("hiromeru-started")
      )
        return intro.remove();
      sessionStorage.setItem("hiromeru-started", "yes");
    } catch {
      return intro.remove();
    }
    const start = performance.now();
    function count(t) {
      const amount = Math.min(1, Math.max(0, (t - start) / 740));
      intro.firstElementChild.textContent = String(
        Math.round(100 * (1 - (1 - amount) ** 2)),
      ).padStart(3, "0");
      if (amount < 1) requestAnimationFrame(count);
    }
    requestAnimationFrame(count);
    setTimeout(() => intro.remove(), 1300);
  }
  startIntro();
  const markScroll = () =>
    document.body.classList.toggle("scrolled", scrollY > 60);
  markScroll();
  addEventListener("scroll", markScroll, { passive: true });
  if ("IntersectionObserver" in window && !reduce.matches) {
    const reveal = new IntersectionObserver(
      (entries, observer) => {
        for (const { isIntersecting, target } of entries)
          if (isIntersecting) {
            target.classList.add("on");
            observer.unobserve(target);
          }
      },
      { rootMargin: "0px 0px -5% 0px" },
    );
    all("[data-reveal]").forEach((el) => reveal.observe(el));
    document.documentElement.classList.add("reveal-enabled");
  }

  const panel = q("dialog"),
    mount = q("#drawerContent");
  function present(id, name) {
    mount.replaceChildren(q("#" + id).content.cloneNode(true));
    panel.className = "drawer " + (id === "menu" ? "menu" : "detail");
    panel.setAttribute("aria-label", name);
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    panel.querySelector(".close").focus({ preventScroll: true });
  }
  q(".menuOpen").addEventListener("click", () => present("menu", "メニュー"));
  all(".story").forEach((story, index) => (story.dataset.story = index));
  document.addEventListener("click", (event) => {
    const { target } = event;
    const story = target.closest("[data-story]");
    if (story) present("case-" + story.dataset.story, "業種別の活用例");
    else if (panel.open && (target === panel || target.closest(".close,a")))
      panel.close();
  });
  panel.addEventListener("close", () => mount.replaceChildren());
  q(".backtop").onclick = () =>
    scrollTo({ top: 0, behavior: reduce.matches ? "instant" : "smooth" });
  const toggles = all(".servicehead button");
  function expand(current) {
    for (const toggle of toggles) {
      const open = toggle === current;
      toggle.setAttribute("aria-expanded", open);
      const block = document.getElementById(
        toggle.getAttribute("aria-controls"),
      );
      block.setAttribute("aria-hidden", !open);
      block.inert = !open;
    }
  }
  toggles.forEach((toggle) =>
    toggle.addEventListener("click", () =>
      expand(toggle.getAttribute("aria-expanded") === "true" ? null : toggle),
    ),
  );
  function checkFragment() {
    const target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    if (target.matches("details")) target.open = true;
    const service = target.closest(".serviceList article");
    if (service) expand(service.querySelector("button"));
  }
  checkFragment();
  addEventListener("hashchange", checkFragment);
  const clock = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
  });
  function updateClock() {
    q("footer .details span").textContent = clock.format(new Date()) + " JST";
  }
  updateClock();
  setInterval(updateClock, 30000);
})();
