// Builds site/static/us-map.svg from us-atlas (Census cartographic boundaries, pre-projected Albers USA).
// Run once from a folder with us-atlas@3, topojson-client@3 and d3-geo@3 installed (npm):
//   node scripts/make_us_map.mjs <that folder> site/static/us-map.svg
import { createRequire } from "module";
import fs from "fs";
const require = createRequire(process.argv[2] + "/");
const topo = require("topojson-client");
const { geoPath } = require("d3-geo");
const us = JSON.parse(fs.readFileSync(process.argv[2] + "/node_modules/us-atlas/states-albers-10m.json"));
const FIPS = {"01":"AL","02":"AK","04":"AZ","05":"AR","06":"CA","08":"CO","09":"CT","10":"DE","11":"DC","12":"FL","13":"GA",
 "15":"HI","16":"ID","17":"IL","18":"IN","19":"IA","20":"KS","21":"KY","22":"LA","23":"ME","24":"MD","25":"MA","26":"MI",
 "27":"MN","28":"MS","29":"MO","30":"MT","31":"NE","32":"NV","33":"NH","34":"NJ","35":"NM","36":"NY","37":"NC","38":"ND",
 "39":"OH","40":"OK","41":"OR","42":"PA","44":"RI","45":"SC","46":"SD","47":"TN","48":"TX","49":"UT","50":"VT","51":"VA",
 "53":"WA","54":"WV","55":"WI","56":"WY"};
const path = geoPath(null).digits(1);
const states = topo.feature(us, us.objects.states).features;
const SMALL = ["VT","NH","MA","RI","CT","NJ","DE","MD","DC"];
let out = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1040 610" class="us-map" role="group" aria-label="Map of the United States: choose a state">`];
const centers = {};
for (const f of states) {
  const c = FIPS[f.id]; if (!c) continue;
  const name = f.properties.name;
  centers[c] = path.centroid(f);
  out.push(`<a href="state.html?s=${c}" data-state="${c}" aria-label="${name}"><title>${name}</title><path d="${path(f)}"/>@@${c}@@</a>`);
}
// Labels on states big enough to hold them.
for (const f of states) {
  const c = FIPS[f.id]; if (!c || SMALL.includes(c)) continue;
  let [x, y] = centers[c];
  const adj = {FL:[12,8], LA:[-8,0], MI:[10,22], KY:[6,2], HI:[-14,8], ID:[0,16], CA:[-8,0], AK:[0,0], WV:[-2,4], VA:[8,4], NY:[6,0]};
  if (adj[c]) { x += adj[c][0]; y += adj[c][1]; }
  const i = out.findIndex(l => l.includes(`@@${c}@@`));
  out[i] = out[i].replace(`@@${c}@@`, `<text x="${x.toFixed(0)}" y="${(y + 4).toFixed(0)}" aria-hidden="true">${c}</text>`);
}
out.forEach((l, i) => { out[i] = l.replace(/@@[A-Z]{2}@@/, ""); });
// Small states: labelled tabs to the right of the map, each linked.
SMALL.forEach((c, i) => {
  const y = 170 + i * 30, [cx, cy] = centers[c];
  out.push(`<a href="state.html?s=${c}" data-state="${c}" class="tab" aria-label="${c}"><rect x="975" y="${y - 12}" width="46" height="24" rx="5"/>` +
           `<text x="998" y="${y + 4}">${c}</text></a>`);
  out.push(`<line x1="${(cx + 4).toFixed(0)}" y1="${cy.toFixed(0)}" x2="975" y2="${y}" class="leader" aria-hidden="true"/>`);
});
out.push("</svg>");
fs.writeFileSync(process.argv[3], out.join("\n"));
console.log("states:", states.length, "bytes:", fs.statSync(process.argv[3]).size);
