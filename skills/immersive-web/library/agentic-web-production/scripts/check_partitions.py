#!/usr/bin/env python3
"""Validate parallel task manifests for overlapping write scopes and missing gates."""
import argparse
import json

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('manifest', help='JSON array of {id,reads,writes,deliverable,acceptance}')
    args = p.parse_args()
    with open(args.manifest, encoding='utf-8') as f:
        tasks = json.load(f)
    errors, owners = [], {}
    ids = set()
    for task in tasks:
        tid = task.get('id')
        if not tid or tid in ids:
            errors.append(f'missing or duplicate id: {tid}')
        ids.add(tid)
        for key in ('writes', 'deliverable', 'acceptance'):
            if not task.get(key):
                errors.append(f'{tid}: missing {key}')
        for target in task.get('writes', []):
            if target in owners:
                errors.append(f'write overlap: {target}: {owners[target]} and {tid}')
            owners[target] = tid
    print(json.dumps({'valid': not errors, 'taskCount': len(tasks), 'errors': errors}, ensure_ascii=False, indent=2))
    raise SystemExit(2 if errors else 0)
if __name__ == '__main__':
    main()
