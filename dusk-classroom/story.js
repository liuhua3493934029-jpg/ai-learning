const zhi = '许栀';
const you = '你';

export const opening = [
  { speaker: zhi, text: '你还没走？来，帮我评评。这是猫吧？', acting: 'greet', voice: 'opening-0' },
  { speaker: you, text: '黑板右下角那只？', acting: 'observe' },
  { speaker: zhi, text: '对呀！后排说像发了芽的土豆。你看，那两根明明是耳朵。', acting: 'board', voice: 'opening-2' },
  { speaker: you, text: '我第一眼就看出来了。', acting: 'hip' },
  { speaker: zhi, text: '你刚刚那一眼可真够长的！', acting: 'laugh', voice: 'opening-4' },
  { speaker: zhi, text: '板擦都拿起来了。哎，要不先给它留点什么？', acting: 'invite', voice: 'opening-5' },
];

export const replies = [
  {
    label: '画一顶王冠',
    lines: [
      { speaker: you, text: '给它画顶王冠。明天谁来擦黑板，都得先请示它。', acting: 'crown-sketch' },
      { speaker: zhi, text: '好嘞！王冠画歪一点。长得像土豆也可以当国王。', acting: 'crown', voice: 'reply-crown' },
    ],
  },
  {
    label: '写上「值日班长」',
    lines: [
      { speaker: you, text: '写「值日班长」。明天有人问，就说今天是它擦的。', acting: 'monitor-sketch' },
      { speaker: zhi, text: '好主意。那桌子没擦干净，也算它头上。', acting: 'monitor', voice: 'reply-monitor' },
    ],
  },
];

export const closing = [
  { speaker: zhi, text: '不过我们得趁小周回来锁门之前画完。', acting: 'door', voice: 'closing-0' },
  { speaker: you, text: '钥匙不是在你口袋里吗？', acting: 'realize' },
  { speaker: zhi, text: '……哦。难怪刚才一直叮叮响。', acting: 'keys', voice: 'closing-2', sound: 'keys' },
  { speaker: zhi, text: '那还来得及。递我一支粉笔？', acting: 'ask', voice: 'closing-3' },
];
