#!/usr/bin/env python3
"""Validate renderer.info-like metrics against explicit device budgets."""
import argparse
import json

BUDGETS = {
    'mobile': {'drawCalls': 100, 'triangles': 150000, 'textures': 24, 'averageFps': 30, 'p95FrameMs': 50},
    'desktop': {'drawCalls': 250, 'triangles': 600000, 'textures': 64, 'averageFps': 50, 'p95FrameMs': 34},
}

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('metrics', help='JSON file containing drawCalls, triangles, textures, averageFps, p95FrameMs')
    p.add_argument('--profile', choices=BUDGETS, default='mobile')
    args = p.parse_args()
    with open(args.metrics, encoding='utf-8') as f:
        data = json.load(f)
    budget = BUDGETS[args.profile]
    checks = {}
    for key, limit in budget.items():
        value = data.get(key)
        checks[key] = {'value': value, 'budget': limit, 'pass': isinstance(value, (int, float)) and (value >= limit if key == 'averageFps' else value <= limit)}
    result = {'profile': args.profile, 'pass': all(x['pass'] for x in checks.values()), 'checks': checks}
    print(json.dumps(result, ensure_ascii=False, indent=2))
    raise SystemExit(0 if result['pass'] else 2)
if __name__ == '__main__':
    main()
