/* The reading pages work from disk. No network requests or tracking. */
(() => {
  const page = document;
  const by = id => page.getElementById(id);
  const all = selector => [...page.querySelectorAll(selector)];
  const names = {
    stallion: "Jon’s Stallion. The bright star at the eye is Eta Herculis.",
    stars: "Seven stars in Hercules. Pick either name to see a drawing.",
    lord: "Ygritte’s Horned Lord. Eta Herculis now tips the staff."
  };
  const show = key => {
    by("seven").dataset.pattern = key;
    for (const b of all("[data-show]")) b.setAttribute("aria-pressed", String(b.dataset.show === key));
    by("reading").textContent = names[key];
  };
  for (const button of all("[data-show]")) {
    button.addEventListener("click", () => show(button.dataset.show));
    button.addEventListener("keydown", event => {
      if (!["ArrowLeft","ArrowRight"].includes(event.key)) return;
      event.preventDefault();
      const order = Object.keys(names);
      const n = (order.indexOf(button.dataset.show) + (event.key === "ArrowRight" ? 1 : 2)) % 3;
      show(order[n]);
      all("[data-show]")[n].focus();
    });
  }
  const clock = by("clock");
  if (clock) {
    const update = () => {
      for (const group of all("[data-clock]")) group.hidden = group.dataset.clock !== clock.value;
    };
    clock.addEventListener("change", update);
    window.addEventListener("pageshow", update);
    update();
  }
  for (const button of all(".print")) button.addEventListener("click", () => window.print());
  const links = all(".contents a");
  if (links.length) {
    const updateReading = () => {
      let selected = links[0];
      for (const item of links) {
        const heading = by(item.hash.slice(1));
        if (heading && heading.getBoundingClientRect().top < Math.min(210,window.innerHeight/3)) selected = item;
      }
      for (const item of links) {
        if (item === selected) item.setAttribute("aria-current","location");
        else item.removeAttribute("aria-current");
      }
    };
    window.addEventListener("scroll",updateReading,{passive:true});
    window.addEventListener("resize",updateReading);
    updateReading();
  }
  if (by("observations")) {
    const form = page.querySelector(".filters");
    const normalize = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[‘’]/g,"'");
    const rows = all(".entry").map(row => [row,normalize(row.innerText || row.textContent)]);
    const update = () => {
      let count = 0;
      const terms = normalize(by("query").value.trim()).split(/\s+/);
      for (const [row,label] of rows) {
        const ok = terms.every(term => label.includes(term)) &&
          (!by("book").value || by("book").value === row.dataset.book) &&
          (!by("use").value || by("use").value === row.dataset.use);
        row.hidden = !ok;
        if (ok) count++;
      }
      by("count").textContent = count ? count+" of 97 "+(count === 1 ? "note" : "notes") : "No matching passages. Try a different word or show all.";
    };
    form.addEventListener("input", update);
    form.addEventListener("change", update);
    form.addEventListener("reset", () => queueMicrotask(update));
    form.addEventListener("submit", event => event.preventDefault());
    function goToTarget() {
      const row = by(location.hash.slice(1));
      if (row?.classList.contains("entry")) {
        if (row.hidden) form.reset();
        requestAnimationFrame(() => row.scrollIntoView({block:"center"}));
      }
    }
    window.addEventListener("hashchange",goToTarget);
    window.addEventListener("pageshow", () => {update(); goToTarget();});
    update(); goToTarget();
  }
})();
