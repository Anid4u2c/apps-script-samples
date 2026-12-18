const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function load(path, globals) { const ctx = vm.createContext({...globals, console}); vm.runInContext(fs.readFileSync(path, 'utf8'), ctx); return ctx; }
test('deduplication preserves prototype keys and comma-containing rows', () => {
  const rows = [['__proto__', ''], ['a,b', 'c'], ['a', 'b,c'], ['__proto__', '']]; let written, cleared;
  const sheet = {getDataRange: () => ({getValues: () => rows}), getRange: (...args) => ({setValues: v => {written = JSON.parse(JSON.stringify(v));}, clearContent: () => {cleared = args;}})};
  load('sheets/removingDuplicates/removingDuplicates.gs', {SpreadsheetApp: {getActiveSheet: () => sheet}}).removeDuplicates();
  assert.deepEqual(written, rows.slice(0, 3)); assert.deepEqual(cleared, [4, 1, 1, 2]);
});
test('mail merge continues past sent rows', () => {
  const sent = []; const sheet = {getRange: (r) => r === 2 ? {getValues: () => [['a', 'old', 'email sent'], ['b', 'new', '']]} : {setValue() {}}};
  load('gmail/sendingEmails/sendingEmails.gs', {SpreadsheetApp: {getActiveSheet: () => sheet, flush() {}}, MailApp: {sendEmail: (to) => sent.push(to)}}).sendNonDuplicateEmails(); assert.deepEqual(sent, ['b']);
});
test('calendar sync advances through empty pages and skipped events', () => {
  const pages = [{nextPageToken: 'next'}, {items: [{status: 'cancelled'}, {start: {date: '2026-01-01'}}, {start: {dateTime: '2026-01-02T00:00:00Z'}}], nextSyncToken: 'done'}]; let token;
  const globals = {PropertiesService: {getUserProperties: () => ({getProperty: () => null, setProperty: (_, value) => {token = value;}})}, Calendar: {Events: {list: () => pages.shift()}}};
  load('advanced/calendar.gs', globals).logSyncedEvents('primary', false); assert.equal(token, 'done'); assert.equal(pages.length, 0);
});
