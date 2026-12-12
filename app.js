import { icon, legendCard } from './legend-card.js';

const DATA_URL = "data/creatures.csv";

const state = {
  creatures: [],
  filtered: [],
  selectedId: null,
  region: "All",
};

const listEl = document.querySelector("#creature-list");
const cardEl = document.querySelector("#card");
const countEl = document.querySelector("#entry-count");
const regionButtons = document.querySelectorAll(".region-button");

function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];

    if (char === '"' && inQuotes && next === '"') {
      field += '"';
      i += 1;
    } else if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !inQuotes) {
      if (char === "\r" && next === "\n") {
        i += 1;
      }
      row.push(field);
      if (row.some((value) => value.trim() !== "")) {
        rows.push(row);
      }
      row = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }

  const headers = rows.shift().map((header) => header.trim());
  return rows.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] || ""])),
  );
}

function applyRegion(region) {
  state.region = region;
  state.filtered =
    region === "All"
      ? [...state.creatures]
      : state.creatures.filter((creature) => creature.region === region);

  if (!state.filtered.some((creature) => creature.id === state.selectedId)) {
    state.selectedId = state.filtered[0]?.id || null;
  }

  regionButtons.forEach((button) => {
    const selected = button.dataset.region === region;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", selected);
  });

  renderList();
  document.querySelector(".turn").hidden = state.filtered.length < 2;
  selectCreature(state.selectedId);
}

function selectCreature(id) {
  state.selectedId = id;
  const current = state.filtered.find(c => c.id === id);
  cardEl.innerHTML = current ? legendCard(current) : '<p>No legends in this region yet.</p>';
  for (const button of listEl.children) {
    const selected = button.dataset.id === id;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", selected);
    if (selected) {
      const rect = button.getBoundingClientRect(), list = listEl.getBoundingClientRect();
      if (rect.top < list.top || rect.bottom > list.bottom) listEl.scrollTop += rect.top - list.top;
      if (rect.left < list.left || rect.right > list.right) listEl.scrollLeft += rect.left - list.left;
    }
  }
}

function renderList() {
  countEl.textContent = state.filtered.length;
  listEl.innerHTML = state.filtered
    .map(
      (creature) => `
        <button class="entry-button ${creature.id === state.selectedId ? "active" : ""}" type="button" data-id="${creature.id}">
          <span class="stamp"><img src="${creature.image}" alt=""></span>
          <span>
            <span class="entry-name">${creature.name_en}</span>
            <span class="entry-region">${creature.region}</span>
          </span>
          ${icon('right')}
        </button>
      `,
    )
    .join("");

  listEl.querySelectorAll(".entry-button").forEach((button) => {
    button.addEventListener("click", () => selectCreature(button.dataset.id));
  });
}

for (const node of document.querySelectorAll("[data-icon]")) {
  node.insertAdjacentHTML("afterbegin", icon(node.dataset.icon));
}

for (const button of document.querySelectorAll("[data-step]")) {
  button.addEventListener("click", () => {
    const index = state.filtered.findIndex(c => c.id === state.selectedId);
    const count = state.filtered.length;
    if (count) selectCreature(state.filtered[(index + Number(button.dataset.step) + count) % count].id);
  });
}

regionButtons.forEach((button) => {
  button.addEventListener("click", () => applyRegion(button.dataset.region));
});

fetch(DATA_URL)
  .then((response) => {
    if (!response.ok) {
      throw new Error(`Could not load ${DATA_URL}`);
    }
    return response.text();
  })
  .then((csv) => {
    state.creatures = parseCsv(csv);
    state.selectedId = state.creatures[0]?.id || null;
    applyRegion("All");
  })
  .catch((error) => {
    cardEl.innerHTML = `<p class="empty">${error.message}</p>`;
  });
