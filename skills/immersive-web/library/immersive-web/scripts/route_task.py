#!/usr/bin/env python3
"""Deterministically select immersive-web skills for a task description."""
import argparse
import json
from pathlib import Path

RULES = [
    ("immersive-art-direction", ["视觉", "艺术", "美术", "排版", "色彩", "构图", "art", "design", "visual"], 10),
    ("cinematic-web-motion", ["转场", "运镜", "镜头", "动画", "滚动", "gsap", "motion", "transition", "scroll"], 20),
    ("immersive-3d-scenes", ["3d", "三维", "three", "webgl", "webgpu", "第一人称", "场景", "粒子"], 30),
    ("web-game-foundations", ["游戏", "关卡", "碰撞", "物理", "角色控制", "game", "gameplay"], 40),
    ("nb3-live2d-studio", ["live2d", "拆件", "绑骨", "动态立绘", "可动角色", "虚拟角色", "vtuber", "数字人", "看板娘", "面捕", "rig.json", "moc3"], 35),
    ("interactive-narrative", ["叙事", "对话", "galgame", "立绘", "表情", "live2d", "漫画", "story"], 40),
    ("immersive-audio", ["音频", "音乐", "音效", "声画", "audio", "sound", "music"], 50),
    ("agentic-web-production", ["多agent", "多 agent", "并行", "协作", "交叉审查", "multi-agent"], 5),
    ("immersive-web-qa", ["测试", "验收", "playwright", "截图", "录屏", "性能", "移动端", "qa", "test"], 90),
]

def select(task: str, force_all: bool = False):
    text = task.lower()
    selected = []
    for name, words, priority in RULES:
        hits = [word for word in words if word in text]
        if hits or force_all:
            selected.append({"skill": name, "priority": priority, "matched": hits})
    if not any(x["skill"] == "immersive-art-direction" for x in selected):
        selected.append({"skill": "immersive-art-direction", "priority": 10, "matched": ["default"]})
    if not any(x["skill"] == "immersive-web-qa" for x in selected):
        selected.append({"skill": "immersive-web-qa", "priority": 90, "matched": ["mandatory-acceptance"]})
    return sorted(selected, key=lambda x: (x["priority"], x["skill"]))

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("task", help="Natural-language task description")
    parser.add_argument("--all", action="store_true", help="Select every module")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[2]
    result = {
        "orchestrator": "immersive-web",
        "task": args.task,
        "selected": select(args.task, args.all),
        "skillRoot": str(root),
        "requiredGates": ["scope", "art-direction", "implementation", "browser-test", "visual-review", "license-record"],
        "note": "Keyword routing is a checklist aid, not a substitute for reading the selected SKILL.md files."
    }
    print(json.dumps(result, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
