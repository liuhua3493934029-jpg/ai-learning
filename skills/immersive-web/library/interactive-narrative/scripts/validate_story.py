#!/usr/bin/env python3
"""Validate story JSON with expression variants and finite branching."""
import argparse
import json
import sys

def validate(data):
    errors = []
    nodes = data.get('nodes')
    if not isinstance(nodes, dict) or not nodes:
        return ['nodes must be a non-empty object']
    start = data.get('start')
    if start not in nodes:
        errors.append('start must reference an existing node')
    expressions = set(data.get('expressions', []))
    if len(expressions) < 2:
        errors.append('declare at least two expression ids')
    for key, node in nodes.items():
        if not node.get('text'):
            errors.append(f'{key}: missing text')
        expression = node.get('expression')
        if expression and expression not in expressions:
            errors.append(f'{key}: unknown expression {expression}')
        targets = []
        if node.get('next'):
            targets.append(node['next'])
        for choice in node.get('choices', []):
            if not choice.get('label') or not choice.get('next'):
                errors.append(f'{key}: each choice needs label and next')
            targets.append(choice.get('next'))
        for target in targets:
            if target not in nodes:
                errors.append(f'{key}: missing target {target}')
        if not targets and not node.get('ending'):
            errors.append(f'{key}: non-ending node has no outgoing target')
    reachable = set()
    stack = [start] if start in nodes else []
    while stack:
        key = stack.pop()
        if key in reachable:
            continue
        reachable.add(key)
        node = nodes[key]
        stack.extend([node['next']] if node.get('next') else [])
        stack.extend(c.get('next') for c in node.get('choices', []) if c.get('next'))
    unreachable = sorted(set(nodes) - reachable)
    if unreachable:
        errors.append('unreachable nodes: ' + ', '.join(unreachable))
    return errors

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('story')
    args = p.parse_args()
    with open(args.story, encoding='utf-8') as f:
        data = json.load(f)
    errors = validate(data)
    print(json.dumps({'valid': not errors, 'errors': errors, 'nodeCount': len(data.get('nodes', {}))}, ensure_ascii=False, indent=2))
    sys.exit(2 if errors else 0)
if __name__ == '__main__':
    main()
