// script.js — loads the data, builds the Trie, and connects everything to the page.
// Load order in index.html: trie.js -> performance.js -> script.js

const DATA_URL = "data/words.json";
const TIMING_REPEATS = 50; // linear search runs 50x, trie search 1000x, then averaged

// ---------- Page elements (IDs must match index.html) ----------
const searchInput = document.getElementById("search-input");
const clearButton = document.getElementById("clear-button");
const suggestionList = document.getElementById("suggestion-list");
const statusMessage = document.getElementById("status-message");
const selectedOutput = document.getElementById("selected-output");
const sizeSelect = document.getElementById("dataset-size");
const datasetInfo = document.getElementById("dataset-info");
const perfBody = document.getElementById("perf-body");

// ---------- App state ----------
let allRecords = [];     // every valid, unique record from the file
let activeRecords = [];  // the records currently in use (depends on dataset-size dropdown)
let trie = null;
let currentSuggestions = [];
let highlightedIndex = -1; // which suggestion is highlighted with arrow keys (-1 = none)
let loadStats = { total: 0, invalid: 0, duplicates: 0 };
let buildTimeMs = 0;

// ---------- Helpers ----------

// "  PRO  Gram " -> "pro gram": lowercase, trim ends, squash repeated spaces
function normalise(text) {
  return text.toLowerCase().trim().replace(/\s+/g, " ");
}

function showStatus(message, isError) {
  statusMessage.textContent = message;
  statusMessage.className = isError ? "status error" : "status";
}

// ---------- Step 1: load and validate the dataset ----------

// Returns { records, stats } or throws an Error with a readable message.
function validateDataset(data) {
  if (!Array.isArray(data)) {
    throw new Error("words.json must contain a list (array) of word records.");
  }

  const best = new Map(); // word -> record with the highest popularity seen
  const stats = { total: data.length, invalid: 0, duplicates: 0 };

  for (const item of data) {
    const isObject = item !== null && typeof item === "object";
    const word = isObject && typeof item.word === "string" ? normalise(item.word) : "";
    const popularity = isObject ? item.popularity : NaN;

    // Valid = letters/spaces only, and popularity is a real number >= 0
    if (!/^[a-z ]+$/.test(word) || typeof popularity !== "number" ||
        !Number.isFinite(popularity) || popularity < 0) {
      stats.invalid++;
      continue;
    }

    if (best.has(word)) {
      stats.duplicates++;
      if (popularity > best.get(word).popularity) best.set(word, { word, popularity });
    } else {
      best.set(word, { word, popularity });
    }
  }

  return { records: Array.from(best.values()), stats: stats };
}

async function loadDataset() {
  showStatus("Loading word list…", false);
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`Could not load ${DATA_URL} (HTTP ${response.status}).`);

    let data;
    try {
      data = await response.json();
    } catch {
      throw new Error("words.json is not valid JSON.");
    }

    const result = validateDataset(data);
    if (result.records.length === 0) throw new Error("The dataset has no valid words.");

    allRecords = result.records;
    loadStats = result.stats;
    buildSizeOptions();
    useDatasetSize(allRecords.length);
    searchInput.disabled = false;
    searchInput.focus();
    showStatus("Start typing to see suggestions.", false);
  } catch (error) {
    // Most common cause: opening index.html directly instead of through Live Server
    const hint = location.protocol === "file:" ? " Open the project with VS Code Live Server." : "";
    showStatus("Error: " + error.message + hint, true);
    searchInput.disabled = true;
    datasetInfo.textContent = "No dataset loaded.";
  }
}

// ---------- Step 2: build the Trie ----------

function buildSizeOptions() {
  sizeSelect.innerHTML = "";
  const sizes = [1000, 5000, allRecords.length].filter((n) => n <= allRecords.length);
  for (const n of new Set(sizes)) {
    const option = document.createElement("option");
    option.value = n;
    option.textContent = n === allRecords.length ? `All (${n.toLocaleString()})` : n.toLocaleString();
    sizeSelect.appendChild(option);
  }
  sizeSelect.value = allRecords.length;
  sizeSelect.disabled = false;
}

function useDatasetSize(size) {
  activeRecords = allRecords.slice(0, size);

  const start = performance.now();
  trie = new Trie();
  for (const record of activeRecords) trie.insert(record.word, record.popularity);
  buildTimeMs = performance.now() - start;

  renderDatasetInfo();
  handleInput(); // refresh results for whatever is typed
}

function renderDatasetInfo() {
  const rows = [
    ["Records in file", loadStats.total],
    ["Invalid records skipped", loadStats.invalid],
    ["Duplicates merged (kept highest popularity)", loadStats.duplicates],
    ["Unique words loaded", allRecords.length],
    ["Words currently in Trie", trie.wordCount],
    ["Trie nodes", trie.nodeCount],
    ["Cached suggestion entries (memory cost)", trie.countCachedEntries()],
    ["Trie build time (one-time)", buildTimeMs.toFixed(2) + " ms"],
  ];
  datasetInfo.innerHTML = "";
  for (const [label, value] of rows) {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = typeof value === "number" ? value.toLocaleString() : value;
    datasetInfo.append(dt, dd);
  }
}

// ---------- Step 3: react to typing ----------

