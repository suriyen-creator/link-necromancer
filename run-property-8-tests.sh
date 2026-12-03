#!/bin/bash
# Test runner script for Property 8
cd "$(dirname "$0")"
npm test -- tests/extract.property.test.ts --run 2>&1
