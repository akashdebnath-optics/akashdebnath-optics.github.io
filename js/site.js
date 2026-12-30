const menu = document.getElementById("menu"), menuBtn = document.querySelector(".menu-btn");
function setMenu(open) { menu.classList.toggle("open", open); menuBtn.setAttribute("aria-expanded", open); }
menuBtn.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });

// ---------- Publications ----------
function bibtex(p) {
  const swap = a => { const i = a.lastIndexOf(" "); return a.slice(i + 1) + ", " + a.slice(0, i); };
  const rows = [["title", p.title], ["author", p.authors.map(swap).join(" and ")], [p.type === "article" ? "journal" : "booktitle", p.venue],
    ["volume", p.volume], ["number", p.issue], ["pages", p.pages.replace("–", "--")], ["year", p.year], ["doi", p.doi]];
  return `@${p.type}{${p.key},\n` + rows.filter(r => r[1]).map(r => `  ${r[0]} = {${r[1]}}`).join(",\n") + "\n}";
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const t = document.createElement("textarea"); t.value = text; document.body.append(t); t.select();
    const ok = document.execCommand("copy"); t.remove(); return ok;
  }
}
const list = document.getElementById("pub-list");
for (const p of PAPERS) {
  const li = document.createElement("li"); li.className = "pub";
  const where = [p.venue, p.volume && (p.issue ? `${p.volume}(${p.issue})` : p.volume), p.pages].filter(Boolean).join(", ");
  li.innerHTML = `<span class="pub-year">${p.year}</span><div><h3><a href="https://doi.org/${p.doi}">${p.title}</a></h3>
    <p>${p.authors.join(", ").replace("A. Debnath", "<b>A. Debnath</b>")}</p><p>${where}</p></div><button class="cite">Copy BibTeX</button>`;
  const btn = li.querySelector(".cite");
  btn.addEventListener("click", async () => {
    btn.textContent = await copy(bibtex(p)) ? "Copied" : "Couldn’t copy"; setTimeout(() => btn.textContent = "Copy BibTeX", 1800);
  });
  list.append(li);
  const img = new Image(); img.alt = "Figure from the paper";
  img.onload = () => { li.classList.add("has-fig"); btn.before(img); };
  img.src = p.figure;
}

// ---------- Photos: real ones everywhere, empty slots only on your own computer ----------
const local = location.protocol === "file:" || ["localhost", "127.0.0.1"].includes(location.hostname);
const section = document.getElementById("photos"), gridEl = document.getElementById("photo-grid");
for (const p of PHOTOS) {
  const fig = document.createElement("figure"); if (p.wide) fig.className = "wide";
  gridEl.append(fig);
  const img = new Image(); img.alt = p.caption;
  img.onload = () => { fig.append(img); fig.insertAdjacentHTML("beforeend", `<figcaption>${p.caption}</figcaption>`); section.hidden = false; };
  img.onerror = () => {
    if (!local) return fig.remove();
    fig.innerHTML = `<div class="slot"><span>${p.want}</span><small>${p.file.split("/").pop()}</small></div>`; section.hidden = false;
  };
  img.src = p.file;
}
