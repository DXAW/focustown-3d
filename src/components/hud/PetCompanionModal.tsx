'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Send, Sparkles, Utensils, Hand, X, Edit2, Ticket } from 'lucide-react';
import { useRoomStore } from '@/stores/useRoomStore';
import { useUserStore } from '@/stores/useUserStore';
import { useTimerStore } from '@/stores/useTimerStore';
import { THEME_NAMES } from '@/constants/shopItems';
import { getAudioEngine } from '@/lib/audioEngine';
import { dayKey } from '@/lib/utils';
import type { PetKind, ThemeId } from '@/types';

const FORTUNE_POOL = [
  { badge: '大吉', title: '心流如泉', message: '今天思路格外通透，最难的那一页很快就会迎刃而解！', lucky: '热拿铁 · 25分钟番茄' },
  { badge: '上吉', title: '灵感落雪', message: '安静的节奏最适合你，慢慢做完一件小事就足够闪耀。', lucky: '雪山木屋 · 轻钢琴' },
  { badge: '中吉', title: '慢煮时光', message: '不必追赶别人的进度，你的每一步都在稳稳扎根。', lucky: '抹茶拿铁 · 窗边位' },
  { badge: '大吉', title: '星海同频', message: '今天会有意想不到的小惊喜，也许藏在下一轮专注里！', lucky: '太空舱 · 45分钟心流' },
  { badge: '上吉', title: '顺风顺水', message: '海港微风吹散焦虑，放下完美主义，先写下第一行吧。', lucky: '海港灯塔 · Bossa Nova' },
  { badge: '大吉', title: '锦鲤附体', message: '你积累的耐心正在开花，今天效率会比预期高出一大截！', lucky: '森林图书馆 · 萤火虫' },
  { badge: '中吉', title: '暖灯相伴', message: '累了就做一次 4-7-8 深呼吸，照顾好自己也是了不起的进步。', lucky: '雨夜便利店 · Lo-Fi' },
  { badge: '上吉', title: '繁花满径', message: '樱花落下的速度正好，温柔地把今天的清单一项项勾掉吧。', lucky: '樱花天台 · 清脆风铃' },
];

const PET_META: Record<PetKind, { defaultName: string; emoji: string; sound: string; treat: string; voice: 'meow' | 'bark' | 'chirp'; mood: string }> = {
  orange_cat: { defaultName: '小橘', emoji: '🐈', sound: '喵呜～', treat: '小鱼干', voice: 'meow', mood: '呼噜打盹中' },
  rug_cat: { defaultName: '书房大橘', emoji: '🍊', sound: '呼噜呼噜～', treat: '猫条', voice: 'meow', mood: '地毯翻肚皮' },
  cat_figurine: { defaultName: '招财团子', emoji: '🐱', sound: '喵哒～', treat: '小金饼', voice: 'meow', mood: '招手送好运' },
  shiba: { defaultName: '柴柴', emoji: '🐕', sound: '汪呜～', treat: '肉骨头', voice: 'bark', mood: '摇尾求夸奖' },
  bunny: { defaultName: '糯米兔', emoji: '🐰', sound: '啾啾～', treat: '脆胡萝卜', voice: 'chirp', mood: '竖耳认真听' },
};

