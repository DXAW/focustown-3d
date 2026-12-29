import { NextResponse } from 'next/server';

export interface AIStudyPhase {
  phase: string;
  dayRange: string;
  focus: string;
}

export interface AIStudyTask {
  title: string;
  pomodoros: number;
  minutes: number;
  tip: string;
}

export interface AIStudyPlanResponse {
  planTitle: string;
  summary: string;
  engine: 'gemini' | 'openai' | 'builtin';
  dailyPomodoros: number;
  phases: AIStudyPhase[];
  todayTasks: AIStudyTask[];
  coachTip: string;
}

function buildSmartFallbackPlan(goal: string, days: number, dailyHours: number): AIStudyPlanResponse {
  const cleanGoal = goal.trim() || '高效自律学习计划';
  const totalPoms = Math.max(2, Math.min(12, Math.round(dailyHours * 2)));
  const d1 = Math.max(1, Math.round(days * 0.35));
  const d2 = Math.max(d1 + 1, Math.round(days * 0.75));

  const g = cleanGoal.toLowerCase();
  const isLang = /雅思|托福|英语|ielts|toefl|四六级|日语|单词|口语/.test(g);
  const isThesis = /论文|开题|综述|毕业|写作|paper|报告/.test(g);
  const isCode = /代码|编程|算法|leetcode|前端|后端|全栈|python|react|项目|开发/.test(g);
  const isExam = /考研|公考|考公|法考|cpa|期末|数学|政治|专业课|冲刺|复习/.test(g);

  let phases: AIStudyPhase[];
  let templates: { title: string; ratio: number; tip: string }[];
  let coachTip: string;

  if (isLang) {
    phases = [
      { phase: '阶段一 · 词汇与核心输入', dayRange: `第 1~${d1} 天`, focus: '高频核心词 + 精听精读打底，建立语感节奏' },
      { phase: '阶段二 · 题型拆解与输出', dayRange: `第 ${d1 + 1}~${d2} 天`, focus: '分模块限时刷题 + 口语/写作素材积累' },
      { phase: '阶段三 · 全真模考与复盘', dayRange: `第 ${d2 + 1}~${days} 天`, focus: '整套计时模考 + 错题本逐题归因' },
    ];
    templates = [
      { title: `${cleanGoal.slice(0, 14)}：核心词汇记忆与听写复盘`, ratio: 0.25, tip: '结合例句朗读记忆，避免孤立背词' },
      { title: '精读 1 篇真题长难句 + 拆解同义替换', ratio: 0.3, tip: '标记段落主旨句与转折逻辑词' },
      { title: '精听 15 分钟跟读影子练习（Shadowing）', ratio: 0.25, tip: '先盲听抓大意，再对照原文补漏' },
      { title: '输出练习：仿写 1 段高分表达 / 口语录音', ratio: 0.2, tip: '每天留 1 轮做主动输出，提分最快' },
    ];
    coachTip = '语言学习最怕一天暴走、三天中断。保持每天固定番茄节奏，听说读写自然质变。';
  } else if (isThesis) {
    phases = [
      { phase: '阶段一 · 文献梳理与大纲定稿', dayRange: `第 1~${d1} 天`, focus: '精读核心文献 10~15 篇，搭建三级章节逻辑树' },
      { phase: '阶段二 · 初稿推进与数据实验', dayRange: `第 ${d1 + 1}~${d2} 天`, focus: '按章节每天稳步产出初稿，先完成再完美' },
      { phase: '阶段三 · 润色降重与格式校对', dayRange: `第 ${d2 + 1}~${days} 天`, focus: '图表统一、参考文献核验与通读润色' },
    ];
    templates = [
      { title: `精读 2 篇「${cleanGoal.slice(0, 12)}」核心文献并记要点`, ratio: 0.25, tip: '只记研究问题、方法与结论，避免陷入细枝末节' },
      { title: '细化今日目标小节大纲与论点结构', ratio: 0.2, tip: '每段先写一句主题句，行文会顺畅 3 倍' },
      { title: '沉浸正文撰写（先写完 600~800 字初稿，不边写边改）', ratio: 0.35, tip: '把“写”和“改”分开，能彻底告别卡文' },
      { title: '整理引用文献与当日进度复盘', ratio: 0.2, tip: '写完随手标好引用，省去后期返工痛苦' },
    ];
    coachTip = '论文是一块一块砖砌出来的，哪怕每天只稳稳写完 2 个番茄钟，一周后也会惊讶于自己的进度。';
  } else if (isCode) {
    phases = [
      { phase: '阶段一 · 核心概念与手敲实验', dayRange: `第 1~${d1} 天`, focus: '吃透核心语法/数据结构，拒绝只看视频不敲代码' },
      { phase: '阶段二 · 专题刷题与项目实战', dayRange: `第 ${d1 + 1}~${d2} 天`, focus: '按模块拆解高频题型或完成可运行 MVP 功能' },
      { phase: '阶段三 · 复盘重构与面试输出', dayRange: `第 ${d2 + 1}~${days} 天`, focus: '整理错题模板、边界条件与技术博客总结' },
    ];
    templates = [
      { title: `深入学习「${cleanGoal.slice(0, 12)}」核心原理并画思维导图`, ratio: 0.25, tip: '合上文档能用自己的话讲清楚才算懂' },
      { title: '动手实战编码 / 攻克 2 道高频专题练习', ratio: 0.4, tip: '先写清晰思路与复杂度分析，再落代码' },
      { title: 'Debug 调试与边界用例自测', ratio: 0.2, tip: '把踩过的坑记在笔记里，下次秒解决' },
      { title: '代码重构与 5 分钟费曼复盘总结', ratio: 0.15, tip: '用 3 句话写进专注手账，强化长期记忆' },
    ];
    coachTip = '写代码进入心流需要 15 分钟预热，建议搭配「45/10」长番茄钟与雨声白噪音效果最佳！';
  } else if (isExam) {
    phases = [
      { phase: '阶段一 · 考点通览与框架建立', dayRange: `第 1~${d1} 天`, focus: '梳理考纲知识树，消灭盲区与基础概念漏洞' },
      { phase: '阶段二 · 高频真题与错题攻坚', dayRange: `第 ${d1 + 1}~${d2} 天`, focus: '分专题刷近 5 年真题，建立分类错题本' },
      { phase: '阶段三 · 限时模考与高频背诵', dayRange: `第 ${d2 + 1}~${days} 天`, focus: '按真实考试时间全真模拟，稳住节奏与心态' },
    ];
    templates = [
      { title: `${cleanGoal.slice(0, 14)}：攻克 1 个核心章节知识点`, ratio: 0.3, tip: '边看边在草稿纸默写框架，拒绝被动浏览' },
      { title: '限时完成对应专题练习 / 真题训练', ratio: 0.35, tip: '先独立做完再对答案，真实暴露薄弱点' },
      { title: '深度订正错题并提炼解题套路', ratio: 0.2, tip: '每一道错题弄懂，抵得上盲目刷十道新题' },
      { title: '睡前 1 轮艾宾浩斯回顾与明日清单确认', ratio: 0.15, tip: '回顾今天最容易忘的 3 个关键公式或考点' },
    ];
    coachTip = '备考是一场温和的马拉松，先拿下今天清单里的第 1 个番茄钟，你就已经赢过昨天的自己了。';
  } else {
    phases = [
      { phase: '阶段一 · 拆解目标与快速入门', dayRange: `第 1~${d1} 天`, focus: '明确交付标准，每天完成最小可行学习闭环' },
      { phase: '阶段二 · 刻意练习与深度产出', dayRange: `第 ${d1 + 1}~${d2} 天`, focus: '围绕核心难点集中突破，形成可验证作品/笔记' },
      { phase: '阶段三 · 复盘整合与习惯固化', dayRange: `第 ${d2 + 1}~${days} 天`, focus: '查漏补缺，沉淀自己的方法论与复盘手账' },
    ];
    templates = [
      { title: `「${cleanGoal.slice(0, 14)}」核心资料精读与提炼`, ratio: 0.3, tip: '带着 2 个具体问题去读，专注度翻倍' },
      { title: '深度实践与核心任务推进（主攻最难部分）', ratio: 0.4, tip: '精力最充沛时先啃最硬的骨头' },
      { title: '整理今日笔记并沉淀 3 条关键收获', ratio: 0.15, tip: '输出倒逼输入，顺手记录到专注手账' },
      { title: '查漏补缺与规划明日首轮任务', ratio: 0.15, tip: '提前定好明天第一件事，明早无缝开跑' },
    ];
    coachTip = '把大目标切成眼前一个个 25 分钟的小番茄，专注就会变得轻盈而可持续。';
  }

  // 根据每日可用番茄数动态分配每项任务的番茄个数
  const todayTasks: AIStudyTask[] = templates.map((t) => {
    const poms = Math.max(1, Math.round(totalPoms * t.ratio));
    return {
      title: t.title,
      pomodoros: poms,
      minutes: poms * 25,
      tip: t.tip,
    };
  });

  return {
    planTitle: `${cleanGoal.slice(0, 22)}（${days}天计划）`,
    summary: `按每天 ${dailyHours} 小时（约 ${totalPoms} 个番茄钟）为你拆解为 3 个阶段与 ${todayTasks.length} 项今日可执行任务。`,
    engine: 'builtin',
    dailyPomodoros: totalPoms,
    phases,
    todayTasks,
    coachTip,
  };
}

