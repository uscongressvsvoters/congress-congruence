// Shared pieces for pages that show survey questions (Search, Surveyed votes): small DOM helper,
// formatting, "recently viewed members", and the question card. Exposed as window.CC.
(() => {
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) n.setAttribute(k, v);
    for (const k of kids.flat(Infinity)) if (k != null && k !== false) n.append(k instanceof Node ? k : String(k));
    return n;
  };
  const date = iso => new Date(iso + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const pct = x => `${Math.round(x)}%`;
  const plural = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
  const chamberName = c => c === "senate" ? "Senate" : "House";
  const POS = { yea: "Yea", nay: "Nay", present: "Present", not_voting: "didn't vote" };
  const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  // Who a survey's figures come from (core.survey.asked).
  const ASKED = { adults: "adults", registered_voters: "registered voters", residents: "residents", voters: "voters" };
  const STORE = "cc-my-members";

  // "Recently viewed members": the members most recently opened on this device (kept only in this
  // browser). Not the visitor's own representatives: the site doesn't know where anyone lives.
  function myMembers() { try { return JSON.parse(localStorage.getItem(STORE)) || []; } catch { return []; } }
  function forgetMembers() { try { localStorage.removeItem(STORE); } catch { /* nothing stored */ } }

  function yourMembersLine(list) {
    if (!list?.length) return null;
    return el("p", {}, "Recently viewed members: ", list.map((m, i) => [i ? " · " : "", el("strong", {}, m.name), ` ${POS[m.position] || m.position}`]));
  }

  // The line above a list explaining "Recently viewed members", with a button to forget them.
  // onForget redraws the page. Returns null when no members have been viewed.
  function recentNote(onForget) {
    const mine = myMembers();
    if (!mine.length) return null;
    const clear = el("button", { type: "button" }, "forget");
    const box = el("p", { class: "mine" }, "Showing how members you recently viewed voted: ",
      el("strong", {}, mine.map(m => m.name).join(", ")),
      ". These are the last members you opened on this device, kept only in this browser. ", clear);
    clear.addEventListener("click", () => { forgetMembers(); box.remove(); onForget?.(); });
    return box;
  }

  function spreadLine(label, s) {
    if (!s) return null;
    const range = s.lowest_pct === s.highest_pct ? pct(s.lowest_pct) : `${pct(s.lowest_pct)} to ${pct(s.highest_pct)}`;
    return el("p", {}, `Support in the ${plural(s.areas, label.one, label.many)} surveyed: ${range}. `,
      `Clear majority in favor in ${s.support}, opposed in ${s.oppose}, too close to call in ${s.too_close}.`);
  }

  // A ballot measure: the share voting yes in each state that voted on it, and where it passed.
  function ballotLine(s) {
    if (!s) return null;
    const range = s.lowest_pct === s.highest_pct ? pct(s.lowest_pct) : `${pct(s.lowest_pct)} to ${pct(s.highest_pct)}`;
    return el("p", {}, `Yes vote in the ${plural(s.areas, "state", "states")} that voted on it: ${range}. `,
      s.oppose ? `Passed in ${s.support}, failed in ${s.oppose}.` : s.areas === 1 ? "It passed." : `Passed in all ${s.support}.`);
  }

  const detailHref = q => `surveyed.html?${new URLSearchParams({ survey: q.survey, item: q.item })}`;

  // A source that asks for its own credit (core.survey.credit; e.g. Yale Climate Opinion Maps): its
  // credit line, linked, beside each of its figures, and its legend and citations wherever they appear.
  const creditLink = c => c ? el("a", { href: c.url }, c.line) : null;
  function creditNote(c) {
    if (!c) return null;
    return el("p", { class: "meta credit" }, creditLink(c), /[.!?]$/.test(c.line) ? " " : ". ", c.legend || "",
      c.citations?.length ? [" Cite: ", c.citations.join(" ")] : "");
  }
  // The distinct credits among a list of figures (each source once).
  const creditsOf = list => [...new Map(list.filter(Boolean).map(c => [c.url + c.line, c])).values()];

  // One vote's line in a question card: what happened, and how members lined up with their areas.
  function voteSummary(v) {
    const m = v.members;
    const compared = m.with_majority + m.against_majority + m.too_close;
    return el("div", { class: "card-vote" },
      el("p", {}, el("strong", {}, `${chamberName(v.chamber)} vote`), `, ${date(v.date)}: ${v.question || ""} — ${v.result || ""} ${v.yea}–${v.nay}. `,
        v.support_side === "nay" ? "Voting Nay supported the proposal. " : "",
        el("a", { href: v.official_url }, "Official record")),
      v.match === "related"
        ? el("p", { class: "meta" }, "Related vote: close to, but not the same as, what was asked, so members aren't scored on it.")
        : compared
          ? el("p", { class: "tally" }, `Members compared with their own ${v.chamber === "senate" ? "state" : "district"}: `,
              el("strong", {}, m.with_majority.toLocaleString()), " voted with a clear majority, ",
              el("strong", {}, m.against_majority.toLocaleString()), " against one, and ",
              el("strong", {}, m.too_close.toLocaleString()), m.too_close === 1 ? " was" : " were", " in areas too close to call",
              m.not_surveyed ? `; ${plural(m.not_surveyed, "member's area wasn't", "members' areas weren't")} surveyed` : "",
              m.did_not_vote ? `; ${plural(m.did_not_vote, "member", "members")} didn't vote` : "", ".")
          : el("p", { class: "meta" }, "None of the members who voted represent an area this survey covered."),
      yourMembersLine(v.your_members));
  }

  // A survey question: wording, source, spread of support, each chamber's vote. opts.link adds
  // "See how every member voted" (the Surveyed votes detail view); opts.heading sets h2/h3.
  function questionCard(q, opts = {}) {
    return el("article", { class: "result question-card", id: `q-${q.survey}-${q.item}`.replace(/\s+/g, "-") },
      el(opts.heading || "h3", {}, opts.link ? el("a", { href: detailHref(q) }, q.question) : q.question),
      q.source.kind === "ballot"
        ? el("p", { class: "meta" }, `${q.source.title}`, q.source.fielded ? ` · voted ${q.source.fielded}` : "", " · ",
            el("a", { href: `sources.html#${slug(q.source.organization)}` }, "About ballot measures"))
        : el("p", { class: "meta" }, `${q.source.organization} · ${q.source.title}`, q.source.fielded ? ` · asked ${q.source.fielded}` : "",
            ASKED[q.source.asked] ? ` · asked of ${ASKED[q.source.asked]}` : "", " · ",
            el("a", { href: q.source.guide_url || `sources.html#${slug(q.source.organization)}` },
               q.source.guide_url ? "Survey questions" : "About this survey")),
      q.note ? el("p", { class: "meta" }, q.note) : null,
      creditNote(q.source.credit),
      q.source.kind === "ballot" ? ballotLine(q.spread.states) : [
        spreadLine({ one: "state", many: "states" }, q.spread.states),
        spreadLine({ one: "district", many: "districts" }, q.spread.districts)],
      q.votes.map(voteSummary),
      opts.link ? el("p", {}, el("a", { class: "more-link", href: detailHref(q) }, "See how every member voted →")) : null);
  }

  const STATE_NAMES = { AL:"Alabama",AK:"Alaska",AZ:"Arizona",AR:"Arkansas",CA:"California",CO:"Colorado",CT:"Connecticut",
    DE:"Delaware",FL:"Florida",GA:"Georgia",HI:"Hawaii",ID:"Idaho",IL:"Illinois",IN:"Indiana",IA:"Iowa",KS:"Kansas",
    KY:"Kentucky",LA:"Louisiana",ME:"Maine",MD:"Maryland",MA:"Massachusetts",MI:"Michigan",MN:"Minnesota",MS:"Mississippi",
    MO:"Missouri",MT:"Montana",NE:"Nebraska",NV:"Nevada",NH:"New Hampshire",NJ:"New Jersey",NM:"New Mexico",NY:"New York",
    NC:"North Carolina",ND:"North Dakota",OH:"Ohio",OK:"Oklahoma",OR:"Oregon",PA:"Pennsylvania",RI:"Rhode Island",
    SC:"South Carolina",SD:"South Dakota",TN:"Tennessee",TX:"Texas",UT:"Utah",VT:"Vermont",VA:"Virginia",WA:"Washington",
    WV:"West Virginia",WI:"Wisconsin",WY:"Wyoming",DC:"District of Columbia" };

  // One organization sometimes asks the same question, in the same week, in separate one-state polls
  // (UNH's States of Opinion Project: New Hampshire, Vermont, Rhode Island...). Those are put on one card,
  // each state's figure shown on its own line; nothing is pooled. Returns a list of questions and groups
  // (arrays of 2+ questions), in the order given.
  const pollState = q => q.source.kind !== "ballot" && q.spread?.states?.areas === 1 ? q.spread.states.state : null;
  function groupQuestions(questions) {
    const out = [], byKey = new Map();
    for (const q of questions) {
      if (!pollState(q)) { out.push(q); continue; }
      const key = [q.source.organization, q.question, q.note || "", q.source.fielded || "", q.source.asked || "",
                   q.votes.map(v => `${v.roll_call_id}:${v.match}:${v.support_side}`).sort().join(",")].join("|");
      const g = byKey.get(key);
      if (g) g.push(q); else { const n = [q]; byKey.set(key, n); out.push(n); }
    }
    return out.map(x => Array.isArray(x) && x.length === 1 ? x[0] : x);
  }

  const MAJORITY = s => s.support ? "clear majority in favor" : s.oppose ? "clear majority opposed" : "too close to call";
  function questionGroupCard(qs, opts = {}) {
    const q = qs[0];
    qs = [...qs].sort((a, b) => (STATE_NAMES[pollState(a)] || "").localeCompare(STATE_NAMES[pollState(b)] || ""));
    // Each vote once, with the members compared in each state added up (each state's members are
    // compared only with their own state's poll, so nobody is counted twice).
    const votes = q.votes.map(v => {
      const same = qs.map(x => x.votes.find(w => w.roll_call_id === v.roll_call_id)).filter(Boolean);
      const m = { not_surveyed: 0 };
      for (const k of ["with_majority", "against_majority", "too_close", "did_not_vote"])
        m[k] = same.reduce((t, w) => t + (w.members[k] || 0), 0);
      return { ...v, members: m };
    });
    return el("article", { class: "result question-card", id: `q-${q.survey}-${q.item}`.replace(/\s+/g, "-") },
      el(opts.heading || "h3", {}, q.question),
      el("p", { class: "meta" }, `${q.source.organization}`, q.source.fielded ? ` · asked ${q.source.fielded}` : "",
        ASKED[q.source.asked] ? ` · asked of ${ASKED[q.source.asked]}` : "", " · ",
        el("a", { href: `sources.html#${slug(q.source.organization)}` }, "About this source")),
      q.note ? el("p", { class: "meta" }, q.note) : null,
      creditNote(q.source.credit),
      el("p", {}, `Asked in ${qs.length} separate state polls, each shown on its own:`),
      el("ul", { class: "state-polls" }, qs.map(x => {
        const s = x.spread.states, d = x.spread.districts;
        return el("li", {}, el("strong", {}, STATE_NAMES[s.state] || s.state), `: ${pct(s.lowest_pct)} support, ${MAJORITY(s)}`,
          d && d.areas > 1 ? ` (its ${d.areas} districts: ${pct(d.lowest_pct)} to ${pct(d.highest_pct)})` : "", " · ",
          x.source.guide_url ? [el("a", { href: x.source.guide_url }, "Survey questions"), " · "] : "",
          el("a", { href: detailHref(x) }, "How members voted →"));
      })),
      votes.map(voteSummary));
  }

  const partiesHidden = () => document.documentElement.hasAttribute("data-party-blind");
  const ordinal = n => n + ((n % 100 >= 11 && n % 100 <= 13) ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th"));
  // #TX/C001098_Ted_Cruz: the ID opens the member; the name is there for people reading the link.
  const nameTag = n => (n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const memberHref = m => `index.html#${m.state || "member"}/${m.bioguide_id}_${nameTag(m.name)}`;

  // "Yea–Nay by party: Democrats 210–2 · Republicans 3–215" (left out in the party-blind view).
  function partySplit(v) {
    const parties = Object.entries(v.by_party || {}).sort((a, b) => a[0].localeCompare(b[0]))
      .map(([p, c]) => `${p}s ${c.yea || 0}–${c.nay || 0}`).join(" · ");
    return parties ? el("p", { class: "meta party" }, `Yea–Nay by party: ${parties}`) : null;
  }

  // A folded list of every member's vote, fetched when opened: Yea, Nay, Present, didn't vote.
  function whoVoted(rollCallId) {
    const d = el("details", { class: "more who-voted" }, el("summary", {}, "How each member voted"));
    const box = el("div", {}, el("p", { class: "meta" }, "Loading…"));
    d.append(box);
    let loaded = false;
    d.addEventListener("toggle", async () => {
      if (!d.open || loaded) return;
      loaded = true;
      try {
        const res = await fetch(`/api/v1/votes/${encodeURIComponent(rollCallId)}`);
        if (!res.ok) throw new Error(res.status);
        const v = await res.json();
        const groups = ["yea", "nay", "present", "not_voting"].map(pos => [pos, v.members.filter(m => m.position === pos)])
          .filter(([, ms]) => ms.length);
        const memberCols = [["vote_id", () => v.roll_call_id], ["date", () => v.date], ["member", m => m.name],
          ["bioguide_id", m => m.bioguide_id], ["state", m => m.state], ["seat", m => m.seat],
          ...(partiesHidden() ? [] : [["party", m => m.party], ["caucuses_with", m => m.caucus]]),
          ["position", m => m.position === "not_voting" ? "Not voting" : POS[m.position] || m.position]];
        box.replaceChildren(el("div", { class: "csv-row" },
          csvButton(async () => ({ name: `members-${v.roll_call_id}`, cols: memberCols, rows: v.members }))),
          ...groups.map(([pos, ms]) => el("div", { class: "who-group" },
          el("h4", {}, `${pos === "not_voting" ? "Didn't vote" : POS[pos]} (${ms.length})`),
          el("ul", { class: "who-list" }, ms.map(m => el("li", {},
            el("a", { href: memberHref(m) }, m.name), " ",
            el("span", { class: "meta" }, m.seat || "", el("span", { class: "party" }, m.party ? ` · ${m.party}${m.caucus ? `, caucuses with ${m.caucus}s` : ""}` : ""))))))));
      } catch {
        loaded = false;
        box.replaceChildren(el("p", { class: "meta" }, "Couldn't load the members' votes just now. Close and reopen to try again."));
      }
    });
    return d;
  }

  const KIND = { passage: "Passage", amendment: "Amendment", nomination: "Nomination", procedural: "Procedural", other: "Other" };

  // One vote in a list (All votes page): title, what happened, party split, survey links, members.
  function voteCard(v) {
    return el("article", { class: "result vote-card" },
      el("h3", {}, v.bill ? `${v.bill.label}: ` : "", v.description || v.bill_title || v.question || "Vote",
        v.surveyed?.some(s => s.match === "same") ? el("span", { class: "tag surveyed" }, "Surveyed") : null),
      el("p", { class: "meta" }, `${chamberName(v.chamber)} · ${date(v.date)} · `, v.question || "",
        v.result ? ` — ${v.result}` : "", v.yea != null ? ` ${v.yea}–${v.nay}` : "", v.kind ? ` · ${KIND[v.kind] || v.kind}` : "",
        v.policy_area ? ` · Topic: ${v.policy_area}` : ""),
      partySplit(v),
      v.surveyed?.length ? el("p", {}, v.surveyed.map((s, i) => [i ? " " : "",
        el("a", { class: `tag ${s.match === "same" ? "surveyed" : ""}`, href: detailHref(s) },
          s.match === "same" ? `Surveyed: ${s.question} (${s.survey})` : `Related to a survey question: ${s.question} (${s.survey})`)])) : null,
      yourMembersLine(v.your_members),
      el("p", { class: "meta" }, el("a", { href: v.official_url }, "Official record"),
        v.bill ? [" · ", el("a", { href: v.bill.url }, `${v.bill.label} on Congress.gov`)] : ""),
      whoVoted(v.roll_call_id));
  }

  // ---------------------------------------------------------------- How many to show at a time
  // The reader's choice for paged lists (All votes, Search, Compare, the historical record, member
  // pages), kept only in this browser like the other display settings. 100 is the most the API sends.
  const PAGE_KEY = "cc-page-size", PAGE_SIZES = [10, 25, 50, 100];
  function pageSize(fallback) {
    try { const n = parseInt(localStorage.getItem(PAGE_KEY), 10); return PAGE_SIZES.includes(n) ? n : fallback; }
    catch { return fallback; }
  }
  // "Show [25] at a time": onChange(n) redraws the list.
  function pageSizeControl(current, onChange) {
    const sel = el("select", { "aria-label": "How many to show at a time" },
      PAGE_SIZES.map(n => { const o = el("option", { value: n }, String(n)); if (n === current) o.selected = true; return o; }));
    sel.addEventListener("change", () => {
      const n = Number(sel.value);
      try { localStorage.setItem(PAGE_KEY, String(n)); } catch { /* not kept; still applies now */ }
      onChange(n);
    });
    return el("label", { class: "page-size" }, "Show ", sel, " at a time");
  }

  // ---------------------------------------------------------------- CSV downloads
  // A list as a CSV file, built here in the browser: nothing is sent to the server or stored. cols is
  // [[header, row => value], ...]. A cell that a spreadsheet would read as a formula is prefixed with '.
  const csvCell = v => {
    if (v == null) return "";
    let s = Array.isArray(v) ? v.join("; ") : String(v);
    if (/^[=+@\t\r]/.test(s) || /^-[^\d.]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  function saveCsv(name, cols, rows) {
    const text = [cols.map(c => csvCell(c[0])).join(","), ...rows.map(r => cols.map(c => csvCell(c[1](r))).join(","))]
      .join("\r\n") + "\r\n";
    // The byte-order mark lets Excel read accented names correctly.
    const url = URL.createObjectURL(new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8" }));
    const a = el("a", { href: url, download: `${name.replace(/[^\w.-]+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  // A "Download CSV" button. get() returns { name, cols, rows } (it may fetch every page of a list).
  function csvButton(get, label = "Download CSV") {
    const b = el("button", { type: "button", class: "csv-button", title: "A spreadsheet file of this list, made in your browser" }, label);
    b.addEventListener("click", async () => {
      b.disabled = true; const was = b.textContent; b.textContent = "Preparing…";
      try { const { name, cols, rows } = await get(); saveCsv(name, cols, rows); b.textContent = was; }
      catch { b.textContent = "Couldn't prepare the file. Try again"; }
      finally { b.disabled = false; }
    });
    return b;
  }
  // A paged list's two downloads: the rows shown on the page, and (only when the list has more than
  // that) every matching row up to CSV_MAX. opts: name, cols(rows) -> columns, shown() -> rows on the
  // page, all() -> Promise of every row. Call .update(shownCount, total) whenever more rows load.
  function csvPair(opts) {
    const shownBtn = csvButton(async () => { const rows = opts.shown(); return { name: opts.name, rows, cols: opts.cols(rows) }; });
    const allBtn = csvButton(async () => { const rows = await opts.all(); return { name: `${opts.name}-all`, rows, cols: opts.cols(rows) }; });
    // Over the cap: why, and a request form with this list's address (and so its filters) filled in.
    const over = el("span", { class: "meta csv-over" }, el("a", { href: "faq.html#download-limit" }, `Why only ${CSV_MAX.toLocaleString()}?`),
      " · ", el("a", { class: "ask" }, "Ask for all"));
    const box = el("div", { class: "csv-row" }, shownBtn, allBtn, over);
    box.update = (shown, total) => {
      over.hidden = total <= CSV_MAX || total <= shown;
      over.querySelector(".ask").href = `contact.html?${new URLSearchParams({ kind: "data", rows: total, from: location.href })}#feedback`;
      over.querySelector(".ask").textContent = `Ask for all ${total.toLocaleString()}`;
      shownBtn.textContent = `Download the ${shown.toLocaleString()} shown (CSV)`;
      allBtn.hidden = total <= shown;
      allBtn.textContent = total > CSV_MAX
        ? `Download the first ${CSV_MAX.toLocaleString()} of ${total.toLocaleString()} (CSV)`
        : `Download all ${total.toLocaleString()} (CSV)`;
    };
    return box;
  }

  // Every row of a paged API list (up to CSV_MAX), for a download of the whole result.
  const CSV_MAX = 5000;
  async function fetchAll(urlFor, key, pageSize = 100) {
    const out = [];
    for (let offset = 0; out.length < CSV_MAX; offset += pageSize) {
      const r = await fetch(urlFor(offset, pageSize));
      if (!r.ok) throw new Error(`the server answered ${r.status}`);
      const page = (await r.json())[key] || [];
      out.push(...page);
      if (page.length < pageSize) break;
    }
    return out.slice(0, CSV_MAX);
  }
  // A source whose figures may not be downloaded or listed together (core.survey.area_table = false:
  // Yale Climate Opinion Maps and AP VoteCast, by their terms): its figures are left out of CSV files.
  const NOT_FOR_DOWNLOAD = "Not in downloads at the source's request; shown on the site";
  const csvFigure = (src, v) => src && src.area_table === false ? "" : v;
  const csvFigureNote = src => src && src.area_table === false ? NOT_FOR_DOWNLOAD : "";
  // What to cite: the source's own credit line, else its organization and survey title.
  const csvCredit = src => src?.credit?.line || [src?.organization, src?.title].filter(Boolean).join(", ");
  // A member's position in files: Yea, Nay, Present, Not voting (the pages say "didn't vote" in sentences).
  const CSV_POS = { yea: "Yea", nay: "Nay", present: "Present", not_voting: "Not voting" };
  const csvPos = p => CSV_POS[p] || p;
  // Common vote columns.
  const VOTE_COLS = [
    ["vote_id", v => v.roll_call_id], ["chamber", v => chamberName(v.chamber)], ["date", v => v.date],
    ["question", v => v.question], ["description", v => v.description], ["result", v => v.result],
    ["yea", v => v.yea], ["nay", v => v.nay], ["present", v => v.present], ["not_voting", v => v.not_voting],
    ["bill", v => v.bill?.label], ["bill_url", v => v.bill?.url], ["official_record", v => v.official_url]];

  // Yea and Nay counts for each party in a list of votes (by_party), unless party labels are hidden.
  const partyCols = rows => partiesHidden() ? [] : [...new Set(rows.flatMap(v => Object.keys(v.by_party || {})))].sort()
    .flatMap(pt => ["yea", "nay"].map(p => [`${pt} ${p}`, v => v.by_party?.[pt]?.[p] ?? 0]));

  // Survey questions (Surveyed votes, Search) as CSV rows: one row per question and vote compared.
  const questionRows = qs => qs.flatMap(q => (q.votes?.length ? q.votes : [null]).map(v => ({ q, v })));
  const spreadCols = (key, label) => ["lowest_pct", "highest_pct", "support", "oppose", "too_close"].map(f =>
    [`${label}_${f}`, ({ q }) => csvFigure(q.source, q.spread?.[key]?.[f])]);
  const QUESTION_COLS = [
    ["source", ({ q }) => q.source.organization], ["survey", ({ q }) => q.survey], ["item", ({ q }) => q.item],
    ["question", ({ q }) => q.question], ["fielded", ({ q }) => q.source.fielded], ["asked", ({ q }) => ASKED[q.source.asked] || q.source.asked],
    ["note", ({ q }) => q.note], ["chamber", ({ v }) => v && chamberName(v.chamber)], ["match", ({ v }) => v?.match],
    ["vote_id", ({ v }) => v?.roll_call_id], ["vote_date", ({ v }) => v?.date], ["vote_question", ({ v }) => v?.question],
    ["vote_result", ({ v }) => v?.result], ["yea", ({ v }) => v?.yea], ["nay", ({ v }) => v?.nay],
    ["support_side", ({ v }) => v?.support_side], ["official_record", ({ v }) => v?.official_url],
    ...["with_majority", "against_majority", "too_close", "not_surveyed", "did_not_vote"].map(f =>
      [`members_${f}`, ({ q, v }) => csvFigure(q.source, v?.members?.[f])]),
    ...spreadCols("states", "states"), ...spreadCols("districts", "districts"),
    ["figures_note", ({ q }) => csvFigureNote(q.source)], ["credit", ({ q }) => csvCredit(q.source)],
    ["page", ({ q }) => new URL(detailHref(q), location.href).href]];

  window.CC = { API: "/api", el, date, pct, plural, chamberName, POS, slug, myMembers, forgetMembers,
                csvButton, csvPair, saveCsv, fetchAll, partyCols, csvPos, pageSize, pageSizeControl, questionRows, QUESTION_COLS, csvFigure, csvFigureNote, csvCredit, VOTE_COLS, CSV_MAX,
                yourMembersLine, recentNote, spreadLine, voteSummary, questionCard, groupQuestions, questionGroupCard, detailHref,
                partiesHidden, ordinal, memberHref, partySplit, whoVoted, voteCard, KIND, creditLink, creditNote, creditsOf };
})();
