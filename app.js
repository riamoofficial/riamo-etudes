(() => {
  "use strict";
  const D = window.RIAMO, K = "riamo:v1";
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const FIELDS = ["type","tpl","name","title","email","phone","city","summary","exp","edu","skills","langs","company","recipient","job"];
  const blank = () => FIELDS.reduce((o, k) => (o[k] = "", o), {type:"cv", tpl:"classique"});
  let S = {tab:"quiz", best:0, card:0, form:blank()};
  try {
    const r = JSON.parse(localStorage.getItem(K));
    if (r && typeof r === "object") S = Object.assign(S, r, {form:Object.assign(blank(), r.form || {})});
  } catch (e) {}

  function save() {
    try { localStorage.setItem(K, JSON.stringify(S)); $("#saved").textContent = "Sauvegardé ✓ " + new Date().toLocaleTimeString("fr-FR"); }
    catch (e) { $("#saved").textContent = "Sauvegarde locale indisponible."; }
  }

  function setTab(t) {
    S.tab = t;
    $$(".tab").forEach(b => b.setAttribute("aria-selected", String(b.dataset.tab === t)));
    $$(".panel").forEach(p => { p.hidden = p.id !== "p-" + t; });
    save();
  }
  $$(".tab").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tab)));

  /* QUIZ */
  let qi = 0, score = 0, locked = false;
  function quiz() {
    const box = $("#quiz"), n = D.quiz.length;
    if (qi >= n) {
      if (score > S.best) { S.best = score; save(); }
      box.innerHTML = '<p class="big">Score : ' + score + "/" + n + '</p><p>Meilleur score : ' + S.best + "/" + n + '</p><button class="btn" id="qr">Recommencer</button>';
      $("#qr").onclick = () => { qi = 0; score = 0; quiz(); };
      return;
    }
    const q = D.quiz[qi]; locked = false;
    box.innerHTML = '<p class="muted">Question ' + (qi + 1) + "/" + n + "</p><h2>" + esc(q.q) + '</h2><div class="opts">' +
      q.o.map((o, i) => '<button class="opt" data-i="' + i + '">' + esc(o) + "</button>").join("") +
      '</div><p id="fb" class="fb" aria-live="polite"></p>';
    const opts = $$("#quiz .opt");
    opts.forEach(b => b.onclick = () => {
      if (locked) return; locked = true;
      const i = Number(b.dataset.i);
      if (i === q.a) { score++; b.classList.add("ok"); } else { b.classList.add("ko"); opts[q.a].classList.add("ok"); }
      $("#fb").innerHTML = esc(q.e) + ' <button class="btn" id="qn">' + (qi + 1 < n ? "Suivante" : "Résultat") + "</button>";
      $("#qn").onclick = () => { qi++; quiz(); };
    });
  }

  /* FLASHCARDS */
  let flip = false;
  function card() {
    const n = D.cards.length;
    S.card = (S.card % n + n) % n;
    const c = D.cards[S.card], el = $("#cardface");
    el.textContent = flip ? c.b : c.f;
    el.classList.toggle("back", flip);
    $("#cardcount").textContent = "Carte " + (S.card + 1) + "/" + n + (flip ? " · réponse" : " · cliquez pour retourner");
    save();
  }
  $("#cardface").onclick = () => { flip = !flip; card(); };
  $("#cnext").onclick = () => { S.card++; flip = false; card(); };
  $("#cprev").onclick = () => { S.card--; flip = false; card(); };
  $("#cshuf").onclick = () => {
    for (let i = D.cards.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [D.cards[i], D.cards[j]] = [D.cards[j], D.cards[i]]; }
    S.card = 0; flip = false; card();
  };

  /* CV / LETTRE */
  const list = t => {
    const a = String(t || "").split("\n").map(x => x.trim()).filter(Boolean);
    return a.length ? "<ul>" + a.map(x => "<li>" + esc(x) + "</li>").join("") + "</ul>" : "";
  };
  const sec = (title, html) => html ? "<h3>" + title + "</h3>" + html : "";
  function docHtml(f) {
    const contact = [f.email, f.phone, f.city].filter(Boolean).map(esc).join(" · ");
    const head = "<header><h2>" + esc(f.name || "Prénom Nom") + '</h2><p class="role">' + esc(f.title) + "</p><p>" + contact + "</p></header>";
    if (f.type === "lettre") {
      const date = new Date().toLocaleDateString("fr-FR", {day:"numeric", month:"long", year:"numeric"});
      const sk = f.skills.split("\n").map(x => x.trim()).filter(Boolean).join(", ");
      return head + '<p class="right">' + esc(f.city || "Ville") + ", le " + date + "</p>" +
        "<p><strong>" + esc(f.company || "Entreprise") + "</strong><br>" + esc(f.recipient || "À l'attention du responsable du recrutement") + "</p>" +
        "<p><strong>Objet :</strong> Candidature – " + esc(f.job || "poste visé") + "</p><p>Madame, Monsieur,</p>" +
        "<p>" + esc(f.summary || "Présentez en 3 à 4 lignes votre motivation et ce qui vous relie à l'entreprise.") + "</p>" +
        (sk ? "<p>Mes compétences clés : " + esc(sk) + ".</p>" : "") +
        "<p>Je serais ravi(e) de vous rencontrer pour échanger sur ma candidature.</p><p>Cordialement,<br>" + esc(f.name) + "</p>";
    }
    return head + (f.summary ? "<p>" + esc(f.summary) + "</p>" : "") +
      sec("Expériences", list(f.exp)) + sec("Formation", list(f.edu)) +
      sec("Compétences", list(f.skills)) + sec("Langues", list(f.langs));
  }
  function updateCV() {
    const f = S.form, p = $("#preview");
    p.className = "doc t-" + f.tpl;
    p.innerHTML = docHtml(f);
    $$(".only-cv").forEach(e => e.hidden = f.type !== "cv");
    $$(".only-lettre").forEach(e => e.hidden = f.type !== "lettre");
  }
  FIELDS.forEach(k => {
    const el = $("#f-" + k);
    el.value = S.form[k];
    el.addEventListener("input", () => { S.form[k] = el.value; updateCV(); save(); });
  });
  $("#reset").onclick = () => {
    if (!confirm("Effacer tous les champs ?")) return;
    S.form = blank();
    FIELDS.forEach(k => { $("#f-" + k).value = S.form[k]; });
    updateCV(); save();
  };
  $("#print").onclick = () => window.print();
  $("#copy").onclick = async () => {
    const text = $("#preview").innerText, msg = $("#copied");
    try { await navigator.clipboard.writeText(text); msg.textContent = "Copié dans le presse-papiers ✓"; }
    catch (e) {
      const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); msg.textContent = "Copié ✓"; } catch (err) { msg.textContent = "Copie impossible : sélectionnez le texte manuellement."; }
      t.remove();
    }
  };

  quiz(); card(); updateCV(); setTab(S.tab);
})();
