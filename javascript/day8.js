// Interview Questions - Answers
// Day 8 (Easy) - String Methods

// Q: 1. How does `slice()` differ from `substring()` for strings?
// A: Both extract a portion. `slice(start, end)` accepts negative indices (count from end). `substring()` swaps arguments if start > end and treats negatives as 0.
// E: Prefer `slice()` — consistent with arrays and supports negatives. `substr()` is deprecated; avoid it.
// code:
const s = "Hello World";

s.slice(0, 5);       // "Hello"
s.slice(-5);         // "World" (last 5 chars)
s.slice(-5, -1);     // "Worl"

s.substring(0, 5);   // "Hello"
s.substring(-5);     // "Hello World" (negative → 0)
s.substring(5, 0);   // "Hello" (auto-swaps)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 2. What does `split()` return and how does it work?
// A: `split(separator, limit?)` divides a string into an array using the separator. Returns an array of substrings. Without arguments, returns `[entireString]`.
// E: Splitting on `""` gives an array of characters (warning: doesn't handle surrogate pairs). Use `Array.from(str)` for Unicode safety.
// code:
"a,b,c".split(",");        // ["a","b","c"]
"hello".split("");         // ["h","e","l","l","o"]
"a,b,c,d".split(",", 2);   // ["a","b"]   limit
"abc".split();             // ["abc"]

// Regex separator
"one1two2three".split(/\d/);   // ["one","two","three"]

// Unicode-safe character split
Array.from("👋😀");         // ["👋","😀"]
"👋😀".split("");           // ["\uD83D",...] broken!

// ─────────────────────────────────────────────────────────────────────────────

// Q: 3. How do `trim()`, `trimStart()`, and `trimEnd()` work?
// A: `trim()` removes whitespace from both ends. `trimStart()` (alias `trimLeft()`) trims only the start; `trimEnd()` (alias `trimRight()`) only the end.
// E: Whitespace includes spaces, tabs, newlines, etc. Always trim user input before validation/storage.
// code:
"  hello  ".trim();         // "hello"
"  hello  ".trimStart();    // "hello  "
"  hello  ".trimEnd();      // "  hello"

// Tabs and newlines too
"\n\t hello \n".trim();     // "hello"

// Original is unchanged (strings are immutable)
const s = "  hi  ";
s.trim();
console.log(s);              // "  hi  "

// ─────────────────────────────────────────────────────────────────────────────

// Q: 4. What does `padStart()` and `padEnd()` do?
// A: `padStart(targetLength, padString)` pads the start of the string until it reaches the target length. `padEnd()` pads the end.
// E: Useful for formatting numbers (zero-padding), aligning columns in CLI output, or masking strings.
// code:
"5".padStart(3, "0");        // "005"
"5".padEnd(3, "0");          // "500"
"42".padStart(5);            // "   42" (default = space)

// Format time
const h = "9", m = "5";
`${h.padStart(2,"0")}:${m.padStart(2,"0")}`;   // "09:05"

// Mask credit card
const card = "1234567890123456";
card.slice(-4).padStart(card.length, "*");      // "************3456"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 5. How does `replace()` and `replaceAll()` work?
// A: `replace(pattern, replacement)` replaces the FIRST match (or all matches if pattern is a global regex). `replaceAll(pattern, replacement)` replaces ALL matches; throws if regex doesn't have `g` flag.
// E: Use a callback as replacement for dynamic logic. Special chars `$1`, `$&` in replacement strings refer to capture groups.
// code:
"a-b-c".replace("-", "_");        // "a_b-c" (only first)
"a-b-c".replace(/-/g, "_");        // "a_b_c" (all, regex)
"a-b-c".replaceAll("-", "_");      // "a_b_c" (clearer intent)

// Callback
"hello world".replace(/\w+/g, w => w.toUpperCase());  // "HELLO WORLD"

// Capture groups
"John Smith".replace(/(\w+) (\w+)/, "$2, $1");  // "Smith, John"

