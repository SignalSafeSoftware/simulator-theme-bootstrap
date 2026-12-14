import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { smokePackage } from '../scripts/smoke-package.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

async function withPackage(change, expected) {
    const fixture = mkdtempSync(join(tmpdir(), 'theme-package-contract-'));
    try {
        for (const file of ['src', 'styles.css', 'appearance.js', 'appearance.d.ts', 'package.json']) {
            cpSync(join(root, file), join(fixture, file), { recursive: true });
        }
        const edit = (file, update) => {
            const path = join(fixture, file);
            writeFileSync(path, update(readFileSync(path, 'utf8')));
        };
        change(edit);
        await assert.rejects(smokePackage(fixture), expected);
    } finally {
        rmSync(fixture, { recursive: true, force: true });
    }
}

test('package checker and its real CLI accept the supported published theme', async () => {
    await smokePackage();
    assert.match(
        execFileSync(process.execPath, ['scripts/smoke-package.mjs'], { cwd: root, encoding: 'utf8' }),
        /smoke:package OK/,
    );
    assert.match(
        execFileSync(process.execPath, ['scripts/smoke-package.mjs', root], { cwd: root, encoding: 'utf8' }),
        /smoke:package OK/,
    );
});

test('packaging rejects empty styles and omitted stylesheet imports', async () => {
    await withPackage((edit) => edit('src/nav.css', () => ' '), /non-empty CSS/);
    await withPackage(
        (edit) => edit('styles.css', (css) => css.replace('./src/nav.css', './missing.css')),
        /must import src\/nav.css/,
    );
});

test('customization tokens and semantic chrome/history hooks are required', async () => {
    await withPackage(
        (edit) => edit('src/tokens.css', (css) => css.replaceAll('--simulator-compose-action-size', '--removed')),
        /customization token/,
    );
    await withPackage(
        (edit) =>
            edit('src/apps/screen-chrome.css', (css) => css.replaceAll('.simulator-email__compose-action', '.removed')),
        /semantic presentation hook/,
    );
    await withPackage(
        (edit) =>
            edit('src/apps/phone-history.css', (css) => css.replaceAll('.simulator-phone-history-row', '.removed')),
        /semantic history hook/,
    );
});

test('default palette must be resolvable and meet contrast requirements', async () => {
    const background = /--simulator-bg: [^;]+;/;
    await withPackage(
        (edit) => edit('src/tokens.css', (css) => css.replace(background, '--simulator-bg: ;')),
        /default palette color/,
    );
    await withPackage(
        (edit) => edit('src/tokens.css', (css) => css.replace(background, '--simulator-bg: invalid;')),
        /Unsupported default palette/,
    );
    await withPackage(
        (edit) => edit('src/tokens.css', (css) => css.replace(background, '--simulator-bg: var(--simulator-text);')),
        /contrast/,
    );
});

test('published appearance runtime, declaration, exports and CSS defaults must agree', async () => {
    await withPackage((edit) => edit('appearance.d.ts', () => ' '), /artifact missing/);
    await withPackage(
        (edit) =>
            edit('package.json', (text) => {
                const manifest = JSON.parse(text);
                manifest.files = manifest.files.filter((file) => file !== 'appearance.js');
                return JSON.stringify(manifest);
            }),
        /artifact missing/,
    );
    for (const field of ['types', 'import']) {
        await withPackage(
            (edit) =>
                edit('package.json', (text) => {
                    const manifest = JSON.parse(text);
                    manifest.exports['./appearance'][field] = './missing';
                    return JSON.stringify(manifest);
                }),
            /explicit runtime and type exports/,
        );
    }
    await withPackage(
        (edit) =>
            edit('package.json', (text) => {
                const manifest = JSON.parse(text);
                delete manifest.exports['./appearance'];
                return JSON.stringify(manifest);
            }),
        /explicit runtime and type exports/,
    );
    await withPackage(
        (edit) => edit('src/tokens.css', (css) => css.replace(/--simulator-bg: [^;]+;/, '--simulator-bg: #000000;')),
        /defaults must agree/,
    );
});
