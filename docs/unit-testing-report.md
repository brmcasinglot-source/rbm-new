# Unit Testing Report

## Scope

This unit-test suite verifies deterministic business logic and parsing functions in the frontend:

- Student intervention-plan parsing
- Student name and LRN/ID text parsing
- Casinglot National High School ID recognition
- YouTube thumbnail URL parsing
- Report priority calculation
- Analytics aggregation
- Anonymous identity handling
- CSV export formatting

## Test Setup

- Framework: Vitest
- Browser-like environment: jsdom
- Commands:
  - `npm test`
  - `npm run test:watch`
- Test files:
  - `src/lib/studentOffensePlan.test.js`
  - `src/lib/studentIdOcr.test.js`
  - `src/lib/videoUtils.test.js`
  - `src/data/store.test.js`

## Result Summary

- Initial run: 18 tests executed; 15 passed; 3 failed.
- Failures were corrected test-fixture issues:
  - Two YouTube fixture IDs were not the required 11-character format.
  - One priority expectation used Medium for a report covered by the existing Low-after-14-days rule.
- Final run: 19 tests executed across 4 test files; 19 passed; 0 failed.
- Verification date: 2026-12-10

## Coverage Limits

These tests are unit tests, not end-to-end tests. They do not replace manual or automated browser testing of:

- Supabase Edge Function authentication
- Database permissions and migrations
- File uploads and Storage
- Tesseract OCR model output
- Browser rendering and responsive layouts
- Email delivery
