# Viva Preparation — QuickSuggest (35 questions)

## About the project

**1. What does your project do?**
It's an autocomplete engine. You type a few letters and it shows the 5 most popular words that start
with them. It also compares a Trie search against checking every word, and shows the work saved.

**2. Why is autocomplete a hard problem?**
It runs on every keystroke, so it must be very fast, and the word list can be huge. Checking every
word each time gets slower as the list grows.

**3. Where does your data come from?**
`data/words.json`, created by `data/generate_words.py`. It has 15,544 words and two-word phrases.
The popularity scores are synthetic (random with a fixed seed), not real search data — I say that
openly in the app and README.

**4. Why use a fixed random seed?**
So the file comes out exactly the same every time I run the script. Results are repeatable.

**5. Why did you not use a database or a framework?**
The task doesn't need one. All data fits in browser memory, and plain HTML/CSS/JS keeps the project
simple to run (Live Server) and easy to explain.

## Trie and data structures

**6. What is a Trie?**
A tree where each level stores one character. A path from the root spells a prefix. Words with
the same beginning share the same path — `program` and `project` share `p → r → o`.

**7. What is stored in a TrieNode?**
`children` (a Map from character to child node), `isEndOfWord` (terminal marker), `popularity`,
and `topSuggestions` (the 5 most popular words under that prefix).

**8. What is the root node?**
The starting node. It represents the empty prefix and has no character of its own.

**9. What is the terminal (end-of-word) marker for?**
It tells us a full word ends there. Without it, we couldn't tell that `pro` is a word but `pr` isn't.

**10. Why a Map for children instead of an array of 26?**
A Map only stores characters that actually exist, works for spaces too, and `has/get/set` are
simple to read. An array of 26 can be faster but wastes space for unused letters.

**11. How does insertion work?**
Start at the root. For each character: if there is no child for it, create one; then move to it and
offer the word to that node's top-5 list. At the last character, set `isEndOfWord = true`.

**12. How does prefix search work?**
Start at the root and follow each typed character. If a character is missing, no word has that
prefix → return empty. Otherwise return the final node's cached `topSuggestions`.

**13. What does "reusing nodes for common prefixes" mean?**
When inserting `project` after `program`, the nodes `p, r, o` already exist, so we just walk through
them instead of creating new ones. That saves memory and is why prefix search works.

**14. What is the top-K cache and why use it?**
Each node keeps the 5 best words below it. Without it, after reaching the prefix node we'd have to
visit every word under it and sort them (522 words for `pro`). With it, we just read 5 items.

**15. How is the top-5 list kept updated?**
During insertion, at each node: if the list is full and the new word ranks below 5th place, skip
it. Otherwise add it, sort the (at most 6) items, and remove the 6th.

## Ranking and sorting

**16. How do you rank suggestions?**
By popularity, highest first. If two words have the same popularity, alphabetical order. The same
`compareSuggestions` function is used by both the Trie and linear search, so the ranking is identical.

**17. How does `compareSuggestions` work?**
`Array.sort` calls it with two items. It returns a negative number if `a` should come first and a
positive number if `b` should. `b.popularity - a.popularity` gives descending order;
`localeCompare` breaks ties alphabetically.

**18. Why do you need a tie-breaker?**
Without one, equal-popularity words could appear in a different order each time, and the Trie
and linear results might not match exactly.

## Complexity

**19. What is the time complexity of building the Trie?**
About O(S), where S is the total number of characters in all words. Each character is visited once,
and the top-5 update costs a constant amount because K is fixed at 5.

**20. What is the time complexity of a Trie query?**
O(L + K): L steps to follow the prefix, then K = 5 items copied. It does not depend on how many
words are in the dataset.

**21. What is the complexity of linear search?**
O(N·L) to test every word with `startsWith`, plus O(M log M) to sort the M matches.

**22. What is the space complexity of the Trie?**
Up to one node per character inserted (shared prefixes reduce it), plus up to 5 cached entries per
node. For our data: 71,291 nodes and 93,810 cached entries. It uses **more** memory than a plain list.

**23. So is a Trie always better?**
No. It costs build time and memory. It is worth it when there are many queries on the same list
(like autocomplete). For one query on a small list, a simple loop is fine.

## Performance comparison

**24. How do you measure "work saved"?**
Linear search examines every word record (15,544). The Trie makes one node transition per typed
character and reads 5 cached records. Scans avoided = (N − 5) / N ≈ 99.97%.

**25. Is a node transition the same as a word comparison?**
No, and I show them separately. A transition is one Map lookup. A word check compares a full word
against the prefix. That's why the dashboard has separate rows.

**26. How do you measure time?**
`performance.now()` around repeated runs: linear search 50 times, Trie 1000 times, then average.
One Trie search is shorter than the browser's timer can measure, so we repeat it more.

**27. Why does it sometimes show "below timer precision"?**
Browsers round `performance.now()` for security reasons. If the average is smaller than that, I say
so honestly instead of showing a fake number.

**28. Did you include the build time?**
Yes, it's shown in the Dataset section (~130 ms for all words on my laptop). It's paid once; each
query is then cheap.

**29. How do you prove the Trie gives correct results?**
The dashboard shows "Same top results?" for every query, and `tests/trie.test.js` checks that the
Trie and linear search agree for all 313 one-to-three-letter prefixes in the dataset.

**30. What does the dataset-size dropdown show?**
With 1,000 / 5,000 / 15,544 words, linear search examines 1,000 / 5,000 / 15,544 records, while
Trie transitions stay equal to the prefix length. That's "stays quick as the list grows".

## JavaScript and DOM

**31. How does the page load the JSON file?**
`fetch("data/words.json")` then `response.json()`. It's inside `async/await` with `try/catch`, so
any failure shows an error message instead of crashing.

**32. Why doesn't it work when I double-click index.html?**
Browsers block `fetch` on `file://` pages for security. Live Server serves the files over
`http://localhost`, which is allowed.

**33. Why do you use `textContent` instead of `innerHTML` for suggestions?**
`textContent` treats data as plain text, so a word can never inject HTML or scripts into the page.

**34. Why `mousedown` instead of `click` on suggestions?**
When you click, the input loses focus first and our blur handler hides the list, so `click` would
never fire. `mousedown` happens before blur.

**35. What does `for (const ch of word)` do?**
It loops over each character of the string in order. `const` means `ch` can't be reassigned inside
the loop.

## Error handling and design decisions

**36. What happens with uppercase, extra spaces, numbers, or symbols?**
Input is normalised (lowercase, trimmed, repeated spaces squashed). Numbers/symbols can't match
because the dataset contains only letters and spaces, so the app explains that instead of crashing.

**37. How do you handle bad data in the JSON?**
Each record must have a text `word` (letters/spaces only) and a popularity that is a real number
≥ 0. Bad records are skipped and counted. Duplicates are merged, keeping the highest popularity.
A missing, invalid, or empty file shows an error and disables the search box.

**38. Why remove duplicates before building the Trie?**
Otherwise the same word could appear twice in a top-5 list. Merging first keeps the Trie code simple.

**39. What would you improve with more time?**
Spelling-tolerant search, learning popularity from user selections, a compressed (radix) trie to
save memory, and loading real frequency data.
