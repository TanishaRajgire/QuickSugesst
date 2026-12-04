# QuickSuggest — Smart Autocomplete Engine (PS-07)

## Introduction
QuickSuggest is a web-based autocomplete engine. As you type the first few letters, it shows the
five most popular words that start with them, and it measures how much work a Trie saves compared
with checking every word.

## Problem statement
> When people type into a search box or a phone keyboard, suggestions appear after only a few
> letters. This saves time, but it has to be very fast even when the word list is enormous.
> Participants build the suggestion engine: given the first few letters, it finds every word that
> begins with them, orders the suggestions so the most popular appear first, and reports how much
> work was saved compared with checking every word.

## Objectives
1. Load a large list of words with popularity scores.
2. Find words that begin with the typed letters.
3. Rank suggestions so the most popular appear first (top 5).
4. Show how organised searching (a Trie) avoids checking every word on every query.

## Technology stack
| Part | Technology |
|------|-----------|
| Structure | HTML |
| Styling | CSS |
| Engine + UI logic | Vanilla JavaScript |
| Dataset | JSON (`data/words.json`) |
| Dataset generator | Python (`data/generate_words.py`) |
| Engine tests | Node.js (`tests/trie.test.js`) — optional |

No frameworks, no database, no server code.

## Features
- Live dropdown of the **top 5** suggestions, ranked by popularity (ties → alphabetical).
- Typed part of each suggestion shown in bold, with a popularity bar and number.
- Select by mouse click, or with ↑ ↓ + Enter. Esc closes the list. ✕ button clears the search.
- Input normalisation: uppercase → lowercase, leading/trailing spaces removed, repeated spaces squashed.
- Clear messages for empty input, spaces-only input, no matches, and digits/symbols.
- Dataset validation: invalid records are skipped, duplicates are merged (highest popularity kept),
  and missing/invalid/empty files show an error instead of crashing.
- **Performance comparison** of linear search vs Trie search on the same query and the same words.
- **Dataset size selector** (1,000 / 5,000 / all) to show how each method scales.
- Dataset information: records, invalid/duplicate counts, Trie nodes, cached entries, build time.

## Folder structure
```
QuickSuggest/
├── index.html                  page layout
├── css/style.css               styling
├── js/
│   ├── trie.js                 TrieNode, Trie, ranking comparator
│   ├── performance.js          linear search + timing comparison
│   └── script.js               loading, validation, UI events
├── data/
│   ├── words.json              15,544 words with popularity scores
│   └── generate_words.py       script that created words.json
├── tests/trie.test.js          engine tests (node tests/trie.test.js)
├── documentation/
│   ├── PRD.md                  product requirements
│   ├── algorithm-explanation.md
│   ├── test-cases.md
│   └── viva-questions.md
├── presentation/
│   ├── project-presentation.pptx
│   └── make_presentation.py    script that created the slides
└── README.md
```

## How to run
1. Open the `QuickSuggest` folder in VS Code.
2. Install the **Live Server** extension (by Ritwick Dey) if you don't have it.
3. Right-click `index.html` → **Open with Live Server**.
4. Type a prefix such as `pro`, `mac`, or `data`.

> Opening `index.html` directly (double-click, `file://`) will NOT work: browsers block `fetch()` of
> local files. The page will show an error telling you to use Live Server.

Optional:
- Regenerate the dataset: `python data/generate_words.py`
- Run engine tests: `node tests/trie.test.js`

## Algorithm explanation (short)
A **Trie** stores words one character per level. Words with the same beginning share nodes:
`program`, `project` and `product` all share the path `p → r → o`.

**Build (once, at load time):** for every word, walk down character by character, creating nodes
that don't exist yet. At every node passed through, offer the word to that node's
`topSuggestions` list, which keeps only the 5 most popular words under that prefix.

**Search (every keystroke):** follow the typed characters from the root. If a character is missing,
no word has that prefix. Otherwise return the node's `topSuggestions` — already ranked.

Full details, pseudocode and flowchart: [documentation/algorithm-explanation.md](documentation/algorithm-explanation.md).

## Time and space complexity
Let **N** = number of words, **S** = total characters in all words, **L** = prefix length,
**K** = suggestions kept (5), **M** = words matching the prefix.

| Operation | Trie (with top-K cache) | Linear search |
|-----------|------------------------|---------------|
| Preprocessing | O(S · K log K) ≈ **O(S)** because K = 5 is a constant | none |
| One query | **O(L + K)** | O(N · L) to check every word + O(M log M) to sort matches |
| Extra memory | O(S) nodes in the worst case + up to K cached entries per node | O(1) beyond the word list |

Honest notes:
- The Trie is **not** free: it costs build time and extra memory. With our dataset:
  71,291 nodes and 93,810 cached entries for 15,544 words (measured in the app).
- The Trie pays off when there are **many queries** on the **same** word list. For one single
  search on a tiny list, a linear scan can be just as good.
- A JavaScript `Map` per node adds real memory overhead; a Trie does not always use less memory
  than a plain array.

## Limitations
- Popularity scores are **synthetic** (random with a fixed seed), not real search analytics.
- Words may contain only letters `a–z` and spaces; other characters are rejected by validation.
- Only exact prefix matching — no spelling correction (typing `porgram` finds nothing).
- Popularity is fixed at load time; it does not learn from what users select.
- The whole Trie is held in browser memory; a dataset of millions of words would need a smaller
  structure (e.g. a compressed/radix trie) or a server.
- Timings depend on the device and browser. Very fast operations can be below the browser's timer
  precision, which the dashboard reports honestly as "below timer precision".
