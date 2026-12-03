// Manual test to verify Property 8 logic
const { uniqueUrls } = require('./lib/extract.ts');

// Test case 1: Duplicates
const links1 = [
  { url: 'https://example.com', start: 0, end: 20 },
  { url: 'https://github.com', start: 25, end: 45 },
  { url: 'https://example.com', start: 50, end: 70 }, // duplicate
];

const result1 = uniqueUrls(links1);
console.log('Test 1 - Duplicates:');
console.log('Input:', links1.map(l => l.url));
console.log('Output:', result1.map(l => l.url));
console.log('Expected: [example.com, github.com]');
console.log('Pass:', JSON.stringify(result1.map(l => l.url)) === JSON.stringify(['https://example.com', 'https://github.com']));
console.log();

// Test case 2: No duplicates
const links2 = [
  { url: 'https://a.com', start: 0, end: 10 },
  { url: 'https://b.com', start: 15, end: 25 },
  { url: 'https://c.com', start: 30, end: 40 },
];

const result2 = uniqueUrls(links2);
console.log('Test 2 - No duplicates:');
console.log('Input:', links2.map(l => l.url));
console.log('Output:', result2.map(l => l.url));
console.log('Expected: same as input');
console.log('Pass:', result2.length === 3);
console.log();

// Test case 3: All duplicates
const links3 = [
  { url: 'https://same.com', start: 0, end: 10 },
  { url: 'https://same.com', start: 15, end: 25 },
  { url: 'https://same.com', start: 30, end: 40 },
];

const result3 = uniqueUrls(links3);
console.log('Test 3 - All duplicates:');
console.log('Input:', links3.map(l => l.url));
console.log('Output:', result3.map(l => l.url));
console.log('Expected: [same.com] with offsets [0, 10)');
console.log('Pass:', result3.length === 1 && result3[0].start === 0 && result3[0].end === 10);