// Throws
// "a".replaceAll(/a/, "b");  // TypeError — needs /g flag

// ─────────────────────────────────────────────────────────────────────────────

// Q: 6. What does `includes()`, `startsWith()`, and `endsWith()` do?
// A: All return booleans. `includes(sub)` checks if the substring exists anywhere; `startsWith(prefix)` checks the start; `endsWith(suffix)` checks the end. Optional position args.
// E: Cleaner than `indexOf() !== -1`. Case-sensitive — lowercase both sides for case-insensitive checks.
// code:
const s = "Hello World";

s.includes("World");           // true
s.includes("world");           // false (case-sensitive)
s.startsWith("Hello");         // true
s.startsWith("World", 6);      // true (start at index 6)
s.endsWith("World");           // true
s.endsWith("Hello", 5);        // true (treat string as length 5)

// Case-insensitive
s.toLowerCase().includes("world");

// ─────────────────────────────────────────────────────────────────────────────

// Q: 7. What does `repeat()` do?
// A: `str.repeat(n)` returns a new string with the original repeated `n` times. Throws RangeError for negative or non-finite counts.
// E: Useful for generating separators, indentation, or test data. Combined with `padStart`, often replaced by `padStart` itself.
// code:
"-".repeat(10);              // "----------"
"abc".repeat(3);             // "abcabcabc"
"".repeat(100);              // ""
" ".repeat(4);               // "    " (4 spaces — indent)

// Build separator line
console.log("=".repeat(80));

// Throws
// "a".repeat(-1);          // RangeError
// "a".repeat(Infinity);    // RangeError

// ─────────────────────────────────────────────────────────────────────────────

// Q: 8. How does `indexOf()` differ from `lastIndexOf()`?
// A: `indexOf(sub)` returns the first occurrence's index; `lastIndexOf(sub)` returns the last. Both return `-1` if not found. Optional position arg controls starting search index.
// E: For boolean checks prefer `includes()`. For multiple matches, use a regex with `matchAll()`.
// code:
"hello world".indexOf("o");           // 4
"hello world".lastIndexOf("o");       // 7
"hello world".indexOf("o", 5);        // 7 (search from index 5)
"hello world".indexOf("xyz");         // -1

// File extension
const file = "report.final.pdf";
file.slice(file.lastIndexOf(".") + 1);   // "pdf"

// ─────────────────────────────────────────────────────────────────────────────

// Q: 9. What is `String.raw` used for?
// A: `String.raw` is a tag function that returns the raw string of a template literal — escape sequences like `\n` are NOT processed.
// E: Useful for regex strings, file paths, or any place where you want backslashes preserved literally.
// code:
String.raw`\n is a newline`;   // "\\n is a newline" (literal backslash-n)
`\n is a newline`;              // newline char included

// Regex pattern
const pattern = String.raw`\d+\.\d+`;
new RegExp(pattern).test("3.14");  // true

// Windows path
String.raw`C:\Users\name`;          // "C:\Users\name" (preserved)

// ─────────────────────────────────────────────────────────────────────────────

// Q: 10. How do template literals differ from string concatenation?
// A: Template literals (backticks) support multi-line strings, embedded expressions (`${expr}`), and tagged templates. Concatenation (`+`) is older and more verbose.
// E: Tagged templates allow custom processing — used in styled-components, GraphQL, SQL queries, and i18n. Always preferred over `+` for readability.
// code:
const name = "Alice";
const age = 30;

// Concat (old)
"Hello " + name + ", age " + age;

// Template literal
`Hello ${name}, age ${age}`;

// Multi-line
const html = `
<div>
  <h1>${name}</h1>
</div>
`;

// Expressions
`2 + 2 = ${2 + 2}`;             // "2 + 2 = 4"

// Tagged template
function highlight(strings, ...values) {
  return strings.reduce((acc, str, i) =>
    acc + str + (values[i] ? `<b>${values[i]}</b>` : ""), "");
}
highlight`Hello ${name}, age ${age}`;
