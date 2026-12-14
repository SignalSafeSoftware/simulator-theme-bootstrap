import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { verifyRelease } from '../scripts/verify-release.mjs';

const revision = 'a'.repeat(40);

test('ordinary branch verification does not impose a publication contract', () => {
    assert.doesNotThrow(() => verifyRelease('refs/heads/develop', '0.1.0', revision, 'b'.repeat(40)));
});

test('a release requires the declared version and full current default revision', () => {
    assert.doesNotThrow(() => verifyRelease('refs/tags/v0.1.0', '0.1.0', revision, revision));
    assert.throws(() => verifyRelease('refs/tags/v0.2.0', '0.1.0', revision, revision), /tag must match/);
    assert.throws(() => verifyRelease('refs/tags/v0.1.0', '0.1.0', 'short', 'short'), /current Git default/);
    assert.throws(() => verifyRelease('refs/tags/v0.1.0', '0.1.0', revision, 'b'.repeat(40)), /current Git default/);
});

test('the actual CLI uses the package version, event ref and explicit revisions', () => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
    const env = { ...process.env, GITHUB_REF: `refs/tags/v${version}` };
    execFileSync(process.execPath, ['scripts/verify-release.mjs', revision, revision], { env });
    assert.throws(() => execFileSync(process.execPath, ['scripts/verify-release.mjs', revision, 'b'.repeat(40)], { env, stdio: 'pipe' }));
    delete env.GITHUB_REF;
    execFileSync(process.execPath, ['scripts/verify-release.mjs'], { env });
});
