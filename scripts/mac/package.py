"""Build the Apple Silicon app from the tested Worker and a reviewed SQLite release dataset."""
import argparse
import hashlib
import os
from pathlib import Path
import plistlib
import shutil
import sqlite3
import subprocess
import tarfile
import tempfile
import zipfile

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SCRIPTS = ROOT / 'scripts'
MAC = SCRIPTS / 'mac'
TITLE = 'TAKI App Intelligence 3.0.1'
NODE = 'node-v24.24.0-darwin-arm64'
NODE_SHA256 = 'a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14'


def package(args, work):
    app = work / (TITLE + '.app')
    contents = app / 'Contents'
    service = contents / 'Resources/service'
    runtime = contents / 'Resources/runtime'
    for path in [contents / 'MacOS', runtime, service / 'drizzle', service / 'scripts', service / 'dist/server']:
        path.mkdir(parents=True)
    if hashlib.sha256(args.node.read_bytes()).hexdigest() != NODE_SHA256:
        raise ValueError('Unexpected Node.js archive')
    with tarfile.open(args.node) as archive:
        for item in ['bin/node', 'LICENSE']:
            member = archive.getmember(NODE + '/' + item)
            assert member.isfile()
            with archive.extractfile(member) as source, (runtime / Path(item).name).open('wb') as out:
                shutil.copyfileobj(source, out)
    (runtime / 'node').chmod(0o755)
    subprocess.run(['go','build','-trimpath','-ldflags','-s -w','-o',str(contents / 'MacOS/TAKI'),str(MAC / 'launcher.go')],
                   check=True, env={**os.environ, 'GOOS':'darwin','GOARCH':'arm64','CGO_ENABLED':'0'})
    for source in (ROOT / 'drizzle').glob('*.sql'):
        shutil.copyfile(source, service / 'drizzle' / source.name)
    for name in ['package.json','scripts/local.mjs','scripts/desktop.mjs','scripts/workstation.mjs','dist/server/index.js']:
        shutil.copyfile(ROOT / name, service / name)
    # Package only the named snapshot tables. Never distribute user profiles, audit decisions or private configuration.
    src = sqlite3.connect(args.seed.resolve().as_uri() + '?mode=ro', uri=True)
    db = sqlite3.connect(service / 'starter.sqlite')
    for path in sorted((ROOT / 'drizzle').glob('*.sql')):
        db.executescript(path.read_text())
    tables = ['trending_charts','trending_chart_entries','review_scans','factory_projects','factory_editions','factory_repositories']
    for table in tables:
        if src.execute("SELECT 1 FROM sqlite_master WHERE name=? AND type='table'", (table,)).fetchone():
            cursor = src.execute('SELECT * FROM ' + table)
            fields = [d[0] for d in cursor.description]
            expected = [r[1] for r in db.execute('PRAGMA table_info(' + table + ')')]
            if fields != expected:
                raise ValueError('Unexpected schema in ' + table)
            placeholders = ','.join(['?'] * len(fields))
            db.executemany('INSERT INTO ' + table + ' VALUES (' + placeholders + ')', cursor)
    db.commit()
    assert db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok'
    assert not db.execute('PRAGMA foreign_key_check').fetchall()
    db.close()
    src.close()
    metadata = {
        'CFBundleDisplayName':TITLE,'CFBundleName':TITLE,'CFBundleExecutable':'TAKI',
        'CFBundleIdentifier':'vn.taki.appintelligence.local30','CFBundleIconFile':'TAKI.icns',
        'CFBundleInfoDictionaryVersion':'6.0','CFBundlePackageType':'APPL','CFBundleShortVersionString':'3.0.1',
        'CFBundleVersion':'301','LSMinimumSystemVersion':'13.5','LSUIElement':True,
        'LSArchitecturePriority':['arm64'],'CFBundleDevelopmentRegion':'vi','NSHighResolutionCapable':True
    }
    (contents / 'Info.plist').write_bytes(plistlib.dumps(metadata))
    icon = work / 'icon.png'
    subprocess.run(['inkscape', str(MAC / 'TAKI.svg'), '--export-filename='+str(icon), '--export-width=1024','--export-height=1024'], check=True)
    Image.open(icon).convert('RGBA').save(contents / 'Resources/TAKI.icns')
    final = work / 'signed' / app.name
    subprocess.run([args.rcodesign, 'sign', '--exclude','**/runtime/node', str(app), str(final)], check=True)
    signed = final / 'Contents'
    assert (signed / 'Resources/runtime/node').read_bytes() == (runtime / 'node').read_bytes()
    inventory = plistlib.loads((signed / '_CodeSignature/CodeResources').read_bytes())['files2']
    for name, digest in inventory.items():
        assert hashlib.sha256((signed / name).read_bytes()).digest() == digest['hash2']
    temp = work / 'release.zip'
    with zipfile.ZipFile(temp,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as output:
        for item in sorted(final.rglob('*')):
            if item.is_file():
                output.write(item, item.relative_to(final.parent))
    with zipfile.ZipFile(temp) as check:
        assert check.testzip() is None
        for item in check.infolist():
            if Path(item.filename).name in ('TAKI','node'):
                assert (item.external_attr >> 16) & 0o111
    shutil.copyfile(temp,args.output)
    print(args.output.name, args.output.stat().st_size, hashlib.sha256(args.output.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ['node','seed','output']:
        parser.add_argument('--'+name, required=True, type=Path)
    parser.add_argument('--rcodesign',default='rcodesign')
    args = parser.parse_args()
    if args.output.exists():
        parser.error('Choose a new ZIP path')
    with tempfile.TemporaryDirectory(dir=args.output.parent) as scratch:
        package(args,Path(scratch))
