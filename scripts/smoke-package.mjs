import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const required = [
    'styles.css',
    'src/tokens.css',
    'src/primitives/buttons.css',
    'src/primitives/forms.css',
    'src/primitives/lists.css',
    'src/primitives/badges.css',
    'src/primitives/typography.css',
    'src/primitives/surfaces.css',
    'src/primitives/spacing.css',
    'src/device-shell.css',
    'src/host-device.css',
    'src/apps/phone-controls.css',
    'src/frame.css',
    'src/nav.css',
    'src/apps/screen-chrome.css',
    'src/apps/phone-shared.css',
    'src/apps/phone-history.css',
    'src/apps/phone-contacts.css',
    'src/apps/phone-dial.css',
    'src/apps/phone-incoming-call.css',
    'src/apps/phone-contact-detail.css',
    'src/apps/email.css',
    'src/apps/messages.css',
    'src/apps/home.css',
    'src/apps/settings.css',
    'src/diagnostics.css',
    'src/modals.css',
];

function packagePath(packageRoot, file) {
    const path = join(packageRoot, file);
    const canonical = realpathSync(path);
    if (!canonical.startsWith(packageRoot + sep) || canonical !== path) {
        throw new Error('Package files must stay within the package without symbolic links');
    }
    if (!statSync(canonical).isFile()) {
        throw new Error('Expected a regular package file');
    }
    return canonical;
}

function readPackageFile(packageRoot, file) {
    return readFileSync(packagePath(packageRoot, file), 'utf8');
}

function checkStyles(packageRoot) {
    for (const file of required) {
        const content = readPackageFile(packageRoot, file);
        if (content.trim().length === 0) {
            throw new Error(`Expected non-empty CSS file: ${file}`);
        }
    }

    const entry = readPackageFile(packageRoot, 'styles.css');
    for (const file of required.slice(1)) {
        if (!entry.includes(file.replace('src/', './src/'))) {
            throw new Error(`styles.css must import ${file}`);
        }
    }

    const tokens = readPackageFile(packageRoot, 'src/tokens.css');
    for (const token of [
        '--simulator-screen-header-min-height',
        '--simulator-compose-action-size',
        '--simulator-nav-button-min-height',
        '--simulator-phone-dialer-call-bg',
        '--simulator-phone-history-row-columns',
    ]) {
        if (!tokens.includes(token)) {
            throw new Error(`Expected supported customization token: ${token}`);
        }
    }

    const chrome = readPackageFile(packageRoot, 'src/apps/screen-chrome.css');
    const history = readPackageFile(packageRoot, 'src/apps/phone-history.css');
    for (const hook of [
        '.simulator-screen__header-row',
        '.simulator-email__compose-action',
        '.simulator-messages__compose-action',
        '.simulator-home-settings__back-bar',
    ]) {
        if (!chrome.includes(hook)) {
            throw new Error(`Expected semantic presentation hook: ${hook}`);
        }
    }
    for (const hook of [
        '.simulator-phone-history-search',
        '.simulator-phone-history-entry',
        '.simulator-phone-history-row',
        '.simulator-phone-history-actions',
    ]) {
        if (!history.includes(hook)) {
            throw new Error(`Expected semantic history hook: ${hook}`);
        }
    }

    return tokens;
}

// Read the root palette so default action foregrounds remain legible on mint.
const token = (tokens, name) => {
    const value = tokens.match(new RegExp(`--${name}: ([^;]+);`))?.[1];
    if (!value) throw new Error(`Expected a default palette color for ${name}`);
    if (/^#[0-9a-f]{6}$/i.test(value)) return value;
    const reference = value.match(/^var\(--([a-z-]+)\)$/)?.[1];
    if (reference) return token(tokens, reference);
    throw new Error(`Unsupported default palette value: ${value}`);
};
const luminance = (hex) => {
    const channel = (offset) => {
        const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    };
    return channel(1) * 0.2126 + channel(3) * 0.7152 + channel(5) * 0.0722;
};
function checkContrast(tokens) {
    for (const [foreground, background] of [
        ['simulator-text', 'simulator-bg'],
        ['simulator-muted', 'simulator-panel-bg'],
        ['simulator-accent', 'simulator-panel-bg'],
        ['simulator-nav-active-color', 'simulator-nav-active-bg'],
        ['simulator-phone-dialer-call-color', 'simulator-phone-dialer-call-bg'],
    ]) {
        const values = [luminance(token(tokens, foreground)), luminance(token(tokens, background))];
        const ratio = (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
        if (ratio < 4.5) throw new Error(`${foreground} against ${background}: ${ratio.toFixed(2)}:1 contrast`);
    }
}

async function checkAppearance(packageRoot, tokens) {
    const manifest = JSON.parse(readPackageFile(packageRoot, 'package.json'));
    for (const file of ['appearance.js', 'appearance.d.ts']) {
        if (!manifest.files.includes(file) || !readPackageFile(packageRoot, file).trim()) {
            throw new Error(`Appearance package artifact missing: ${file}`);
        }
    }
    const appearanceExport = manifest.exports['./appearance'];
    if (appearanceExport?.types !== './appearance.d.ts' || appearanceExport?.import !== './appearance.js') {
        throw new Error('Appearance must have explicit runtime and type exports.');
    }
    const appearance = await import(pathToFileURL(packagePath(packageRoot, 'appearance.js')).href);
    if (appearance.appearanceStyle(appearance.defaultAppearance)['--simulator-bg'] !== token(tokens, 'simulator-bg')) {
        throw new Error('Runtime and CSS appearance defaults must agree.');
    }
}

export async function smokePackage(directory = root) {
    const requested = resolve(directory);
    if (!lstatSync(requested).isDirectory()) {
        throw new Error('Expected a package directory without a symbolic link');
    }
    const packageRoot = realpathSync(requested);
    const tokens = checkStyles(packageRoot);
    checkContrast(tokens);
    await checkAppearance(packageRoot, tokens);
}

function cliPackageRoot(args) {
    if (args.length === 0) return root;
    if (args.length !== 1 || args[0] !== '--packed') {
        throw new Error('Use no arguments for the checkout or --packed for the runner-owned archive');
    }
    const temporary = process.env.RUNNER_TEMP;
    if (!temporary || !isAbsolute(temporary)) {
        throw new Error('Packed verification requires an absolute RUNNER_TEMP directory');
    }
    return join(temporary, 'theme-package', 'package');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    await smokePackage(cliPackageRoot(process.argv.slice(2)));
    console.log('simulator-theme-bootstrap smoke:package OK');
}
