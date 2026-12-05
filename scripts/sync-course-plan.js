#!/usr/bin/env node
/**
 * Refreshes the vendored copy of COSYplatform's course plan.
 *
 * COSYlanguages deploys on its own, so it keeps a copy of the canonical plan in
 * data/course-plan.json. Run this from a checkout that has COSYplatform beside
 * COSYlanguages:
 *
 *   node scripts/sync-course-plan.js
 *
 * Then run `node scripts/sync-course-availability.js` to re-render the pages.
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SOURCE = process.env.COSYPLATFORM_PLAN || path.join(ROOT, '..', 'COSYplatform', 'data', 'course-plan.json');
const TARGET = path.join(ROOT, 'data', 'course-plan.json');

function main() {
    if (!fs.existsSync(SOURCE)) {
        console.error(`No course plan at ${SOURCE}`);
        console.error('Set COSYPLATFORM_PLAN to the canonical data/course-plan.json path.');
        process.exit(1);
    }
    const plan = JSON.parse(fs.readFileSync(SOURCE, 'utf8'));
    plan.entry_band = plan.entry_band || { name: 'a1', covers: ['a1'] };
    plan.entry_band.covers = [...new Set(plan.entry_band.covers)];
    const vendored = {
        _source: 'COSYplatform/data/course-plan.json',
        _synced: new Date().toISOString().slice(0, 10),
        ...plan
    };
    fs.writeFileSync(TARGET, JSON.stringify(vendored, null, 2) + '\n', 'utf8');
    console.log(`synced ${Object.keys(plan.courses).length} course families from ${SOURCE}`);
}

if (require.main === module) main();
module.exports = { SOURCE, TARGET };
