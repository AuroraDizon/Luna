"use strict";
/* The button at the top that looks for a new version, and the small window that says when there is one. The app itself
   does the looking and the updating; every Solless app uses this same file.
     const t = TopUpdate({app, button, look, go, colors})
     look()     asks now, and gives {version} (or "" when this is the newest); it may throw, with words for people
     go()       starts the update; what: the words on that button ("Update now")
     t.is(v)    a new version is known: the button says so, and it's offered once, never while somebody is typing
     t.busy(s)  words instead of the button's own, while it's being fetched */
const TopUpdate = ({app, button, look, go, what = "Update now", text = "It’s checked first, and what you made stays.", colors = {}}) => {
  const told = app.toLowerCase().replace(/\W/g, "") + ".told", C = {back: "#12151f", ink: "#e8ebf3", soft: "#a7aebf", line: "#ffffff2b", main: "#dfe6f5", on: "#0a0c12", ...colors};
  let ready = "", typed = 0; addEventListener("keydown", () => typed = Date.now(), true);
  const kept = v => { try { return v === undefined ? localStorage.getItem(told) : localStorage.setItem(told, v); } catch { return null; } };
  const css = (e, s) => { Object.assign(e.style, s); return e; }, icon = !button.textContent.trim();
  const face = s => { button.title = s; button.setAttribute("aria-label", s); if (!icon) button.textContent = s; button.classList.toggle("news", !!ready); };
  function box(title, words, buttons){
    const doc = button.ownerDocument; // Luna's settings can be in a window of their own
    doc.querySelector("dialog.topupdate")?.close();
    const d = css(doc.createElement("dialog"), {margin: "auto", border: "1px solid " + C.line, borderRadius: "16px", padding: "22px 26px", width: "min(430px,90vw)", boxSizing: "border-box", background: C.back, color: C.ink, boxShadow: "0 20px 60px #000a", font: "inherit", fontSize: "16px", textAlign: "left"}); d.className = "topupdate"; d.setAttribute("aria-label", title);
    const h = css(doc.createElement("h2"), {margin: "0 0 10px", fontSize: "21px", fontWeight: "500", color: C.ink}), p = css(doc.createElement("p"), {margin: "0 0 18px", color: C.soft, lineHeight: "1.45"}), r = css(doc.createElement("div"), {display: "flex", gap: "8px", justifyContent: "flex-end", flexWrap: "wrap"}); h.textContent = title; p.textContent = words;
    for (const [t, f, main] of buttons){ const b = css(doc.createElement("button"), {font: "inherit", padding: "8px 18px", borderRadius: "99px", cursor: "pointer", border: "1px solid " + (main ? "transparent" : C.line), background: main ? C.main : "transparent", color: main ? C.on : C.ink}); b.type = "button"; b.textContent = t; if (main) b.autofocus = true; b.onclick = () => { d.close(); f?.(); }; r.append(b); }
    d.append(h, p, r); d.addEventListener("keydown", e => e.stopPropagation()); d.onclose = () => d.remove(); doc.body.append(d); d.showModal();
  }
  const offer = () => { kept(ready); box(`${app} ${ready} is out`, text, [["Later"], [what, go, true]]); };
  const soon = () => { if (!ready || kept() === ready) return; if (Date.now() - typed < 5000 || document.hidden || document.querySelector("dialog[open]")) return setTimeout(soon, 2000); offer(); };
  button.addEventListener("click", async () => { if (ready) return offer(); button.disabled = true; const was = button.title; face("Looking…");
    try { const v = await look(); if (v) { ready = v; face("Update to " + v); offer(); } else { face("Check for updates"); if (!ready) box("You have the newest version", `There’s nothing newer than this ${app}.`, [["Good", null, true]]); } }
    catch (e) { face(was); box("That didn’t work", e.message || "Is this device online?", [["OK", null, true]]); } finally { button.disabled = false; } });
  face("Check for updates");
  return {is(v){ v = v || ""; if (v === ready) return; ready = v; face(v ? "Update to " + v : "Check for updates"); if (v) setTimeout(soon, 1500); }, busy(s){ face(s || (ready ? "Update to " + ready : "Check for updates")); button.disabled = !!s; }};
};
if (typeof window !== "undefined") window.TopUpdate = TopUpdate;
