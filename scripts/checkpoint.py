"""Package a clean project or independently verify an existing project archive."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

root = Path(__file__).resolve().parents[1]
destination = root.parent / 'ENTROPY-STUDIO-LATEST.zip'


def git(*args, cwd=root):
    return subprocess.check_output(['git', *args], cwd=cwd)


def tree(commit, cwd):
    records = git('ls-tree', '-r', '-z', commit, cwd=cwd).split(b'\0')
    files = {}
    for record in filter(None, records):
        header, name = record.split(b'\t', 1)
        mode, kind, oid = header.split()
        if kind != b'blob' or mode not in (b'100644', b'100755'):
            raise ValueError(f'Unsupported project entry: {name!r}')
        files[name.decode()] = oid.decode()
    return files


def verify(archive):
    with zipfile.ZipFile(archive) as z, tempfile.TemporaryDirectory() as work:
        manifest = json.loads(z.read('CHECKPOINT.json'))
        hashes = manifest['sha256']
        if sorted(z.namelist()) != sorted([*hashes, 'CHECKPOINT.json']):
            raise ValueError('Missing, duplicate or unlisted archive entry.')
        for name, digest in hashes.items():
            if hashlib.sha256(z.read(name)).hexdigest() != digest:
                raise ValueError(f'Checksum mismatch: {name}')
        bundle = Path(work) / 'repository.bundle'
        bundle.write_bytes(z.read(bundle.name))
        repo = Path(work) / 'restored.git'
        git('init', '--bare', '-q', repo)
        git('bundle', 'verify', bundle, cwd=repo)
        git('fetch', '-q', bundle, '+refs/*:refs/*', cwd=repo)
        git('fsck', '--full', '--no-dangling', cwd=repo)
        commit = git('rev-parse', 'refs/heads/studio', cwd=repo).decode().strip()
        if commit != manifest['commit']:
            raise ValueError('Bundle studio branch differs from checkpoint commit.')
        files = tree(commit, repo)
        if set(files) | {bundle.name} != set(hashes):
            raise ValueError('Project tree differs from archive file list.')
        for name, oid in files.items():
            if hashlib.sha256(git('cat-file', 'blob', oid, cwd=repo)).hexdigest() != hashes[name]:
                raise ValueError(f'Archive differs from committed file: {name}')
        return commit


def package():
    if git('status', '--porcelain').strip():
        raise ValueError('Commit all project changes before packaging.')
    commit = git('rev-parse', 'HEAD').decode().strip()
    with tempfile.TemporaryDirectory(dir=root.parent) as temp:
        bundle = Path(temp) / 'repository.bundle'
        git('bundle', 'create', bundle, '--branches', '--tags')
        archive = Path(temp) / destination.name
        hashes = {}
        with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED, compresslevel=5) as z:
            for name, oid in tree(commit, root).items():
                data = git('cat-file', 'blob', oid)
                hashes[name] = hashlib.sha256(data).hexdigest()
                z.writestr(name, data)
            data = bundle.read_bytes()
            hashes[bundle.name] = hashlib.sha256(data).hexdigest()
            z.writestr(bundle.name, data)
            z.writestr('CHECKPOINT.json', json.dumps({'commit':commit, 'sha256':hashes}, indent=2))
        verify(archive)
        # A concurrent packager can build separately, but only one may advance LATEST.
        lock_dir = destination.with_suffix('.lock')
        lock_dir.mkdir()
        try:
            if destination.exists():
                previous = verify(destination)
                git('merge-base', '--is-ancestor', previous, commit)
            if git('rev-parse', 'HEAD').decode().strip() != commit:
                raise ValueError('Project advanced during packaging.')
            os.replace(archive, destination)
        finally:
            lock_dir.rmdir()
    print(destination, commit, hashlib.sha256(destination.read_bytes()).hexdigest())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify', type=Path, metavar='ZIP', help='verify without replacing the archive')
    args = parser.parse_args()
    if args.verify:
        print(verify(args.verify))
    else:
        package()
