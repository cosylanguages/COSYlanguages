'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');

test('the local daily bank passes its quality audit', () => {
    const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'audit-daily-quality.js')], {
        cwd: ROOT,
        encoding: 'utf8'
    });
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /No structural defects found\./);
});