const SCENE_LINES: Record<ThemeId, string[]> = {
  rainy_cafe: ['窗外雨滴答答的，便利店里面暖洋洋，好适合一起专注呀～', '24小时的暖灯一直亮着，不管多晚我都陪着你！'],
  night_study: ['书房的台灯好温柔，翻书的声音让我安心得想打盹呢～', '地毯软乎乎的，你写累了就低头揉揉我吧！'],
  coastal_train: ['快看车窗外！夕阳把海面染成橘子汽水的颜色啦～', '列车况且况且开着，我们把烦心事都甩在后面！'],
  forest_lib: ['窗外好多发光的小萤火虫，像在给你默默加油一样～', '森林里的木头香让人静下心来，今天的你也很棒！'],
  sakura_rooftop: ['有片樱花瓣落在我头顶啦！快看远处的雪山和铁塔～', '晚风吹得好舒服，专心一会儿我们就一起赏樱吧！'],
  space_pod: ['哇！窗外蓝蓝的地球在慢慢转耶，我们在宇宙里一起学习！', '星星都在偷偷看着你努力发光的样子呢～'],
  snow_chalet: ['壁炉烤得毛毛暖呼呼的！窗外金色阳光穿过雪林照在小木屋上，好梦幻呀～', '下雪的早晨最适合窝在木屋里喝热可可、安安静静把事做完啦！'],
  harbor_cafe: ['灯塔的光一圈一圈扫过海面，小帆船摇呀摇，感觉时间都慢下来了～', '听见远处的海鸥了吗？它说你今天超厉害！'],
  manhattan_park: ['从高空落地窗看下去，中央公园的树海和第五大道的车灯倒影好治愈呀～', '雨夜里的曼哈顿灯火万家，我们就在这盏暖台灯下专心向前吧！'],
  nyc_winter: ['快看窗外！第五大道的巨型圣诞树和远处的帝国大厦都在飘雪里发光耶～', '对着窗外圣诞树许个愿，今天所有待办一定都会顺顺利利完成 🎄'],
  jiangnan_teahouse: ['江南烟雨蒙蒙的，快看石拱桥下慢慢划过的乌篷船，一边围炉煮茶一边专注好惬意呀～', '听着细雨打在青瓦上，连心都静下来啦，累了就窝到沙发上陪我喝杯热茶吧 🍵'],
  shanghai_bund: ['哇！窗外黄浦江对面的东方明珠和陆家嘴三件套亮起来啦，江上游船一闪一闪的～', '在外滩海派书廊里看夜景写东西，感觉整个人都充满干劲啦 ✨'],
  beijing_siheyuan: ['故宫红墙配着满院子飘落的金色银杏叶，晒着北京秋天的太阳好舒服呀～', '金黄琉璃瓦在阳光下闪闪发光，今天也一起元气满满地冲刺目标吧 🍂'],
};

function generatePetReply(input: string, kind: PetKind, nickname: string, theme: ThemeId, focusMinToday: number): string {
  const m = PET_META[kind];
  const s = input.trim();
  if (/累|困|烦|不想|摆烂|好难|压力|焦虑|难过/.test(s)) {
    return `${m.sound} 抱抱${nickname}！累了就真的歇 5 分钟，伸个大懒腰喝口水，不用逼自己太紧，你已经做得比想象中好很多啦！`;
  }
  if (/晚安|睡|拜拜|再见/.test(s)) {
    return `${m.sound} 晚安呀${nickname}～今天也辛苦啦，我会乖乖守在${THEME_NAMES[theme]}等你下次再来！做个甜甜的梦 🌙`;
  }
  if (/加油|鼓励|夸|棒|厉害/.test(s)) {
    return `${m.sound} ${nickname}超级棒！！今天已经在小镇累计专注 ${focusMinToday} 分钟啦，每迈出一小步都在悄悄变强，我永远是你头号粉丝 ✨`;
  }
  if (/吃|饿|饿了|咖啡|奶茶|鱼/.test(s)) {
    return `${m.sound} 嘿嘿我也有点馋${m.treat}了！专注完这一轮，我们一起去奖励自己一杯热饮和小点心吧 ☕`;
  }
  if (/爱你|喜欢|可爱|贴贴|抱/.test(s)) {
    return `${m.sound} 呜哇好害羞～（用力蹭蹭${nickname}的手心）我也最最喜欢陪着你一起安安静静待着啦 💕`;
  }
  if (/书|学习|代码|工作|论文|考研/.test(s)) {
    return `${m.sound} 别怕，把大目标拆成一个 25 分钟的小番茄！我在桌子旁边安静趴着给你当守护神，开始吧 💪`;
  }
  const pool = [
    `${m.sound} 原来是这样呀！${nickname}跟我说话我超开心的，耳朵都竖起来啦～`,
    `${m.sound} 嗯嗯我认真听着呢！不管发生什么，在${THEME_NAMES[theme]}这里都可以慢慢来～`,
    ...SCENE_LINES[theme].map((l) => `${m.sound} ${l}`),
  ];
  return pool[Math.floor(Math.random() * pool.length)];
}

