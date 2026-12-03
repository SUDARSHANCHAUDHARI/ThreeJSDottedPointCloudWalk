// Control for layout-check.mjs: the page's layout code with the layout seed changed (1337 -> 1338). It must fail.
import assert from 'node:assert/strict';
import { check, pageLayoutCode } from './layout-check.mjs';

const code = pageLayoutCode();
assert.ok(code.includes('mulberry32(1337)'), 'layout seed not found; update the control');
check(code.replace('mulberry32(1337)', 'mulberry32(1338)'));
console.log('control passed: layout-check cannot tell a different forest');
