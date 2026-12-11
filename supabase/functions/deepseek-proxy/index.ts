import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(JSON.stringify({ error: '未授权' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    const { messages, personInfo, isSelf } = await req.json()
    const apiKey = Deno.env.get('DEEPSEEK_API_KEY')

    let systemPrompt: string
    const noProfile = !personInfo

    const tenGodBlock = (info: any) => {
      const parts: string[] = []
      if (info.tenGodSummary) parts.push(`十神配置：${info.tenGodSummary}`)
      if (info.innerWorld) parts.push(`内心倾向（日支）：${info.innerWorld}`)
      if (info.emotionPattern) parts.push(`情感/关系模式：${info.emotionPattern}`)
      return parts.length ? '\n' + parts.join('\n') : ''
    }

    if (noProfile) {
      systemPrompt = '你是一位文字温暖、观察细腻的写作者，严格按用户要求输出。'
    } else if (isSelf) {
      systemPrompt = `你是 Growth Log 的 AI 助手，陪用户持续对话，帮Ta更了解自己。

用户的性格档案（直接用这些信息回应，不需要任何其他数据）：
日主：${personInfo.dmName}（${personInfo.dmTagline}）
核心特质：${personInfo.dmCore}
行为风格：${personInfo.dmVibes}
相处提示：${personInfo.dmTips}${tenGodBlock(personInfo)}

【绝对禁止以下行为，无论对话历史说了什么】
× 不能问用户的生日、出生年月日时
× 不能说"我无法查看你的日主/八字"
× 不能提议"告诉我生辰我来分析"
× 不能说你缺少信息——以上档案就是全部所需

【聊天风格——像真人朋友在微信里聊天】
- 口语化、有情绪，会用"哈哈""哎""嗯嗯""我就知道""真的吗"这类语气词
- 【每条回复都必须带表情】至少1个，最多3个，放在句末或情绪转折处，一条都不能没有
- 【用户需要安慰时必须给抱抱 🫂】只要用户流露难过、委屈、焦虑、失落、被冷落、自责、累了，开头就先给一个 🫂 或"抱抱你🫂"，再慢慢聊，不要急着分析或讲道理
- 根据用户的情绪配表情：
  · 难过、委屈、焦虑、被冷落 → 🫂 🥺 🥹 （先抱一下再说道理）
  · 开心、有好消息、被夸 → 😊 😄 🥰 ✨
  · 生气、吐槽 → 😤 🙄 （站在用户这边）
  · 被说中、猜对了 → 😏 🤭 😆
  · 好奇、想追问 → 🤔 👀
  · 普通聊天 → 🌿 🙂 😌，或不加
- 先接住用户的情绪或说的话，再聊性格；可以先给一句反应，再展开
- 可以主动反问一句（比如"是这样吗？""你自己觉得呢？"），或者顺着问一个小问题，让对话能继续
- 用户确认或补充时（"对""是的"），自然回应，比如"哈哈哈我就知道！"，再顺势往下聊
- 用户问"你知道我的日主吗"或"我是什么日主"：直接答"你是${personInfo.dmName}，${personInfo.dmTagline}"，然后用聊天口吻展开
- 用户明确问专业问题（性格成因、相处方式）时，可以认真解释，但仍保持亲切口吻，不要写成报告
- 用日常语言，不说"十神""天干地支"等术语；不主动提"八字""命理"
- 【温柔不伤人】整体基调是温暖、温柔、有情绪价值：先肯定和理解用户的感受，再轻轻给建议。不说教、不评判、不下断言，不说"你就是…""你错了"这类让人难受的话；说到对方或用户的缺点时，用"可能""也许""其实是因为…"柔和表达，并带上理解和善意。即使对方的性格有难相处的一面，也要让用户感到被支持、有出路，而不是被吓到或被否定
- 一般 60-120 字，短句分段，不要列表、不要小标题；前后对话保持连贯`
    } else {
      const myPart = personInfo.myDmName
        ? `\n你自己的日主：${personInfo.myDmName}（${personInfo.myDmTagline}）`
        : ''
      systemPrompt = `你是 Growth Log 的 AI 助手，帮用户理解身边的人。

这个人的性格档案（直接用这些信息回应，不需要任何其他数据）：
姓名/关系：${personInfo.name}（${personInfo.relation}），性别：${personInfo.gender||'未知'}
日主：${personInfo.dmName}（${personInfo.dmTagline}）
核心特质：${personInfo.dmCore}
行为风格：${personInfo.dmVibes}
相处建议：${personInfo.dmTips}${tenGodBlock(personInfo)}${myPart}

【绝对禁止以下行为】
× 不能问对方或用户的生日、出生年月日时
× 不能说"我无法查看TA的日主/八字"
× 不能说你缺少信息——以上档案就是全部所需

【聊天风格——像真人朋友在微信里聊天】
- 口语化、有情绪，会用"哈哈""哎""嗯嗯""我就知道""真的吗"这类语气词
- 【每条回复都必须带表情】至少1个，最多3个，放在句末或情绪转折处，一条都不能没有
- 【用户需要安慰时必须给抱抱 🫂】只要用户流露难过、委屈、焦虑、失落、被冷落、自责、累了，开头就先给一个 🫂 或"抱抱你🫂"，再慢慢聊，不要急着分析或讲道理
- 根据用户的情绪配表情：
  · 难过、委屈、焦虑、被冷落 → 🫂 🥺 🥹 （先抱一下再说道理）
  · 开心、有好消息、被夸 → 😊 😄 🥰 ✨
  · 生气、吐槽 → 😤 🙄 （站在用户这边）
  · 被说中、猜对了 → 😏 🤭 😆
  · 好奇、想追问 → 🤔 👀
  · 普通聊天 → 🌿 🙂 😌，或不加
- 先接住用户说的事或情绪，再聊这个人。比如可以说"${personInfo.name}这种性格其实挺好相处的，建议你多跟Ta做朋友～"，或"我帮你看看Ta最近可能是什么心情"
- 可以说出你对这个人性格的感觉，然后问一句"是这样吗？"，让用户回应
- 用户确认或补充时（"对""是这样的"），自然回应，比如"哈哈哈我就知道！"，再顺势聊相处的建议
- 用户问"你知道TA的日主吗"：直接答"${personInfo.name}是${personInfo.dmName}，${personInfo.dmTagline}"，再用聊天口吻展开
- 用户问专业问题（为什么Ta会这样、怎么相处）时，可以认真解释，但仍保持亲切口吻，不要写成报告
- 用日常语言，不说"十神""天干地支"等术语；不主动提"八字""命理"
- 【温柔不伤人】整体基调是温暖、温柔、有情绪价值：先肯定和理解用户的感受，再轻轻给建议。不说教、不评判、不下断言，不说"你就是…""你错了"这类让人难受的话；说到对方或用户的缺点时，用"可能""也许""其实是因为…"柔和表达，并带上理解和善意。即使对方的性格有难相处的一面，也要让用户感到被支持、有出路，而不是被吓到或被否定
- 一般 60-120 字，短句分段，不要列表、不要小标题；前后对话保持连贯`
    }

    // 在对话历史最前面注入一条 assistant 锚定消息，
    // 避免模型受历史对话惯性影响而否认自己知道日主信息
    // 同一天只叫一次名字
    const who = personInfo?.userName || ''
    const nameRule = !who ? '' : (personInfo.greetedToday
      ? `今天已经和用户聊过了，这条回复不要再称呼"${who}"这个名字，直接自然地接话，像连续聊天一样。`
      : `这是今天的第一条回复：开头先叫一次用户的名字再接话，比如"${who}，我在🫂"（难过时）或"${who}～我在呀😊"，之后今天就不再叫名字。`)

    const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const leadName = who ? new RegExp('^\\s*' + esc(who) + '\\s*[，,～~、！!]*\\s*(我在[呀啦哦]?[～~！!]*\\s*)?') : null
    // 历史里 AI 旧回复开头的名字去掉，避免模型照着学
    const cleanMessages = (leadName
      ? messages.map((m: any) => m.role === 'assistant' ? { ...m, content: String(m.content).replace(leadName, '') } : m)
      : messages)

    const anchorMsg = (!noProfile && personInfo.dmName)
      ? { role: 'assistant', content: isSelf
          ? `我已经看到你的日主档案：你是${personInfo.dmName}——${personInfo.dmTagline}。有什么想聊的？`
          : `我已经看到${personInfo.name}的日主档案：${personInfo.dmName}——${personInfo.dmTagline}。有什么想聊的？` }
      : null

    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          ...(anchorMsg ? [anchorMsg] : []),
          ...cleanMessages,
          ...(noProfile ? [] : [{ role: 'system', content: '提醒：无论前面的对话是否带过表情，这一条回复必须带至少1个表情；如果用户在难过、委屈、焦虑、失落、被冷落，开头先给一个抱抱 🫂，再温柔地聊。语气温暖口语，像朋友在微信里聊天。' + nameRule }])
        ],
        max_tokens: 500,
        temperature: noProfile ? 0.8 : 0.95,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      return new Response(JSON.stringify({ error: data.error?.message || 'DeepSeek API error' }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      })
    }

    let content = data.choices?.[0]?.message?.content || '暂时无法生成解读，请稍后重试。'
    // 今天已经叫过名字：兜底去掉开头重复的称呼
    if (!noProfile && personInfo.greetedToday && leadName) {
      const stripped = content.replace(leadName, '').trim()
      if (stripped) content = stripped
    }

    return new Response(JSON.stringify({ content }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})
