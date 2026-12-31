from pathlib import Path
import hashlib
rows = Path('SHA256SUMS.txt').read_text().splitlines()
for row in rows:
    expected, name = row.split('  ', 1)
    if hashlib.sha256(Path(name).read_bytes()).hexdigest() != expected:
        raise SystemExit('Mismatch: ' + name)
print('Verified', len(rows), 'tracked files')
