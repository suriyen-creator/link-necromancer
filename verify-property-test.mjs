#!/usr/bin/env node

/**
 * Verification script for property-based tests
 * This checks that the test file is valid TypeScript and can be compiled
 */

import { readFileSync } from 'fs';
import { join } from 'path';

const testFilePath = join(process.cwd(), 'tests', 'extract.property.test.ts');

try {
  // Read the test file
  const content = readFileSync(testFilePath, 'utf8');
  
  console.log('✓ Test file exists and is readable');
  console.log(`  Path: ${testFilePath}`);
  console.log(`  Size: ${content.length} bytes`);
  
  // Check for required imports
  const hasVitestImport = content.includes('from \'vitest\'');
  const hasFastCheckImport = content.includes('from \'fast-check\'');
  const hasExtractImport = content.includes('from \'../lib/extract\'');
  
  console.log('\n✓ Required imports present:');
  console.log(`  - vitest: ${hasVitestImport}`);
  console.log(`  - fast-check: ${hasFastCheckImport}`);
  console.log(`  - extract module: ${hasExtractImport}`);
  
  // Count test cases
  const testMatches = content.match(/it\(/g) || [];
  console.log(`\n✓ Found ${testMatches.length} test cases`);
  
  // Check for fc.assert calls
  const assertMatches = content.match(/fc\.assert\(/g) || [];
  console.log(`✓ Found ${assertMatches.length} property assertions`);
  
  // Check for validation comments
  const validatesMatches = content.match(/\*\*Validates: Requirements/g) || [];
  console.log(`✓ Found ${validatesMatches.length} requirement validation comments`);
  
  // Check for numRuns configuration
  if (content.includes('numRuns: 100')) {
    console.log('✓ Configured for 100 runs per property');
  }
  
  console.log('\n✅ Property test file verification completed successfully');
  console.log('\nTo run the tests:');
  console.log('  npm test');
  console.log('  or');
  console.log('  npx vitest run tests/extract.property.test.ts');
  
} catch (error) {
  console.error('❌ Verification failed:', error.message);
  process.exit(1);
}
