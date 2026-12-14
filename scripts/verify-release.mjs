import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function verifyRelease(ref, version, revision, defaultRevision) {
    if (!ref.startsWith('refs/tags/')) return;
    if (ref !== `refs/tags/v${version}`) {
        throw new Error('Release tag must match package.json version');
    }
    if (!/^[0-9a-f]{40}$/.test(revision) || revision !== defaultRevision) {
        throw new Error('Release must use the current Git default revision');
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
    verifyRelease(process.env.GITHUB_REF ?? '', manifest.version, process.argv[2], process.argv[3]);
}