async function tryLLMPlan(goal: string, days: number, dailyHours: number): Promise<AIStudyPlanResponse | null> {
  const prompt = `你是一位温暖、专业的学习规划教练。请针对用户的学习目标生成严格的 JSON 学习计划（不要输出 markdown 代码块，仅输出纯 JSON）：
目标：${goal}
总天数：${days} 天
每日可用专注时长：${dailyHours} 小时（1个番茄钟=25分钟）

JSON 结构必须严格如下：
{
  "planTitle": "简短计划标题(<=20字)",
  "summary": "一句话总结(<=45字)",
  "dailyPomodoros": 数字,
  "phases": [
    { "phase": "阶段名", "dayRange": "第1~X天", "focus": "核心重点(<=30字)" }
  ],
  "todayTasks": [
    { "title": "今日可执行具体任务(<=28字)", "pomodoros": 1到4的整数, "minutes": pomodoros*25, "tip": "一句实用学习技巧(<=26字)" }
  ],
  "coachTip": "一句温暖的伴学鼓励(<=40字)"
}
要求 phases 恰好 3 个，todayTasks 3~5 个，全部使用简体中文。`;

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
          }),
          signal: AbortSignal.timeout(12000),
        },
      );
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text) as Omit<AIStudyPlanResponse, 'engine'>;
          if (parsed?.phases?.length && parsed?.todayTasks?.length) {
            return { ...parsed, engine: 'gemini' };
          }
        }
      }
    } catch {
      // fall through
    }
  }

  const openaiKey = process.env.OPENAI_API_KEY;
  if (openaiKey) {
    try {
      const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
      const res = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.choices?.[0]?.message?.content;
        if (text) {
          const parsed = JSON.parse(text) as Omit<AIStudyPlanResponse, 'engine'>;
          if (parsed?.phases?.length && parsed?.todayTasks?.length) {
            return { ...parsed, engine: 'openai' };
          }
        }
      }
    } catch {
      // fall through
    }
  }

  return null;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { goal?: string; days?: number; dailyHours?: number };
    const goal = String(body.goal ?? '').trim().slice(0, 80);
    const days = Math.max(1, Math.min(365, Number(body.days) || 14));
    const dailyHours = Math.max(0.5, Math.min(12, Number(body.dailyHours) || 2));

    if (!goal) {
      return NextResponse.json({ error: '请先输入你的学习或工作目标' }, { status: 400 });
    }

    const aiPlan = await tryLLMPlan(goal, days, dailyHours);
    if (aiPlan) return NextResponse.json(aiPlan);

    return NextResponse.json(buildSmartFallbackPlan(goal, days, dailyHours));
  } catch {
    return NextResponse.json({ error: '生成学习计划失败，请稍后重试' }, { status: 500 });
  }
}