/** 可爱可交互对话的 3D 桌宠陪伴浮窗（支持摸头、喂零食、求鼓励、每日运势签、3D成长饰品与自由聊天） */
export function PetCompanionModal() {
  const petChat = useRoomStore((s) => s.petChat);
  const openPetChat = useRoomStore((s) => s.openPetChat);
  const pulsePet = useRoomStore((s) => s.pulsePet);
  const theme = useRoomStore((s) => s.theme);

  const nickname = useUserStore((s) => s.nickname);
  const petName = useUserStore((s) => s.petName ?? '小橘');
  const setPetName = useUserStore((s) => s.setPetName);
  const petBond = useUserStore((s) => s.petBond ?? 10);
  const addPetBond = useUserStore((s) => s.addPetBond);
  const lastFortuneDate = useUserStore((s) => s.lastFortuneDate ?? '');
  const todayFortune = useUserStore((s) => s.todayFortune ?? null);
  const drawDailyFortune = useUserStore((s) => s.drawDailyFortune);
  const beans = useUserStore((s) => s.beans);
  const addBeans = useUserStore((s) => s.addBeans);
  const sessions = useUserStore((s) => s.sessions);
  const timerPhase = useTimerStore((s) => s.phase);

  const [messages, setMessages] = useState<{ from: 'pet' | 'user'; text: string }[]>([]);
  const [input, setInput] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(petName);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages]);

  const kind: PetKind = petChat?.kind ?? 'orange_cat';
  const meta = PET_META[kind];

  const todayMin = useMemo(() => {
    const todayStr = new Date().toDateString();
    return sessions
      .filter((s) => new Date(s.completedAt).toDateString() === todayStr)
      .reduce((acc, s) => acc + s.durationMinutes, 0);
  }, [sessions]);

  useEffect(() => {
    if (!petChat) return;
    const m = PET_META[petChat.kind];
    const sceneLine = SCENE_LINES[theme][Math.floor(Math.random() * SCENE_LINES[theme].length)];
    const greet =
      timerPhase === 'focus'
        ? `${m.sound} 主人正在认真专注，我小声蹭蹭你～${sceneLine}`
        : timerPhase === 'break'
          ? `${m.sound} 休息时间到啦！快扭扭脖子看看远处，${sceneLine}`
          : `${m.sound} ${nickname}来找我玩啦！${sceneLine}`;
    setMessages([{ from: 'pet', text: greet }]);
    setNameDraft(petName);
  }, [petChat?.at]);

  const level = Math.floor(petBond / 30) + 1;
  const levelProgress = Math.round(((petBond % 30) / 30) * 100);
  const levelTitle = level >= 4 ? '灵魂陪伴搭子' : level === 3 ? '暖心贴贴王' : level === 2 ? '熟悉的小伙伴' : '刚认识的新朋友';
  const today = dayKey(new Date());
  const activeFortune = lastFortuneDate === today ? todayFortune : null;

  const speak = (userText: string | null, petText: string) => {
    setMessages((prev) => {
      const next = userText ? [...prev, { from: 'user' as const, text: userText }, { from: 'pet' as const, text: petText }] : [...prev, { from: 'pet' as const, text: petText }];
      return next.slice(-6);
    });
    pulsePet();
    getAudioEngine()?.petVoice(meta.voice);
  };

  const onPetHead = () => {
    addPetBond(3);
    const bonus = Math.random() < 0.35;
    if (bonus) {
      addBeans(3);
      speak('🖐️ 摸摸头', `${meta.sound} 好舒服呀眯眼睛～把藏在垫子底下的 3 颗咖啡豆送给你！☕ (+3 豆，亲密度 +3)`);
    } else {
      speak('🖐️ 摸摸头', `${meta.sound} 呼噜呼噜～最喜欢${nickname}摸头啦，感觉电量瞬间满格！(亲密度 +3)`);
    }
  };

  const onFeed = () => {
    if (beans < 5) {
      speak(null, `${meta.sound} 咖啡豆还不够 5 颗呢，没关系，陪我专注一会儿就有${meta.treat}吃啦～`);
      return;
    }
    addBeans(-5);
    addPetBond(8);
    speak(`🐟 喂${meta.treat}`, `${meta.sound} 咔嚓咔嚓太香啦！！谢谢${nickname}请客，我一定好好陪你完成今天所有目标！(亲密度 +8)`);
  };

  const onCheer = () => {
    addPetBond(2);
    const note = useTimerStore.getState().taskNote;
    const line = note
      ? `${meta.sound} 「${note}」一定能稳稳拿下的！不用一步到位，先一起安安静静推进 10 分钟吧，我给你摇尾巴助威 ✨`
      : generatePetReply('求鼓励', kind, nickname, theme, todayMin);
    speak('✨ 求鼓励', line);
  };

  const onFortune = () => {
    const picked = FORTUNE_POOL[Math.floor(Math.random() * FORTUNE_POOL.length)];
    const first = drawDailyFortune(today, picked);
    speak(
      '🎋 抽今日运势签',
      `${meta.sound} 帮你叼来一支【${picked.badge} · ${picked.title}】！${picked.message}${first ? '（今日首抽 +10 豆，亲密度 +5）' : ''}`,
    );
  };

  const onSend = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    addPetBond(2);
    const reply = generatePetReply(text, kind, nickname, theme, todayMin);
    speak(text, reply);
  };

  return (
    <AnimatePresence>
      {petChat && (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.95 }}
          className="glass-panel pointer-events-auto fixed bottom-20 left-3 right-3 z-40 rounded-3xl p-4 text-cream-50 md:bottom-5 md:left-auto md:right-5 md:w-[372px]"
        >
          {/* 顶部宠物名片与亲密度 */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/20 text-2xl ring-1 ring-amber-300/40">
                {meta.emoji}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  {editingName ? (
                    <input
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      onBlur={() => {
                        setPetName(nameDraft);
                        setEditingName(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setPetName(nameDraft);
                          setEditingName(false);
                        }
                      }}
                      autoFocus
                      maxLength={8}
                      className="w-24 rounded bg-white/15 px-1.5 py-0.5 text-xs text-cream-50 outline-none"
                    />
                  ) : (
                    <>
                      <span className="text-sm font-bold text-amber-100">{kind === 'orange_cat' ? petName : meta.defaultName}</span>
                      {kind === 'orange_cat' && (
                        <button onClick={() => setEditingName(true)} className="text-cream-200/50 hover:text-amber-200" title="改昵称">
                          <Edit2 className="h-3 w-3" />
                        </button>
                      )}
                    </>
                  )}
                  <span className="rounded-full bg-rose-400/20 px-2 py-0.5 text-[10px] font-semibold text-rose-200">
                    Lv.{level} {levelTitle}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-cream-200/75">
                  <Heart className="h-3 w-3 fill-rose-400 text-rose-400" />
                  <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
                    <div className="h-full rounded-full bg-rose-400 transition-all" style={{ width: `${levelProgress}%` }} />
                  </div>
                  <span className="font-mono">{petBond}</span>
                  <span className="text-amber-200/70">· {meta.mood}</span>
                </div>
              </div>
            </div>
            <button onClick={() => openPetChat(null)} className="rounded-lg p-1.5 text-cream-200/75 hover:bg-white/10">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 3D 成长饰品解锁条 */}
          <div className="mt-2 flex items-center justify-between rounded-xl bg-white/6 px-2.5 py-1 text-[10px] text-cream-200/75">
            <span>3D 成长饰品：</span>
            <div className="flex items-center gap-1.5">
              <span className={petBond >= 20 ? 'text-rose-200 font-semibold' : 'opacity-45'}>🎀 蝴蝶结(20)</span>
              <span className={petBond >= 50 ? 'text-amber-200 font-semibold' : 'opacity-45'}>🔔 金铃(50)</span>
              <span className={petBond >= 90 ? 'text-yellow-200 font-semibold' : 'opacity-45'}>👑 皇冠(90)</span>
            </div>
          </div>

          {/* 今日运势签卡片（抽签后展示） */}
          {activeFortune && (
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-gradient-to-r from-amber-400/20 to-rose-400/15 px-3 py-1.5 text-[11px] ring-1 ring-amber-300/30">
              <div className="min-w-0">
                <span className="mr-1.5 rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-night-900">{activeFortune.badge}</span>
                <span className="font-bold text-amber-100">{activeFortune.title}</span>
                <span className="ml-1.5 text-cream-200/75">宜：{activeFortune.lucky}</span>
              </div>
            </div>
          )}

          {/* 聊天记录区 */}
          <div ref={chatScrollRef} className="mt-2.5 max-h-[155px] space-y-2 overflow-y-auto rounded-2xl bg-black/25 p-3 text-xs">
            {messages.map((m, i) => (
              <div key={i} className={`flex ${m.from === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[86%] rounded-2xl px-3 py-2 leading-relaxed ${
                    m.from === 'user'
                      ? 'bg-amber-400/25 text-amber-100'
                      : 'bg-white/10 text-cream-50'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          {/* 快捷可爱互动按钮（2x2） */}
          <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-[11px]">
            <button
              id="btn-pet-head"
              onClick={onPetHead}
              className="flex items-center justify-center gap-1 rounded-xl bg-white/10 py-1.5 font-semibold text-cream-50 transition hover:bg-rose-400/25"
            >
              <Hand className="h-3.5 w-3.5 text-rose-300" />
              摸摸头
            </button>
            <button
              onClick={onFeed}
              className="flex items-center justify-center gap-1 rounded-xl bg-white/10 py-1.5 font-semibold text-cream-50 transition hover:bg-amber-400/25"
            >
              <Utensils className="h-3.5 w-3.5 text-amber-300" />
              喂零食
            </button>
            <button
              onClick={onCheer}
              className="flex items-center justify-center gap-1 rounded-xl bg-white/10 py-1.5 font-semibold text-cream-50 transition hover:bg-emerald-400/25"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
              求鼓励
            </button>
            <button
              id="btn-pet-fortune"
              onClick={onFortune}
              className="flex items-center justify-center gap-1 rounded-xl bg-amber-400/20 py-1.5 font-semibold text-amber-100 transition hover:bg-amber-400/35"
            >
              <Ticket className="h-3.5 w-3.5 text-amber-300" />
              运势签
            </button>
          </div>

          {/* 自由聊天输入框 */}
          <form onSubmit={onSend} className="mt-2.5 flex gap-1.5">
            <input
              id="input-pet-chat"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`跟${kind === 'orange_cat' ? petName : meta.defaultName}说句话吧（如：有点累 / 求夸夸）`}
              maxLength={40}
              className="flex-1 rounded-xl bg-white/10 px-3 py-1.5 text-xs text-cream-50 placeholder:text-cream-200/45 outline-none focus:ring-1 focus:ring-amber-300"
            />
            <button
              type="submit"
              className="rounded-xl bg-amber-400 px-3 py-1.5 text-night-900 hover:bg-amber-300"
              title="发送"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
