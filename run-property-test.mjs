#!/usr/bin/env node
import { execSync } from 'child_process';

try {
  console.log('Running property-based tests for extract module...\n');
  
  const result = execSync(
    'npx vitest run tests/extract.property.test.ts',
    {
      cwd: '/data/Projects/kiroween',
      stdio: 'inherit',
      encoding: 'utf8'
    }
  );
  
  console.log('\n✓ All property tests passed!');
  process.exit(0);
} catch (error) {
  console.error('\n✗ Property tests failed');
  process.exit(1);
}
