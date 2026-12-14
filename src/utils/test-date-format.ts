/*
 * Project: Umbrella-POS 
 * Company: Umbrella Intelligence Private Limited
 * Copyright (c) 2026 Umbrella Intelligence Private Limited
 * All Rights Reserved.
 *
 * Unauthorized copying, distribution, or modification of this file
 * is strictly prohibited.
 *
 * Developed by: Umbrella Intelligence Private Limited
 * Date: 2026-04-15
 */
import dayjs from 'dayjs';

import { parseDateString, formatDateString } from './date-format-helper';

function runTests() {
  console.log('--- Testing Date Picker Format Stability ---');

  const testCases = [
    '2026-08-25',
    '2024-01-01',
    '2025-12-31',
    '2000-02-29', // Leap year
    '',
    null,
    undefined,
  ];

  let passed = 0;
  let failed = 0;

  for (const testInput of testCases) {
    const dayjsObj = parseDateString(testInput);
    const resultString = formatDateString(dayjsObj);

    if (!testInput) {
      if (resultString === '') {
        console.log(`[PASS] Empty input "${testInput}" -> Dayjs null -> Output ""`);
        passed++;
      } else {
        console.error(`[FAIL] Empty input "${testInput}" -> Expected "" but got "${resultString}"`);
        failed++;
      }
    } else if (resultString === testInput) {
      console.log(
        `[PASS] Input "${testInput}" -> Dayjs ${dayjsObj?.format('YYYY-MM-DD')} -> Output "${resultString}"`
      );
      passed++;
    } else {
      console.error(
        `[FAIL] Input "${testInput}" -> Expected "${testInput}" but got "${resultString}"`
      );
      failed++;
    }
  }

  // Also test picking a date via dayjs object (simulating MUI DatePicker onChange)
  const pickedDate = dayjs('2026-09-15');
  const formattedPicked = formatDateString(pickedDate);
  if (formattedPicked === '2026-09-15') {
    console.log(`[PASS] MUI DatePicker simulated pick (2026-09-15) -> Output "${formattedPicked}"`);
    passed++;
  } else {
    console.error(
      `[FAIL] MUI DatePicker simulated pick -> Expected "2026-09-15" but got "${formattedPicked}"`
    );
    failed++;
  }

  console.log(`\nTest Summary: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
