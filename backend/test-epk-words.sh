#!/bin/sh
# Checks saving the EPK's words in Code.gs: needs the key, drops blanks and unknown boxes, cuts long text, stays under the 9 KB limit.
# Run: sh backend/test-epk-words.sh   (macOS, no installs needed)
cd "$(dirname "$0")"
osascript -l JavaScript -e "$(cat Code.gs)
const store = { ADMIN_KEY: 'k' };
PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => store[k] || null, setProperty: (k, v) => { store[k] = v; } }) };
const bad = [], check = (name, ok) => ok || bad.push(name);
check('wrong key', saveEpkWords({ key: 'x', words: { bio: 'hi' } }).ok === false && !store.EPK_WORDS);
saveEpkWords({ key: 'k', words: { bio: ' New bio ', song1: '  ', nope: 'x' } });
check('saves, trims, drops', JSON.stringify(epkWords().words) === JSON.stringify({ bio: 'New bio' }));
const full = {}; Object.keys(EPK_WORDS).forEach((k) => (full[k] = 'é'.repeat(5000)));
saveEpkWords({ key: 'k', words: full });
check('cut to length', epkWords().words.bio.length === EPK_WORDS.bio);
check('under 9 KB', unescape(encodeURIComponent(store.EPK_WORDS)).length < 9000);
bad.length ? 'FAIL: ' + bad.join(', ') : 'PASS'"
