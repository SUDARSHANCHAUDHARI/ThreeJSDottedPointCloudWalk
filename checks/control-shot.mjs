// Control for shot-check.mjs: the page's shotAt with the unwind removed, so the walk cuts to the tunnel still twisted.
// It must fail.
import assert from 'node:assert/strict';
import { check, pageShotCode } from './shot-check.mjs';

const code = pageShotCode();
const unwind = ' * (1 - smooth(9.6, 12.7, lt))';
assert.ok(code.includes(unwind), 'unwind term not found; update the control');
check(code.replace(unwind, ''));
console.log('control passed: shot-check cannot tell a vortex that never unwinds');
