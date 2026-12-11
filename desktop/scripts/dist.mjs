// Builds the release packages into release/.
//   node scripts/dist.mjs            all targets (on Windows: only the Windows package)
//   node scripts/dist.mjs win mac    selected targets: win, mac, linux
// macOS and Linux packages need symlinks and Unix permissions, so build them on macOS or Linux (WSL works too).
import { packager } from '@electron/packager';
import * as ResEdit from 'resedit';
import * as PELibrary from 'pe-library';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, copyFileSync, chmodSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const NAME = pkg.productName, META = pkg.desktop;
const VERSION = pkg.version, SHORT = VERSION.split('.').slice(0, 2).join('.');
const ELECTRON = pkg.devDependencies.electron.replace(/^[^\d]*/, '');
const OUT = join(root, 'release'), DIST = join(root, 'dist');
const onWindows = process.platform === 'win32';

let targets = process.argv.slice(2);
if (!targets.length) targets = onWindows ? ['win'] : ['win', 'mac', 'linux'];
for (const t of targets) if (!['win', 'mac', 'linux'].includes(t)) throw new Error('unknown target: ' + t);
if (onWindows && targets.some(t => t !== 'win')) throw new Error('build the macOS and Linux packages on macOS or Linux');

const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });
const fill = (file, extra = {}) => {
  let s = readFileSync(join(root, 'scripts', file), 'utf8');
  const v = { NAME, TITLE: META.title, APPID: META.appId, VERSION: SHORT, ...extra };
  for (const [k, x] of Object.entries(v)) s = s.split(`__${k}__`).join(x);
  return s;
};

execFileSync(process.execPath, [join(root, 'scripts', 'copy-web.mjs')], { stdio: 'inherit' });
mkdirSync(OUT, { recursive: true });

const common = {
  dir: root, name: NAME, out: DIST, overwrite: true, asar: true, electronVersion: ELECTRON,
  appVersion: VERSION, appCopyright: META.copyright,
  ignore: [/^\/dist($|\/)/, /^\/release($|\/)/, /^\/scripts($|\/)/, /^\/node_modules($|\/)/],
};

if (targets.includes('win')) {
  const [dir] = await packager({ ...common, platform: 'win32', arch: 'x64' });
  // Icon and version information are written with resedit, so no Wine is needed on macOS/Linux.
  const exe = join(dir, NAME + '.exe');
  const ex = PELibrary.NtExecutable.from(readFileSync(exe), { ignoreCert: true });
  const res = PELibrary.NtExecutableResource.from(ex);
  const ico = ResEdit.Data.IconFile.from(readFileSync(join(root, 'build', 'icon.ico')));
  for (const g of ResEdit.Resource.IconGroupEntry.fromEntries(res.entries))
    ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, ico.icons.map(i => i.data));
  const [a, b, c] = VERSION.split('.').map(Number);
  for (const v of ResEdit.Resource.VersionInfo.fromEntries(res.entries)) {
    v.setStringValues({ lang: 1033, codepage: 1200 }, {
      FileDescription: META.title, ProductName: META.title, CompanyName: META.company,
      LegalCopyright: META.copyright, OriginalFilename: NAME + '.exe', InternalName: NAME,
    });
    v.setFileVersion(a, b, c, 0); v.setProductVersion(a, b, c, 0); v.outputToResourceEntries(res.entries);
  }
  res.outputResource(ex); writeFileSync(exe, Buffer.from(ex.generate()));
  const zip = join(OUT, `${NAME}-${SHORT}-Windows-x64.zip`); rmSync(zip, { force: true });
  if (onWindows) run('powershell', ['-NoProfile', '-Command', `Compress-Archive -Path '${dir}' -DestinationPath '${zip}'`]);
  else run('zip', ['-qr', '-9', zip, `${NAME}-win32-x64`], DIST);
  console.log('created', zip);
}

if (targets.includes('mac')) {
  for (const [arch, label] of [['arm64', 'AppleSilicon'], ['x64', 'Intel']]) {
    const [dir] = await packager({
      ...common, platform: 'darwin', arch, icon: join(root, 'build', 'icon.icns'),
      appBundleId: META.appId, appCategoryType: 'public.app-category.puzzle-games',
      extendInfo: join(root, 'build', 'extra.plist'), darwinDarkModeSupport: true,
    });
    // The packager writes the ASCII product name as CFBundleDisplayName; show the real title in Finder and the Dock.
    const plist = join(dir, NAME + '.app', 'Contents', 'Info.plist');
    const esc = META.title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let p = readFileSync(plist, 'utf8');
    if (/<key>CFBundleDisplayName<\/key>/.test(p)) p = p.replace(/(<key>CFBundleDisplayName<\/key>\s*<string>)[^<]*(<\/string>)/, `$1${esc}$2`);
    else p = p.replace(/<dict>/, `<dict>\n\t<key>CFBundleDisplayName</key>\n\t<string>${esc}</string>`);
    writeFileSync(plist, p);
    writeFileSync(join(dir, 'README-macOS.txt'), fill('README-macOS.txt'));
    const zip = join(OUT, `${NAME}-${SHORT}-macOS-${label}.zip`); rmSync(zip, { force: true });
    run('zip', ['-qry', '-9', zip, NAME + '.app', 'README-macOS.txt'], dir);
    console.log('created', zip);
  }
}

if (targets.includes('linux')) {
  for (const arch of ['x64', 'arm64']) {
    const [dir] = await packager({ ...common, platform: 'linux', arch });
    copyFileSync(join(root, 'build', 'icon.png'), join(dir, 'icon.png'));
    for (const f of ['run.sh', 'install.sh']) { writeFileSync(join(dir, f), fill('linux/' + f)); chmodSync(join(dir, f), 0o755); }
    writeFileSync(join(dir, 'README-Linux.txt'), fill('README-Linux.txt'));
    chmodSync(dir, 0o755);
    const tgz = join(OUT, `${NAME}-${SHORT}-Linux-${arch}.tar.gz`); rmSync(tgz, { force: true });
    run('tar', ['--owner=0', '--group=0', '--numeric-owner', '-czf', tgz, `${NAME}-linux-${arch}`], DIST);
    console.log('created', tgz);
  }
}
