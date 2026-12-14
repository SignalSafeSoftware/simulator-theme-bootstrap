import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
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
        change(edit, fixture);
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
});

test('packed CLI uses only its runner-owned directory and rejects unsupported arguments', () => {
    const temporary = mkdtempSync(join(tmpdir(), 'theme-runner-contract-'));
    const env = { ...process.env, RUNNER_TEMP: temporary };
    try {
        const packed = join(temporary, 'theme-package', 'package');
        mkdirSync(packed, { recursive: true });
        for (const file of ['src', 'styles.css', 'appearance.js', 'appearance.d.ts', 'package.json']) {
            cpSync(join(root, file), join(packed, file), { recursive: true });
        }
        assert.match(execFileSync(process.execPath, ['scripts/smoke-package.mjs', '--packed'], { cwd: root, env, encoding: 'utf8' }), /smoke:package OK/);
        for (const args of [['unsupported-mode'], ['--packed', 'extra']]) {
            assert.throws(() => execFileSync(process.execPath, ['scripts/smoke-package.mjs', ...args], { cwd: root, env, stdio: 'pipe' }), /Use no arguments/);
        }
        for (const value of [undefined, 'relative-directory']) {
            if (value === undefined) delete env.RUNNER_TEMP;
            else env.RUNNER_TEMP = value;
            assert.throws(() => execFileSync(process.execPath, ['scripts/smoke-package.mjs', '--packed'], { cwd: root, env, stdio: 'pipe' }), /absolute RUNNER_TEMP/);
        }
    } finally {
        rmSync(temporary, { recursive: true, force: true });
    }
});

test('package inspection rejects non-directory roots and non-file inputs', async () => {
    await assert.rejects(smokePackage(join(root, 'appearance.js')), /package directory/);
    await withPackage((edit, fixture) => {
        rmSync(join(fixture, 'src/nav.css'));
        mkdirSync(join(fixture, 'src/nav.css'));
    }, /regular package file/);
});

test('package roots and inspected files cannot redirect through symbolic links', async () => {
    const temporary = mkdtempSync(join(tmpdir(), 'theme-boundary-contract-'));
    try {
        const link = join(temporary, 'linked-package');
        symlinkSync(root, link, 'dir');
        await assert.rejects(smokePackage(link), /package directory/);
        await assert.rejects(smokePackage(link + '/'), /package directory/);
        const control = join(temporary, 'control.css');
        writeFileSync(control, '/* boundary control */');
        for (const target of [control, 'tokens.css']) {
            await withPackage((edit, fixture) => {
                rmSync(join(fixture, 'src/nav.css'));
                symlinkSync(target, join(fixture, 'src/nav.css'));
            }, /must stay within the package without symbolic links/);
        }
    } finally {
        rmSync(temporary, { recursive: true, force: true });
    }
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
