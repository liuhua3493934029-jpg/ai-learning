function say(voice, text, acting, timing = {}) {
  return { speaker: '许栀', voice, text, acting, ...timing };
}

export const prologue = [
  say('call', '喂——', 'rest', { hold: 320 }),
  say('linger', '那边的同学，还没走吗？', 'turn-back'),
];

export const opening = [
  say('invite', '来得正好，陪我待五分钟吧。', 'arrival-smile'),
  say('easy', '反正今天也没什么急事，对吧？', 'easy'),
  say('pride', '怎么样？我的新作品！', 'show-cat'),
  say('likeness', '特意照着你画的哦。', 'tease'),
];

export const replies = [
  { label: '明明更像你。', line: say('reply-round', '才不像呢！我哪有这么圆？', 'pout') },
  { label: '……这是猫？', line: say('reply-art', '你这人，还真是一点艺术鉴赏能力都没有。', 'indignant') },
];

export const closing = [
  say('draw', '看好了，再给它添上两笔……', 'draw-cat', { tail: 'chalk' }),
  say('dont-laugh', '……不许笑。', 'caught', { hold: 240 }),
  say('chalk', '帮我拿一支新的粉笔吧。', 'reach'),
  say('beside', '就在你旁边。', 'beside', { tail: 'silence' }),
  say('cant-reach', '……果然，还是碰不到呢。', 'withdraw', { hold: 410 }),
  say('knew', '其实呀，从你来到这里的时候，我就知道了。', 'know'),
  say('outside', '你不是这个世界的人。', 'outside', { hold: 330 }),
  say('company', '不过，难得有人来陪我说说话……', 'at-window'),
  say('friends', '就假装我们是普通朋友，不也挺好的吗？', 'back-to-player', { hold: 550 }),
  say('curious', '但是……这个东西，我一直很在意。', 'look-down'),
  say('touch', '咦？真的可以碰到？', 'look-down', { meta: 'touch' }),
  say('realize', '原来如此。', 'look-down', { meta: 'lift' }),
  say('not-you', '虽然我碰不到你……', 'look-down', { meta: 'hold', hold: 230 }),
  say('your-side', '但我可以碰到你那边的东西。', 'look-down', { meta: 'hold' }),
  say('study', '好啦，不耽误你学习了。', 'easy', { meta: 'offer' }),
  say('goodbye', '下次，也要来找我玩哦。', 'easy', { meta: 'offer', tail: 'handover' }),
];
