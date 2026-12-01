const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const moneyRoot = path.join(__dirname, '..', 'money');
const excludedTerms = [
  /\b(?:student|education(?:al)?|college)\s+(?:loans?|loan\s+debt|debt|borrowing|borrowers?)\b/i,
  /\b(?:parent|grad|graduate|direct)\s+plus\s+loans?\b/i,
  /\b(?:federal\s+direct|stafford|perkins)\s+loans?\b/i,
  /\b(?:student\s+loan\s+servicers?|public\s+service\s+loan\s+forgiveness|PSLF|FFELP?|studentaid\.gov)\b/i,
];

function coversExcludedTopic(content) {
  const normalized = content.normalize('NFKC')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
    .replace(/[-_\u2010-\u2015]/g, ' ')
    .replace(/\s+/g, ' ');
  return excludedTerms.some(term => term.test(normalized));
}

function checkPublishedFiles(directory) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    const relative = path.relative(moneyRoot, filename);
    assert.equal(coversExcludedTopic(relative), false, relative);
    if (entry.isDirectory()) {
      checkPublishedFiles(filename);
    } else if (/\.(?:html?|json|xml|svg|txt|md)$/i.test(entry.name)) {
      assert.equal(coversExcludedTopic(fs.readFileSync(filename, 'utf8')), false, relative);
    }
  }
}

test('CUAI Money excludes student loans from all published reader and feed files', () => {
  checkPublishedFiles(moneyRoot);
});

test('the Money exclusion catches common terms and distinguishes unrelated borrowing', () => {
  for (const phrase of ['student loans', 'student-loan-autopay', 'student&nbsp;debt',
    'private education loans', 'Parent PLUS loans', 'federal Direct Loan', 'PSLF',
    'a guide to public service loan forgiveness', 'https://studentaid.gov/']) {
    assert.equal(coversExcludedTopic(phrase), true, phrase);
  }
  for (const phrase of ['college savings', 'a student checking account', 'auto loan rates']) {
    assert.equal(coversExcludedTopic(phrase), false, phrase);
  }
});