function handleInput() {
  if (!trie) return;
  const prefix = normalise(searchInput.value);
  clearButton.hidden = searchInput.value.length === 0;
  highlightedIndex = -1;

  if (prefix === "") {
    currentSuggestions = [];
    renderSuggestions("");
    renderPerformance(null);
    showStatus(searchInput.value.length > 0 ? "Only spaces typed — please type some letters." : "Start typing to see suggestions.", false);
    return;
  }

  const result = trie.search(prefix);
  currentSuggestions = result.suggestions;
  renderSuggestions(prefix);
  renderPerformance(comparePerformance(trie, activeRecords, prefix, TIMING_REPEATS));

  if (currentSuggestions.length > 0) {
    showStatus(`Top ${currentSuggestions.length} suggestion(s) for "${prefix}".`, false);
  } else if (/[^a-z ]/.test(prefix)) {
    showStatus(`No suggestions for "${prefix}". The word list contains only letters and spaces.`, false);
  } else {
    showStatus(`No words start with "${prefix}".`, false);
  }
}

function renderSuggestions(prefix) {
  suggestionList.innerHTML = "";
  suggestionList.hidden = currentSuggestions.length === 0;
  searchInput.setAttribute("aria-expanded", String(!suggestionList.hidden));
  if (currentSuggestions.length === 0) return;

  const maxPopularity = currentSuggestions[0].popularity || 1;

  currentSuggestions.forEach((item, index) => {
    const li = document.createElement("li");
    li.id = "suggestion-" + index;
    li.setAttribute("role", "option");
    li.className = index === highlightedIndex ? "highlighted" : "";

    // Bold the part the user typed. textContent (not innerHTML) keeps it safe.
    const wordSpan = document.createElement("span");
    wordSpan.className = "word";
    const typed = document.createElement("strong");
    typed.textContent = item.word.slice(0, prefix.length);
    wordSpan.append(typed, item.word.slice(prefix.length));

    // Popularity indicator: a small bar + the number
    const pop = document.createElement("span");
    pop.className = "popularity";
    const bar = document.createElement("span");
    bar.className = "bar";
    bar.style.width = Math.max(4, (item.popularity / maxPopularity) * 60) + "px";
    pop.append(bar, item.popularity.toLocaleString());

    li.append(wordSpan, pop);
    // mousedown (not click) fires before the input loses focus
    li.addEventListener("mousedown", (event) => {
      event.preventDefault();
      selectSuggestion(index);
    });
    suggestionList.appendChild(li);
  });

  searchInput.setAttribute("aria-activedescendant", highlightedIndex >= 0 ? "suggestion-" + highlightedIndex : "");
}

function selectSuggestion(index) {
  const item = currentSuggestions[index];
  if (!item) return;
  searchInput.value = item.word;
  selectedOutput.textContent = `You selected: "${item.word}" (popularity ${item.popularity.toLocaleString()})`;
  currentSuggestions = [];
  renderSuggestions("");
  clearButton.hidden = false;
}

function clearSearch() {
  searchInput.value = "";
  selectedOutput.textContent = "";
  handleInput();
  searchInput.focus();
}

// Arrow keys move the highlight, Enter selects, Escape closes the list.
function handleKeyDown(event) {
  const count = currentSuggestions.length;
  if (event.key === "ArrowDown" && count > 0) {
    event.preventDefault();
    highlightedIndex = (highlightedIndex + 1) % count;
  } else if (event.key === "ArrowUp" && count > 0) {
    event.preventDefault();
    highlightedIndex = (highlightedIndex - 1 + count) % count;
  } else if (event.key === "Enter" && highlightedIndex >= 0) {
    event.preventDefault();
    selectSuggestion(highlightedIndex);
    return;
  } else if (event.key === "Escape") {
    currentSuggestions = [];
  } else {
    return;
  }
  renderSuggestions(normalise(searchInput.value));
}

// ---------- Step 4: performance dashboard ----------

// Browsers round their timer for security, so very fast code can measure as 0.
function formatMs(ms) {
  return ms < 0.0001 ? "< 0.0001 ms (below timer precision)" : ms.toFixed(4) + " ms";
}

function renderPerformance(p) {
  if (!p) {
    perfBody.innerHTML = '<tr><td colspan="3">Type a prefix to compare both methods.</td></tr>';
    return;
  }
  const rows = [
    ["Dataset size (words searched)", p.datasetSize, p.datasetSize],
    ["Word records examined", p.linearWordChecks, p.trieRecordsRead + " (cached)"],
    ["Trie node transitions (1 per typed character)", "—", p.trieTransitions],
    ["Total words matching the prefix", p.totalMatches, "not counted (not needed)"],
    ["Suggestions returned", p.returned, p.returned],
    ["Avg. time per query (repeated runs)", formatMs(p.linearMs), formatMs(p.trieMs)],
    ["Full-word scans avoided", "0%", p.scansAvoidedPct.toFixed(2) + "%"],
    ["Same top results?", p.sameResults ? "Yes ✔" : "No ✘", p.sameResults ? "Yes ✔" : "No ✘"],
  ];
  perfBody.innerHTML = "";
  for (const cells of rows) {
    const tr = document.createElement("tr");
    cells.forEach((value, i) => {
      const cell = document.createElement(i === 0 ? "th" : "td");
      cell.textContent = typeof value === "number" ? value.toLocaleString() : value;
      tr.appendChild(cell);
    });
    perfBody.appendChild(tr);
  }
}

// ---------- Wire up events and start ----------
searchInput.addEventListener("input", handleInput);
searchInput.addEventListener("keydown", handleKeyDown);
searchInput.addEventListener("blur", () => { currentSuggestions = []; renderSuggestions(""); });
searchInput.addEventListener("focus", handleInput);
clearButton.addEventListener("click", clearSearch);
sizeSelect.addEventListener("change", () => useDatasetSize(Number(sizeSelect.value)));

renderPerformance(null);
loadDataset();
