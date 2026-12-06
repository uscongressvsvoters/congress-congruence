// Small shared script for every page: the coverage line in the footer, and the list of
// surveys loaded on the Sources page. Pages work without it; these are additions.
(() => {
  const API = "/api";
  const $ = id => document.getElementById(id);
  const longDate = iso => new Date(iso + "T12:00:00").toLocaleDateString("en-US",
    { month: "long", day: "numeric", year: "numeric" });
  const ordinal = n => n + ((n % 100 >= 11 && n % 100 <= 13) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"));
  const CADENCE = { house: "checked every 2 hours",
                    senate: "checked daily; see Sources for where each vote comes from" };

  async function getJSON(path) {
    const res = await fetch(API + path);
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }

  // "Voting records go back to the 1st Congress in 1789. Every vote from the 93rd Congress (January 3,
  // 1973) through the 119th is here in full; earlier votes are in the historical record. House votes
  // through ..." The 1789-1972 votes live in their own section (/history/), so they get a link.
  function coverageParts(data) {
    if (!data.length) return null;
    const first = data.reduce((a, d) => d.first_vote < a.first_vote ? d : a);
    const lo = Math.min(...data.map(d => d.first_congress)), hi = Math.max(...data.map(d => d.latest_congress));
    const span = lo === hi ? `the ${ordinal(lo)} Congress (from ${longDate(first.first_vote)})`
      : `the ${ordinal(lo)} Congress (${longDate(first.first_vote)}) through the ${ordinal(hi)}`;
    const through = ["house", "senate"].map(ch => {
      const rows = data.filter(d => d.chamber === ch);
      if (!rows.length) return null;
      const latest = rows.map(d => d.latest_vote).sort().at(-1);
      return `${ch === "house" ? "House" : "Senate"} votes through ${longDate(latest)} (${CADENCE[ch]})`;
    }).filter(Boolean);
    const firstYear = Number(first.first_vote.slice(0, 4));
    return { before: `Voting records go back to the 1st Congress in 1789. Every vote from ${span} is here in full; ` +
                     `votes from 1789 to ${firstYear - 1} are in `,
             after: `. ${through.join("; ")}.`,
             latest: `Votes through ${longDate(data.map(d => d.latest_vote).sort().at(-1))}, with records back to 1789.` };
  }

  getJSON("/v1/health").then(({ data }) => {
    const parts = coverageParts(data);
    if (!parts) return;
    for (const el of document.querySelectorAll("#site-coverage, [data-coverage]")) {
      if (el.hasAttribute("data-short")) {        // the footer: just how fresh the votes are
        el.textContent = parts.latest;
        continue;
      }
      const link = document.createElement("a");
      link.href = "/history/";
      link.textContent = "the historical record";
      el.replaceChildren(parts.before, link, parts.after);
    }
  }).catch(() => {});

  // Header search: suggestions as you type; Enter or a click opens the member's page.
  // Keyboard: Up/Down move through suggestions, Enter opens, Escape closes.
  const input = $("site-q"), list = $("site-q-list");
  const nameTag = n => (n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const memberHref = m => `index.html#${m.state || "member"}/${m.bioguide_id}_${nameTag(m.name)}`;
  const hidden = () => document.documentElement.hasAttribute("data-party-blind");
  const describe = m => (m.former ? "Former " : "") +
    (m.chamber === "senate" ? `${m.former ? "senator" : "Senator"}, ${m.state}` : `${m.former ? "representative" : "Representative"}, ${m.seat}`) +
    (hidden() ? "" : ` · ${m.party}`);
  if (input && list) {
    let results = [], active = -1, timer = null, lastQuery = "";
    const close = () => { list.hidden = true; input.setAttribute("aria-expanded", "false");
                          input.removeAttribute("aria-activedescendant"); active = -1; };
    const highlight = i => {
      active = i;
      [...list.children].forEach((li, k) => li.setAttribute("aria-selected", String(k === i)));
      if (i >= 0 && list.children[i]) {
        input.setAttribute("aria-activedescendant", list.children[i].id);
        list.children[i].scrollIntoView({ block: "nearest" });
      }
    };
    const show = (members, query) => {
      // Members first, then always a last option: search votes and survey questions for the words.
      const option = (i, text, sub, href) => {
        const li = document.createElement("li");
        li.id = `site-q-opt-${i}`; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false");
        li.append(text);
        if (sub) { const small = document.createElement("small"); small.textContent = sub; li.append(small); }
        li.addEventListener("mousedown", e => { e.preventDefault(); location.href = href; });
        return li;
      };
      const everything = `search.html?q=${encodeURIComponent(query)}`;
      results = [...members.map(m => memberHref(m)), everything];
      list.replaceChildren(...members.map((m, i) => option(i, m.name, describe(m), memberHref(m))),
        option(members.length, `Search votes and survey questions for “${query}”`,
               members.length ? null : "No member’s name matches", everything));
      list.hidden = false; input.setAttribute("aria-expanded", "true"); active = -1;
    };
    input.addEventListener("input", () => {
      clearTimeout(timer);
      const query = input.value.trim();
      if (query.length < 2) { close(); return; }
      timer = setTimeout(() => {
        lastQuery = query;
        getJSON(`/v1/search?only=members&q=${encodeURIComponent(query)}`)
          .then(({ members }) => { if (query === lastQuery && input.value.trim() === query) show(members, query); })
          .catch(close);
      }, 180);
    });
    input.addEventListener("keydown", e => {
      if (list.hidden) return;
      if (e.key === "ArrowDown") { e.preventDefault(); highlight(Math.min(active + 1, results.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); highlight(Math.max(active - 1, 0)); }
      else if (e.key === "Escape") { close(); }
      else if (e.key === "Enter") {
        // A highlighted option, or the only member found; otherwise the form opens the Search page.
        const pick = active >= 0 ? results[active] : (results.length === 2 ? results[0] : null);
        if (pick) { e.preventDefault(); location.href = pick; }
      }
    });
    input.addEventListener("blur", () => setTimeout(close, 100));
  }

  // Party-blind switch in the header. Pages and the member panel listen for "cc-party-blind" and
  // redraw; anything marked class="party" is hidden by the stylesheet straight away.
  const blind = $("party-blind");
  if (blind) {
    blind.checked = document.documentElement.hasAttribute("data-party-blind");
    blind.addEventListener("change", () => {
      document.documentElement.toggleAttribute("data-party-blind", blind.checked);
      try { localStorage.setItem("cc-party-blind", blind.checked ? "1" : "0"); } catch { /* not remembered */ }
      window.dispatchEvent(new CustomEvent("cc-party-blind", { detail: { hidden: blind.checked } }));
    });
  }

  // Email addresses: written in pages as "contact (at) example.org" so they aren't harvested from the
  // page source; turned into links here. data-email holds the part before the @.
  for (const span of document.querySelectorAll("[data-email]")) {
    const domain = span.textContent.split("(at)")[1]?.trim();
    if (!domain) continue;
    const address = `${span.getAttribute("data-email")}@${domain}`;
    const a = document.createElement("a");
    a.href = `mailto:${address}`; a.textContent = address;
    span.replaceWith(a);
  }

  // Contact page feedback form. contact.html?member=C001098&name=Ted%20Cruz&from=<page> pre-fills
  // what it's about (the member panel's "Report an error" link does this); kind=data&rows=<n>&from=<page>
  // starts a request for a larger download than the buttons give (cards.js csvPair).
  const form = $("feedback-form");
  if (form) {
    form.hidden = false;
    const opened = Date.now();
    const p = new URLSearchParams(location.search);
    const context = { member: p.get("member") || "", member_name: p.get("name") || "",
                      page: p.get("from") || document.referrer || "" };
    if (p.get("kind") === "data") {
      const rows = parseInt(p.get("rows"), 10);
      form.kind.value = "data";
      const about = $("feedback-about");
      about.textContent = "About: a larger download. The link to the list you were on, with its filters, is sent with your message.";
      about.hidden = false;
      if (!form.message.value) form.message.value =
        `I'd like ${rows > 0 ? `all ${rows.toLocaleString()} rows` : "every row"} of this list as a CSV file.\n\n` +
        (context.page ? `The list: ${context.page}\n\n` : "") + "What I'll use it for (optional): ";
    } else if (context.member) {
      form.kind.value = "error";
      const about = $("feedback-about");
      about.textContent = `About: ${context.member_name || context.member}` +
        (context.page ? ` (sent with a link to the page you were on)` : "");
      about.hidden = false;
    }
    // A larger download is sent back by email, so for that one the address is required.
    const need = $("reply-need");
    const syncReply = () => {
      const data = form.kind.value === "data";
      form.reply_to.required = data;
      need.textContent = data ? "(needed, so we can send you the file)" : "(optional)";
    };
    form.kind.addEventListener("change", syncReply);
    syncReply();
    const status = form.querySelector(".form-status"), button = form.querySelector("button");
    form.addEventListener("submit", async e => {
      e.preventDefault();
      status.className = "form-status";
      if (form.message.value.trim().length < 5) { status.textContent = "Please write a little more."; status.classList.add("bad"); form.message.focus(); return; }
      if (form.kind.value === "data" && !form.reply_to.value.trim()) {
        status.textContent = "Please give your email, so we can send you the file."; status.classList.add("bad"); form.reply_to.focus(); return;
      }
      button.disabled = true; status.textContent = "Sending…";
      try {
        const res = await fetch(`${API}/v1/feedback`, { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: form.kind.value, message: form.message.value, reply_to: form.reply_to.value.trim(),
            website: form.website.value, seconds_open: (Date.now() - opened) / 1000, ...context }) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) throw new Error(out.message || "Your message couldn't be sent just now. Please use email instead.");
        const replying = form.reply_to.value.trim();
        form.reset(); syncReply();
        status.textContent = "Thank you. Your message was sent to our inbox." +
          (out.copy_sent === true ? ` A copy is on its way to ${replying}; reply to it if you'd like to add anything. ` +
             "If it isn't in your inbox in a few minutes, check your spam or junk folder."
           : out.copy_sent === false ? " We couldn't send you a copy just now, but we have your message and will reply to the address you gave."
           : replying ? " We'll reply to the address you gave." : "");
      } catch (err) {
        status.textContent = err.message; status.classList.add("bad");
      } finally { button.disabled = false; }
    });
  }

  // Sources page: one row per survey loaded, under its organization's section.
  const lists = document.querySelectorAll("[data-surveys]");
  if (lists.length) {
    getJSON("/v1/surveys").then(({ surveys }) => {
      for (const box of lists) {
        const org = box.getAttribute("data-surveys");
        const mine = surveys.filter(s => s.organization === org);
        if (!mine.length) { box.textContent = "None loaded yet."; continue; }
        const link = (href, text) => href ? `<a href="${href}">${text}</a>` : "";
        const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
        box.innerHTML = `<table class="survey-table"><thead><tr><th>Survey</th><th>Interviewed</th>
          <th>Who was asked</th><th>People surveyed</th><th>Questions compared</th><th>Links</th></tr></thead><tbody>${
          mine.map(s => `<tr><td>${esc(s.title)}</td><td>${esc(s.fielded || "")}</td>
            <td>${{ adults: "Adults", registered_voters: "Registered voters", residents: "Residents",
                    voters: "Voters (votes cast)" }[s.asked] || ""}</td>
            <td>${s.kind === "ballot" ? "voters in each state (certified results)"
                  : s.respondents ? s.respondents.toLocaleString() : "see the survey"}</td>
            <td>${s.items}</td>
            <td>${[link(s.about_url, "About"), link(s.guide_url, "Questions asked"), link(s.dataset_url, "Data")]
                   .filter(Boolean).join(" · ")}</td></tr>`).join("")}</tbody></table>`;
      }
    }).catch(() => { for (const box of lists) box.textContent = "The survey list couldn't be loaded just now."; });
  }
})();

// Who answered a survey, beside the Census: one table per survey, for the nation (Sources page,
// <div data-who-answered="<organization>">) or a state (the state page calls CCWho.render).
(() => {
  const LABELS = {
    sex: ["Sex", { female: "Women", male: "Men", other: "Another answer (e.g. non-binary)" }],
    age: ["Age", { "18_34": "18 to 34", "35_44": "35 to 44", "45_64": "45 to 64", "65_plus": "65 and over" }],
    race: ["Race and ethnicity", { hispanic: "Hispanic (any race)", white: "White, not Hispanic", black: "Black, not Hispanic",
                                   asian: "Asian, not Hispanic", other: "Another race, or more than one" }],
    education: ["Education", { hs_or_less: "High school or less", some_college: "Some college or an associate degree",
                               ba_plus: "Bachelor's degree or more" }],
  };
  const make = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, v);
    for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) n.append(k);
    return n;
  };
  const pct = v => v === null || v === undefined ? "–" : `${v.toFixed(1).replace(/\.0$/, "")}%`;
  const where = area => area === "US" ? "the country" : "the state";

  // p: one survey from /v1/respondents or /v1/states (dimensions with groups); area: "US" or a state code.
  function render(p, area) {
    const people = Math.max(...p.dimensions.map(d => d.people));
    const census = p.census_year ? `Adults living in ${where(area)} (Census, ${p.census_year})` : "Adults living there (Census)";
    // Narrow screens: short headings; the full meaning is in the note under the table.
    const table = make("table", { class: "data-table who-table" },
      make("thead", {}, make("tr", {}, make("th", { scope: "col" }, "Group"), make("th", { scope: "col" }, census),
        make("th", { scope: "col" }, "Answered (people)"), make("th", { scope: "col" }, "After weighting"))),
      p.dimensions.map(d => make("tbody", {},
        make("tr", { class: "who-dim" }, make("th", { scope: "rowgroup", colspan: "4" }, LABELS[d.dimension]?.[0] || d.dimension,
          make("span", { class: "meta" }, ` · ${d.people.toLocaleString()} answered`))),
        d.groups.map(g => make("tr", {},
          make("th", { scope: "row" }, LABELS[d.dimension]?.[1][g.group] || g.group),
          make("td", {}, g.census_pct === null ? make("span", { class: "meta" }, "not counted separately") : pct(g.census_pct)),
          make("td", {}, pct(g.raw_pct), make("div", { class: "meta" }, g.respondents.toLocaleString())),
          make("td", {}, pct(g.weighted_pct)))))));
    const notes = make("p", { class: "meta" },
      "“Answered” counts each person once (the number of people is under each share). “After weighting” is the ",
      "mix the survey's own weights give, which its figures and our estimates use. The weights can only correct for traits like these ",
      "that were measured; they can't make up for people who answered differing in other ways (for example, being ",
      "more interested in politics). ",
      p.census_year ? `Census figures are adults 18 and over (${p.census_source}); its counts of Black and Asian ` +
        "adults include the few who are also Hispanic, whom the surveys count as Hispanic. " : "Census figures aren't loaded yet. ",
      people < 300 ? `Only ${people.toLocaleString()} people here answered, so these shares are rough. ` : "",
      make("a", { href: "sources.html#who-answered" }, "How respondents were found"), ".");
    return make("details", { class: "more who-answered" },
      make("summary", {}, `Who answered ${p.title || p.survey}${area === "US" ? ", nationwide" : " here"} (${people.toLocaleString()} people)`),
      make("div", { class: "table-scroll" }, table), notes);
  }
  window.CCWho = { render };

  const boxes = document.querySelectorAll("[data-who-answered]");
  if (!boxes.length) return;
  fetch("/api/v1/respondents?area=US").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(({ surveys }) => {
    for (const box of boxes) {
      const mine = surveys.filter(s => s.organization === box.getAttribute("data-who-answered"));
      box.replaceChildren(...(mine.length ? mine.map(p => render(p, "US"))
        : [make("p", { class: "note" }, "Not loaded yet.")]));
    }
  }).catch(() => { for (const box of boxes) box.replaceChildren(make("p", { class: "note" }, "This couldn't be loaded just now.")); });
})();

// The installed app (added to a home screen): a Back button, since there's no browser bar, and the
// offline helper (sw.js), which keeps copies of viewed pages on this device only.
(() => {
  const app = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const back = document.querySelector(".app-back");
  if (app && back && history.length > 1) back.hidden = false;
  if (app) document.documentElement.classList.add("installed-app");   // hides "Get the app" (older iPhones)
  // Where the browser offers its own install prompt (Chrome and Edge on Android and computers), the
  // header's "Get the app" button opens it directly; elsewhere the button goes to the instructions page.
  let offer = null;
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e; });
  addEventListener("appinstalled", () => { offer = null; document.documentElement.classList.add("installed-app"); });
  document.querySelector(".app-btn")?.addEventListener("click", async e => {
    if (!offer) return;
    e.preventDefault();
    const shown = offer; offer = null;
    shown.prompt();
    try { await shown.userChoice; } catch { /* closed */ }
  });
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost"))
    addEventListener("load", () => navigator.serviceWorker.register("/sw.js").catch(() => {}));
})();
