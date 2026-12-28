// 2026新版 深圳沪教牛津版 五年级上册（按教材实拍单词表与 Explore/Extend 课文精准整理 · 全8单元 + 拼豆彩蛋）
export const shenzhen2026_5a = {
  id: "shenzhen_2026_5a",
  name: "📘 2026新版 深圳沪教版 五上（教材同步8单元）",
  subtitle: "严格同步课本 Word list + Explore / Extend 原文课文 · 8个单元 + 拼豆彩蛋",
  units: [
    // ==================== Unit 1 ====================
    {
      id: "sz26_u1",
      number: "Unit 1",
      title: "A busy weekend",
      zhTitle: "忙碌的周末与家务计划",
      emoji: "🪁",
      patternId: "kite",
      color: "#FF7A59",
      colorLight: "#FFF0EB",
      focusPatterns: [
        { pre: "We're all going to", key: "do chores / wash the dishes / clean the windows", post: "." },
        { pre: "What are you going to do this weekend? → I'm going to", key: "go jogging / have a picnic", post: "." }
      ],
      trap: {
        wrong: "We're going to doing chores.",
        right: "We're going to do chores.",
        why: "be going to 后面必须接动词原形（do / wash / clean / water），不能加 -ing！"
      },
      project: "🧩 课本延伸：制定你的周末计划表，用 be going to 说说你将要做的家务与户外活动！",
      words: [
        { word: "go jogging", highlight: "gg", chunks: "go · jog · ging", ipa: "/ɡəʊ ˈdʒɒɡɪŋ/", pos: "phr.", zh: "去慢跑", emoji: "🏃", keyWord: true, formula: "🏃 go + 动词-ing，jog 要双写 g！", example: "I'm going to go jogging early on Sunday.", exampleZh: "我打算周日一早去慢跑。", tip: "重读闭音节双写 g 再加 ing。" },
        { word: "go fishing", highlight: "sh", chunks: "go · fish · ing", ipa: "/ɡəʊ ˈfɪʃɪŋ/", pos: "phr.", zh: "去钓鱼", emoji: "🎣", keyWord: true, formula: "🎣 go fishing = 去钓鱼", example: "Dad and I are going to go fishing this weekend.", exampleZh: "爸爸和我这周末打算去钓鱼。", tip: "sh 发 /ʃ/。" },
        { word: "do chores", highlight: "ch", chunks: "do · chores", ipa: "/duː tʃɔːz/", pos: "phr.", zh: "做家务", emoji: "🧹", keyWord: true, formula: "🧹 do chores = 做家务（常用复数 chores）", example: "Today is a busy day! We're all going to do chores.", exampleZh: "今天是忙碌的一天！我们都要做家务。", tip: "chore 常以复数 chores 出现。" },
        { word: "watch TV", highlight: "tch", chunks: "wa · tch · TV", ipa: "/wɒtʃ ˌtiːˈviː/", pos: "phr.", zh: "看电视", emoji: "📺", keyWord: true, formula: "📺 watch 表示专注观看（电视/比赛）", example: "We can watch TV after we finish our chores.", exampleZh: "做完家务后我们可以看电视。", tip: "注意 TV 两个字母都要大写。" },
        { word: "play with friends", highlight: "ie", chunks: "play · with · friends", ipa: "/pleɪ wɪð frendz/", pos: "phr.", zh: "和朋友一起玩", emoji: "🤝", keyWord: true, formula: "🤝 play with sb = 和某人一起玩", example: "I'm going to play with friends in the park.", exampleZh: "我打算去公园和朋友一起玩。", tip: "friend 记住 i 在 e 前面。" },
        { word: "have a picnic", highlight: "ic", chunks: "have · a · pic · nic", ipa: "/hæv ə ˈpɪknɪk/", pos: "phr.", zh: "野餐", emoji: "🧺", keyWord: true, formula: "🧺 have a picnic = 去野餐", example: "Let's have a picnic on Sunday afternoon.", exampleZh: "我们周日下午去野餐吧。", tip: "pic + nic 两个音节很好拼。" },
        { word: "busy", highlight: "u", chunks: "bu · sy", ipa: "/ˈbɪzi/", pos: "adj.", zh: "忙碌的", emoji: "⏰", keyWord: true, formula: "⏰ a busy Sunday = 忙碌的星期天", example: "Today is a busy day!", exampleZh: "今天是忙碌的一天！", tip: "字母 u 在这里发 /ɪ/，不发 /u/。" },
        { word: "weekend", highlight: "end", chunks: "week · end", ipa: "/ˌwiːkˈend/", pos: "n.", zh: "周末", emoji: "📅", keyWord: true, formula: "📅 week(周) + end(末尾) = 周末", example: "What is your plan for the weekend?", exampleZh: "你周末有什么计划？", tip: "合成词：week + end。" },
        { word: "plan", highlight: "an", chunks: "pl · an", ipa: "/plæn/", pos: "n./v.", zh: "计划", emoji: "📝", keyWord: true, formula: "📝 make a plan = 制定计划", example: "We have a great plan for Sunday.", exampleZh: "我们周日有一个很棒的计划。", tip: "a 发梅花音 /æ/。" },
        { word: "early", highlight: "ear", chunks: "ear · ly", ipa: "/ˈɜːli/", pos: "adj./adv.", zh: "早的", emoji: "🌅", keyWord: true, formula: "🌅 get up early = 早起", example: "We get up early to do chores.", exampleZh: "我们早起做家务。", tip: "ear 在这里发 /ɜː/。" },
        { word: "catch", highlight: "tch", chunks: "c · a · tch", ipa: "/kætʃ/", pos: "v.", zh: "抓住", emoji: "🧤", keyWord: true, formula: "🧤 catch a fish / catch the ball", example: "Can you catch a big fish?", exampleZh: "你能抓到一条大鱼吗？", tip: "不要漏掉中间不发音的 t。" },
        { word: "any", highlight: "a", chunks: "a · ny", ipa: "/ˈeni/", pos: "det.", zh: "任何", emoji: "❓", keyWord: true, formula: "❓ 疑问句/否定句常用 any 代替 some", example: "Do you have any plans for Sunday?", exampleZh: "你周日有任何计划吗？", tip: "a 在这里发 /e/。" },
        { word: "robot", highlight: "ro", chunks: "ro · bot", ipa: "/ˈrəʊbɒt/", pos: "n.", zh: "机器人", emoji: "🤖", keyWord: true, formula: "🤖 a cleaning robot = 扫地机器人", example: "The robot can help us sweep the floor.", exampleZh: "机器人能帮我们扫地。", tip: "第一个 o 发 /əʊ/。" },
        { word: "sock", highlight: "ck", chunks: "s · o · ck", ipa: "/sɒk/", pos: "n.", zh: "袜子", emoji: "🧦", keyWord: true, formula: "🧦 a pair of socks = 一双袜子", example: "Put away your clean socks.", exampleZh: "把你的干净袜子收好。", tip: "ck 发 /k/。" },
        { word: "sweep", highlight: "ee", chunks: "sw · ee · p", ipa: "/swiːp/", pos: "v.", zh: "打扫；清扫", emoji: "🧹", keyWord: true, formula: "🧹 sweep the floor = 扫地", example: "I'm going to sweep the floor after lunch.", exampleZh: "午饭后我要扫地。", tip: "ee 发长音 /iː/。" },
        { word: "warm up", highlight: "ar", chunks: "warm · up", ipa: "/wɔːm ʌp/", pos: "phr.", zh: "热身", emoji: "🤸", keyWord: false, formula: "🤸 warm up before jogging = 慢跑前先热身", example: "Always warm up before you go jogging.", exampleZh: "去慢跑前一定要先热身。", tip: "w 后面的 ar 发 /ɔː/。" },
        { word: "more ... than", highlight: "or", chunks: "more ... than", ipa: "/mɔː ... ðæn/", pos: "phr.", zh: "超过；比……更……", emoji: "⚖️", keyWord: false, formula: "⚖️ 比较级常用结构：more ... than", example: "This robot can do more chores than me!", exampleZh: "这台机器人比我能做更多家务！", tip: "注意是 than（比），不是 then（然后）。" }
      ],
      phrases: [
        { en: "do chores", zh: "做家务", highlight: "chores", example: "We're all going to do chores today." },
        { en: "wash the dishes", zh: "洗碗", highlight: "dishes", example: "Xiaoliang, you're going to wash the dishes." },
        { en: "dust the shelves", zh: "擦拭架子灰尘", highlight: "shelves", example: "Xiaoyue, you're going to dust the shelves." },
        { en: "clean the windows", zh: "擦窗户", highlight: "windows", example: "I'm going to clean the windows with a newspaper." },
        { en: "water the plants / walk the dog", zh: "给植物浇水 / 遛狗", highlight: "water", example: "I'm going to water the plants and walk the dog." },
        { en: "warm up", zh: "热身", highlight: "warm up", example: "Warm up before you go jogging." }
      ],
      keySentences: [
        { en: "Today is a busy day! We're all going to do chores.", zh: "今天是忙碌的一天！我们都要做家务。", point: "be going to + 动词原形表示计划" },
        { en: "Why are you using a newspaper, Mum? It makes the window shiny and clean!", zh: "妈妈，你为什么用报纸？它能让窗户又亮又干净！", point: "Why 提问原因 + make sth + 形容词" },
        { en: "When does a plant need water? You must feel the soil. Does it feel dry?", zh: "植物什么时候需要浇水？你必须摸一摸泥土。它摸起来干吗？", point: "when 提问时间 + must + 动词原形" }
      ],
      dialogue: [
        { speaker: "Dad", avatar: "👨", en: "Today is a busy day! We're all going to do chores.", zh: "今天是忙碌的一天！我们都要做家务。" },
        { speaker: "Mum", avatar: "👩", en: "Xiaoliang, you're going to wash the dishes. Xiaoyue, you're going to dust the shelves. I'm going to clean the windows.", zh: "小亮，你来洗碗。小月，你来擦架子。我来擦窗户。" },
        { speaker: "Dad", avatar: "👨", en: "And I'm going to water the plants and walk the dog.", zh: "我来给植物浇水，还要去遛狗。" },
        { speaker: "Xiaoliang", avatar: "👦", en: "Why are you using a newspaper, Mum?", zh: "妈妈，你为什么用报纸擦窗户呀？" },
        { speaker: "Mum", avatar: "👩", en: "It makes the window shiny and clean!", zh: "它能让窗户变得又亮又干净！" },
        { speaker: "Xiaoyue", avatar: "👧", en: "Dad, when does a plant need water?", zh: "爸爸，植物什么时候需要浇水？" },
        { speaker: "Dad", avatar: "👨", en: "You must feel the soil. Does it feel dry? Then it needs water.", zh: "你必须摸一下泥土。摸起来干吗？干的话就需要浇水。" }
      ],
      sentences: [
        { en: "We're all going to do chores.", zh: "我们全都要做家务。", words: ["We're", "all", "going", "to", "do", "chores."] },
        { en: "It makes the window shiny and clean!", zh: "它能让窗户又亮又干净！", words: ["It", "makes", "the", "window", "shiny", "and", "clean!"] },
        { en: "When does a plant need water?", zh: "植物什么时候需要浇水？", words: ["When", "does", "a", "plant", "need", "water?"] }
      ],
      reading: {
        title: "📖 Extend 课文：A busy Sunday",
        text: "Today is a busy day! Dad says everyone is going to do chores. Xiaoliang is going to wash the dishes, Xiaoyue is going to dust the shelves, and Mum is going to clean the windows with a newspaper because it makes the window shiny and clean! Dad waters the plants and teaches Xiaoyue to feel the soil first—if it feels dry, the plant needs water. Then the clever dog brings the lead for its walk!",
        zh: "今天是忙碌的一天！爸爸说全家都要做家务。小亮洗碗，小月擦架子，妈妈用报纸擦窗户，因为报纸能让窗户又亮又干净！爸爸给植物浇水，并教小月先摸一摸泥土——如果摸起来是干的，植物就需要浇水。最后聪明的小狗叼来了牵引绳准备去散步！",
        questions: [
          { q: "Why does Mum use a newspaper to clean the windows?", options: ["It is colourful", "It makes the window shiny and clean", "She has no water"], answer: 1 },
          { q: "How do we know when a plant needs water?", options: ["Feel the soil to see if it feels dry", "Water it every hour", "Ask the dog"], answer: 0 }
        ]
      }
    },

    // ==================== Unit 2 ====================
    {
      id: "sz26_u2",
      number: "Unit 2",
      title: "Healthy or not?",
      zhTitle: "健康习惯与饮食",
      emoji: "🍎",
      patternId: "apple",
      color: "#2ECC71",
      colorLight: "#EAFAF1",
      focusPatterns: [
        { pre: "We eat too much", key: "junk food", post: "! We must eat less." },
        { pre: "To stay healthy, we need to", key: "drink more water / do exercise / get enough sleep", post: "." }
      ],
      trap: {
        wrong: "We eat too many junk food.",
        right: "We eat too much junk food.",
        why: "junk food 和 water 都是不可数名词，表示“太多”要用 too much，不能用 too many！另外 lie 变现在分词是 lying。"
      },
      project: "🧩 课本海报：制作一张 Healthy habits 海报，写出 5 条保持健康的好习惯！",
      words: [
        { word: "do exercise", highlight: "ex", chunks: "do · ex · er · cise", ipa: "/duː ˈeksəsaɪz/", pos: "phr.", zh: "做运动", emoji: "🏃‍♀️", keyWord: true, formula: "🏃‍♀️ do exercise = 做运动（不可数）", example: "Jim eats healthy food and does some exercise every day.", exampleZh: "吉姆每天吃健康食物并做运动。", tip: "exercise 作“锻炼”讲不可数。" },
        { word: "eat healthy food", highlight: "ea", chunks: "eat · heal · thy · food", ipa: "/iːt ˈhelθi fuːd/", pos: "phr.", zh: "吃健康的食物", emoji: "🥗", keyWord: true, formula: "🥗 healthy 形容词 = 健康的", example: "I'm going to eat some healthy food too.", exampleZh: "我也要吃一些健康的食物。", tip: "ea 发短音 /e/。" },
        { word: "drink a lot of water", highlight: "dr", chunks: "drink · a lot of · wa · ter", ipa: "/drɪŋk ə lɒt əv ˈwɔːtə/", pos: "phr.", zh: "多喝水", emoji: "💧", keyWord: true, formula: "💧 a lot of 既可修饰可数也可修饰不可数名词", example: "Drink a lot of water every day.", exampleZh: "每天要多喝水。", tip: "drink 的 dr 发 /dr/。" },
        { word: "get enough sleep", highlight: "ough", chunks: "get · e · nough · sleep", ipa: "/ɡet ɪˈnʌf sliːp/", pos: "phr.", zh: "保证充足的睡眠", emoji: "😴", keyWord: true, formula: "😴 enough sleep = 充足的睡眠", example: "Children need to get enough sleep.", exampleZh: "孩子们需要保证充足的睡眠。", tip: "ough 在这里发 /ʌf/。" },
        { word: "strong", highlight: "str", chunks: "str · ong", ipa: "/strɒŋ/", pos: "adj.", zh: "强壮的", emoji: "💪", keyWord: true, formula: "💪 strong and healthy = 强壮又健康", example: "I'm Jim. Look at me. I'm strong and healthy.", exampleZh: "我是吉姆。看我，我又强壮又健康。", tip: "ng 发后鼻音 /ŋ/。" },
        { word: "poster", highlight: "er", chunks: "po · ster", ipa: "/ˈpəʊstə(r)/", pos: "n.", zh: "海报", emoji: "🖼️", keyWord: true, formula: "🖼️ Look at this poster = 看这张海报", example: "Look at this poster, Xiaowen. It's about healthy habits.", exampleZh: "小文，看这张海报，它是关于健康习惯的。", tip: "o 发 /əʊ/。" },
        { word: "about", highlight: "ou", chunks: "a · bout", ipa: "/əˈbaʊt/", pos: "prep.", zh: "关于", emoji: "💬", keyWord: true, formula: "💬 be about = 关于……", example: "It's about healthy habits.", exampleZh: "它是关于健康习惯的。", tip: "ou 发 /aʊ/。" },
        { word: "habit", highlight: "ha", chunks: "ha · bit", ipa: "/ˈhæbɪt/", pos: "n.", zh: "习惯", emoji: "✅", keyWord: true, formula: "✅ healthy habits = 健康习惯", example: "Good habits keep us strong.", exampleZh: "好习惯让我们保持强壮。", tip: "复数直接加 s：habits。" },
        { word: "junk food", highlight: "unk", chunks: "j · unk · food", ipa: "/dʒʌŋk fuːd/", pos: "n.", zh: "垃圾食品", emoji: "🍔", keyWord: true, formula: "🍔 Don't eat too much junk food!", example: "Xiaowen, we eat too much junk food!", exampleZh: "小文，我们吃太多垃圾食品了！", tip: "不可数名词，前用 too much。" },
        { word: "must", highlight: "u", chunks: "m · u · st", ipa: "/mʌst/", pos: "modal", zh: "必须", emoji: "❗", keyWord: true, formula: "❗ must + 动词原形", example: "We must eat less junk food.", exampleZh: "我们必须少吃垃圾食品。", tip: "情态动词后接原形。" },
        { word: "less", highlight: "ss", chunks: "l · e · ss", ipa: "/les/", pos: "det.", zh: "更少的", emoji: "📉", keyWord: true, formula: "📉 eat less = 少吃（little 的比较级）", example: "We must eat less.", exampleZh: "我们必须少吃一点。", tip: "反义词是 more。" },
        { word: "hard", highlight: "ar", chunks: "h · ar · d", ipa: "/hɑːd/", pos: "adj.", zh: "难的；硬的", emoji: "🪨", keyWord: true, formula: "🪨 That's hard! = 那好难啊！", example: "That's hard! But we can try.", exampleZh: "那好难啊！但我们可以试试。", tip: "ar 发长音 /ɑː/。" },
        { word: "try", highlight: "tr", chunks: "tr · y", ipa: "/traɪ/", pos: "v.", zh: "尝试", emoji: "🌟", keyWord: true, formula: "🌟 try = 试一试", example: "That's hard! But we can try.", exampleZh: "那好难！但我们可以尝试一下。", tip: "y 发 /aɪ/。" },
        { word: "lie", highlight: "ie", chunks: "l · ie", ipa: "/laɪ/", pos: "v.", zh: "躺", emoji: "🛋️", keyWord: true, formula: "🛋️ lie on the grass（现在分词 lying！）", example: "We can lie on the grass and enjoy the sun.", exampleZh: "我们可以躺在草地上晒太阳。", tip: "特别注意：lie 变 -ing 是 lying！" },
        { word: "stay", highlight: "ay", chunks: "st · ay", ipa: "/steɪ/", pos: "v.", zh: "保持；待；暂住", emoji: "🏡", keyWord: true, formula: "🏡 stay healthy = 保持健康", example: "What do the girls need to do to stay healthy?", exampleZh: "女孩们需要做什么来保持健康？", tip: "ay 发 /eɪ/。" },
        { word: "ill", highlight: "ll", chunks: "i · ll", ipa: "/ɪl/", pos: "adj.", zh: "生病的", emoji: "🤒", keyWord: true, formula: "🤒 feel ill = 感觉不舒服/生病", example: "Drink warm water when you are ill.", exampleZh: "生病时多喝温水。", tip: "双写 l。" },
        { word: "a glass of", highlight: "ss", chunks: "a · glass · of", ipa: "/ə ɡlɑːs əv/", pos: "phr.", zh: "一杯", emoji: "🥛", keyWord: false, formula: "🥛 a glass of water / milk = 一杯水/牛奶", example: "I drink a glass of warm water every morning.", exampleZh: "我每天早上喝一杯温水。", tip: "复数是 glasses。" },
        { word: "Me too.", highlight: "oo", chunks: "Me · too", ipa: "/miː tuː/", pos: "phr.", zh: "我也是。", emoji: "🙋", keyWord: false, formula: "🙋 表示赞同对方肯定句：Me too.", example: "I need to drink more water. — Me too.", exampleZh: "我需要多喝水。——我也是。", tip: "口语高频回应句。" }
      ],
      phrases: [
        { en: "healthy habits", zh: "健康习惯", highlight: "habits", example: "Look at this poster. It's about healthy habits." },
        { en: "drink very little water", zh: "喝很少水", highlight: "very little", example: "I drink very little water. I need to drink more." },
        { en: "eat too much junk food", zh: "吃太多垃圾食品", highlight: "too much", example: "Don't eat too much junk food." },
        { en: "lie on the grass", zh: "躺在草地上", highlight: "lie", example: "We can lie on the grass and enjoy the sun." },
        { en: "go for a run", zh: "去跑步", highlight: "run", example: "Uh... No. We're going for a run." }
      ],
      keySentences: [
        { en: "How much water do you drink every day, Tingting?", zh: "婷婷，你每天喝多少水？", point: "how much 对不可数名词提问数量" },
        { en: "Xiaowen, we eat too much junk food! We must eat less.", zh: "小文，我们吃太多垃圾食品了！我们必须少吃。", point: "too much + 不可数名词；must + 动词原形" },
        { en: "You should eat healthy food and do some exercise too.", zh: "你应该吃健康食物，也要做些运动。", point: "should + 动词原形提建议" }
      ],
      dialogue: [
        { speaker: "Tingting", avatar: "👧", en: "Look at this poster, Xiaowen. It's about healthy habits.", zh: "小文，看这张海报。它是关于健康习惯的。" },
        { speaker: "Xiaowen", avatar: "👧", en: "Cool. Let's see. How much water do you drink every day, Tingting?", zh: "酷！让我看看。婷婷，你每天喝多少水？" },
        { speaker: "Tingting", avatar: "👧", en: "I drink very little water. I need to drink more.", zh: "我喝水很少。我需要多喝点。" },
        { speaker: "Xiaowen", avatar: "👧", en: "Me too.", zh: "我也是。" },
        { speaker: "Tingting", avatar: "👧", en: "Xiaowen, we eat too much junk food! We must eat less.", zh: "小文，我们吃太多垃圾食品了！我们必须少吃。" },
        { speaker: "Xiaowen", avatar: "👧", en: "That's hard! But we can try.", zh: "那好难啊！但我们可以试试。" },
        { speaker: "Tingting", avatar: "👧", en: "Let's go to the park. We're going for a run!", zh: "我们去公园吧。我们要去跑步！" },
        { speaker: "Xiaowen", avatar: "👧", en: "I'm tired! I'm going home for dinner. I'm going to eat some tomatoes and carrots with rice.", zh: "我累啦！我要回家吃晚饭，我要吃西红柿胡萝卜配米饭。" }
      ],
      sentences: [
        { en: "We eat too much junk food!", zh: "我们吃太多垃圾食品了！", words: ["We", "eat", "too", "much", "junk", "food!"] },
        { en: "That's hard! But we can try.", zh: "那好难！但我们可以试试。", words: ["That's", "hard!", "But", "we", "can", "try."] },
        { en: "I'm going to eat some healthy food too.", zh: "我也要吃一些健康的食物。", words: ["I'm", "going", "to", "eat", "some", "healthy", "food", "too."] }
      ],
      reading: {
        title: "📖 Extend 课文：Jim and Matt",
        text: "Jim and Matt live in a small hole in the wall. Jim eats healthy food and does some exercise every day. He is strong and healthy. Matt always eats too much. He likes cheese and chocolate. He never does any exercise. He is fat and not healthy. Jim tells him, 'Don't eat too much junk food. You should eat healthy food and do some exercise too.' Matt says, 'Thank you. But I love junk food.' Matt eats more and more and still does not listen.",
        zh: "吉姆和马特住在墙上的一个小洞里。吉姆每天吃健康食物并做运动，他强壮又健康。马特总是吃太多，他喜欢奶酪和巧克力，从不做运动，又胖又不健康。吉姆劝他说：“别吃太多垃圾食品了，你应该吃健康食物并多运动。”马特说：“谢谢你，但我太爱垃圾食品了。”马特越吃越多，还是不听劝。",
        questions: [
          { q: "Why is Jim strong and healthy?", options: ["He eats cheese every day", "He eats healthy food and does exercise every day", "He sleeps all day"], answer: 1 },
          { q: "Does Matt listen to Jim and start doing exercise?", options: ["Yes, immediately", "No, he still does not do any exercise", "He runs in the park"], answer: 1 }
        ]
      }
    },

    // ==================== Unit 3 ====================
    {
      id: "sz26_u3",
      number: "Unit 3",
      title: "Countries around the world",
      zhTitle: "世界各地与首都城市",
      emoji: "🧭",
      patternId: "compass",
      color: "#4D96FF",
      colorLight: "#EEF5FF",
      focusPatterns: [
        { pre: "China is in the", key: "east of Asia", post: ". Beijing is the capital of China." },
        { pre: "Most tourists like", key: "visiting museums, palaces and parks", post: "." }
      ],
      trap: {
        wrong: "I go to the museum by foot.",
        right: "I go to the museum on foot.",
        why: "步行是 on foot，不是 by foot！另外方位表达要加 the：in the east/west/north/south of。"
      },
      project: "🧩 课本写作：模仿 Adam 的邮件，用 Location / Capital / Places / Food 介绍你的城市！",
      words: [
        { word: "north", highlight: "th", chunks: "n · or · th", ipa: "/nɔːθ/", pos: "n.", zh: "北方", emoji: "⬆️", keyWord: true, formula: "⬆️ in the north of = 在……北部", example: "Beijing is in the north of China.", exampleZh: "北京在中国的北部。", tip: "or 发 /ɔː/，th 咬舌。" },
        { word: "south", highlight: "ou", chunks: "s · ou · th", ipa: "/saʊθ/", pos: "n.", zh: "南方", emoji: "⬇️", keyWord: true, formula: "⬇️ in the south of = 在……南部", example: "Shenzhen is in the south of China.", exampleZh: "深圳在中国的南部。", tip: "ou 发 /aʊ/。" },
        { word: "east", highlight: "ea", chunks: "ea · st", ipa: "/iːst/", pos: "n.", zh: "东方", emoji: "➡️", keyWord: true, formula: "➡️ in the east of Asia = 在亚洲东部", example: "China is in the east of Asia.", exampleZh: "中国位于亚洲东部。", tip: "ea 发长音 /iː/。" },
        { word: "west", highlight: "e", chunks: "w · e · st", ipa: "/west/", pos: "n.", zh: "西方", emoji: "⬅️", keyWord: true, formula: "⬅️ in the west of Canada = 在加拿大西部", example: "I live in Vancouver. It's in the west of Canada.", exampleZh: "我住在温哥华，它在加拿大西部。", tip: "east 与 west 互为反义词。" },
        { word: "capital", highlight: "al", chunks: "ca · pi · tal", ipa: "/ˈkæpɪtl/", pos: "n.", zh: "首都", emoji: "🏛️", keyWord: true, formula: "🏛️ the capital of China = 中国的首都", example: "Beijing is the capital of China.", exampleZh: "北京是中国的首都。", tip: "注意是 -al，不是 -el。" },
        { word: "museum", highlight: "eu", chunks: "mu · se · um", ipa: "/mjuːˈziːəm/", pos: "n.", zh: "博物馆", emoji: "🏺", keyWord: true, formula: "🏺 visit museums = 参观博物馆", example: "You can find museums, palaces and parks there.", exampleZh: "在那里你能找到博物馆、宫殿和公园。", tip: "三音节 mu-se-um。" },
        { word: "palace", highlight: "ce", chunks: "pa · lace", ipa: "/ˈpæləs/", pos: "n.", zh: "王宫；宫殿", emoji: "🏰", keyWord: true, formula: "🏰 the Palace Museum = 故宫博物院", example: "Most tourists like visiting palaces.", exampleZh: "大多数游客喜欢参观宫殿。", tip: "注意不要和 place（地方）搞混！" },
        { word: "tourist", highlight: "our", chunks: "tour · ist", ipa: "/ˈtʊərɪst/", pos: "n.", zh: "游客", emoji: "📸", keyWord: true, formula: "📸 tour(旅行) + ist(人) = 游客", example: "Most tourists like visiting the Great Wall.", exampleZh: "大多数游客喜欢参观长城。", tip: "ist 后缀常表示人。" },
        { word: "visit", highlight: "si", chunks: "vi · sit", ipa: "/ˈvɪzɪt/", pos: "v.", zh: "参观；拜访", emoji: "🚶", keyWord: true, formula: "🚶 like visiting = 喜欢参观", example: "They like visiting the Great Wall too.", exampleZh: "他们也喜欢参观长城。", tip: "中间字母 s 发 /z/。" },
        { word: "northwest", highlight: "west", chunks: "north · west", ipa: "/ˌnɔːθˈwest/", pos: "n.", zh: "西北", emoji: "↖️", keyWord: true, formula: "↖️ north + west = 西北（英语先南北后东西！）", example: "Xi'an is in the northwest of China.", exampleZh: "西安在中国的西北部。", tip: "中文说“西北”，英文先说 north 再说 west！" },
        { word: "across", highlight: "ss", chunks: "a · cross", ipa: "/əˈkrɒs/", pos: "prep.", zh: "穿过", emoji: "🌉", keyWord: true, formula: "🌉 walk across the bridge = 走过桥", example: "Walk across the street carefully.", exampleZh: "小心穿过街道。", tip: "注意双写 s。" },
        { word: "fish and chips", highlight: "ch", chunks: "fish · and · chips", ipa: "/ˌfɪʃ ən ˈtʃɪps/", pos: "n.", zh: "炸鱼薯条", emoji: "🍟", keyWord: true, formula: "🍟 英国传统美食：炸鱼薯条", example: "Fish and chips is very popular in the UK.", exampleZh: "炸鱼薯条在英国非常受欢迎。", tip: "chips 用复数。" },
        { word: "popular", highlight: "ar", chunks: "po · pu · lar", ipa: "/ˈpɒpjələ(r)/", pos: "adj.", zh: "流行的；受欢迎的", emoji: "⭐", keyWord: true, formula: "⭐ be popular in = 在……很受欢迎", example: "Beijing roast duck is very popular.", exampleZh: "北京烤鸭非常受欢迎。", tip: "结尾是 -lar。" },
        { word: "wine", highlight: "i_e", chunks: "w · i · ne", ipa: "/waɪn/", pos: "n.", zh: "葡萄酒", emoji: "🍇", keyWord: false, formula: "🍇 France is famous for wine", example: "France is famous for its delicious wine.", exampleZh: "法国以美味的葡萄酒闻名。", tip: "i_e 发 /aɪ/。" },
        { word: "on foot", highlight: "oo", chunks: "on · foot", ipa: "/ɒn fʊt/", pos: "phr.", zh: "步行", emoji: "👟", keyWord: true, formula: "👟 步行固定用 on foot！", example: "We explore the old town on foot.", exampleZh: "我们步行探索古镇。", tip: "绝不能说 by foot！" }
      ],
      phrases: [
        { en: "in the east of Asia", zh: "在亚洲东部", highlight: "east of", example: "China is in the east of Asia." },
        { en: "the capital of China", zh: "中国的首都", highlight: "capital", example: "Beijing is the capital of China." },
        { en: "the Great Wall", zh: "长城", highlight: "Great Wall", example: "Most tourists like visiting the Great Wall." },
        { en: "Beijing roast duck", zh: "北京烤鸭", highlight: "roast duck", example: "People in Beijing love eating Beijing roast duck." },
        { en: "in the west of Canada", zh: "在加拿大西部", highlight: "west of", example: "Vancouver is in the west of Canada." },
        { en: "go skiing / on foot", zh: "去滑雪 / 步行", highlight: "on foot", example: "We often go skiing in winter." }
      ],
      keySentences: [
        { en: "China is in the east of Asia. Beijing is the capital of China.", zh: "中国在亚洲东部。北京是中国的首都。", point: "方位 + 首都核心介绍句型" },
        { en: "You can find museums, palaces and parks there.", zh: "在那里你能找到博物馆、宫殿和公园。", point: "places 景点列举" },
        { en: "I live in Vancouver. It's in the west of Canada. We often go skiing there in winter.", zh: "我住在温哥华，它在加拿大西部。冬天我们常去那儿滑雪。", point: "城市生活邮件模板" }
      ],
      dialogue: [
        { speaker: "Guide", avatar: "🧭", en: "China is in the east of Asia. Beijing is the capital of China.", zh: "中国位于亚洲东部。北京是中国的首都。" },
        { speaker: "Tourist", avatar: "📸", en: "What can we find in Beijing?", zh: "在北京我们能看到什么？" },
        { speaker: "Guide", avatar: "🧭", en: "You can find museums, palaces and parks there. Most tourists like visiting the Great Wall too.", zh: "你能找到博物馆、宫殿和公园。大多数游客也喜欢去长城。" },
        { speaker: "Adam", avatar: "👦", en: "Hello! My name is Adam and I'm from Canada. I live in Vancouver.", zh: "你好！我叫亚当，来自加拿大。我住在温哥华。" },
        { speaker: "Adam", avatar: "👦", en: "There are mountains near here. We often go skiing there in winter. My favourite food is pancakes.", zh: "这附近有山，我们冬天常去滑雪。我最喜欢的食物是煎饼。" }
      ],
      sentences: [
        { en: "Beijing is the capital of China.", zh: "北京是中国的首都。", words: ["Beijing", "is", "the", "capital", "of", "China."] },
        { en: "China is in the east of Asia.", zh: "中国在亚洲东部。", words: ["China", "is", "in", "the", "east", "of", "Asia."] },
        { en: "Most tourists like visiting these places.", zh: "大多数游客喜欢参观这些地方。", words: ["Most", "tourists", "like", "visiting", "these", "places."] }
      ],
      reading: {
        title: "📖 Explore & Email：Countries around the world & Life in Vancouver",
        text: "China is in the east of Asia. Beijing is the capital of China. You can find museums, palaces and parks there. Most tourists like visiting the Great Wall too, and people in Beijing love eating Beijing roast duck. Across the ocean, Adam lives in Vancouver in the west of Canada. There are mountains near his home, so his family often go skiing in winter. Adam is 11 years old, likes hockey, and his favourite food is pancakes.",
        zh: "中国在亚洲东部，北京是中国的首都。那里有博物馆、宫殿和公园，大多数游客也喜欢去长城，北京人爱吃北京烤鸭。大洋彼岸，亚当住在加拿大西部的温哥华。他家附近有山，所以他们冬天常去滑雪。亚当 11 岁，喜欢冰球，最爱的食物是煎饼。",
        questions: [
          { q: "Where is Vancouver?", options: ["In the east of Asia", "In the west of Canada", "In the north of China"], answer: 1 },
          { q: "What is Adam's favourite food?", options: ["Beijing roast duck", "Fish and chips", "Pancakes"], answer: 2 }
        ]
      }
    },

    // ==================== Unit 4 ====================
    {
      id: "sz26_u4",
      number: "Unit 4",
      title: "A holiday plan",
      zhTitle: "假期旅行与名山探索",
      emoji: "🚄",
      patternId: "train",
      color: "#F59E0B",
      colorLight: "#FFFBEB",
      focusPatterns: [
        { pre: "Where shall we go? / How will we get there? → We'll", key: "take the high-speed train", post: "." },
        { pre: "Yan'an is famous for", key: "deep-fried cakes", post: ". It sounds great. I can't wait to go!" }
      ],
      trap: {
        wrong: "We'll going to Yan'an by high-speed train.",
        right: "We'll go to Yan'an by high-speed train.",
        why: "will（缩写 'll）和 shall 都是情态动词，后面必须接动词原形（go / take / stay / visit）！"
      },
      project: "🧩 课本任务：用 Where / How / What / Where to stay 写出你的全家假期旅行计划！",
      words: [
        { word: "mountain", highlight: "ou", chunks: "moun · tain", ipa: "/ˈmaʊntən/", pos: "n.", zh: "山", emoji: "⛰️", keyWord: true, formula: "⛰️ Mount Taishan / Mount Qomolangma", example: "Mountains are tall and beautiful.", exampleZh: "山脉高大又美丽。", tip: "结尾是 -tain。" },
        { word: "cave", highlight: "a_e", chunks: "c · a · ve", ipa: "/keɪv/", pos: "n.", zh: "洞穴", emoji: "🕳️", keyWord: true, formula: "🕳️ caves and waterfalls = 洞穴和瀑布", example: "Visitors can see caves and waterfalls.", exampleZh: "游客可以看到洞穴和瀑布。", tip: "a_e 发 /eɪ/。" },
        { word: "waterfall", highlight: "fall", chunks: "wa · ter · fall", ipa: "/ˈwɔːtəfɔːl/", pos: "n.", zh: "瀑布", emoji: "💦", keyWord: true, formula: "💦 water(水) + fall(落下) = 瀑布", example: "We'll take a bus to visit the Hukou Waterfall.", exampleZh: "我们将坐公交去参观壶口瀑布。", tip: "合成词非常好记。" },
        { word: "hotel", highlight: "el", chunks: "ho · tel", ipa: "/həʊˈtel/", pos: "n.", zh: "酒店", emoji: "🏨", keyWord: true, formula: "🏨 stay in a hotel = 住酒店", example: "Where will we stay? In a hotel or a cave house?", exampleZh: "我们住哪儿？住酒店还是窑洞？", tip: "重音在第二个音节。" },
        { word: "holiday", highlight: "day", chunks: "ho · li · day", ipa: "/ˈhɒlədeɪ/", pos: "n.", zh: "假期", emoji: "🏖️", keyWord: true, formula: "🏖️ school holiday = 学校假期", example: "It'll be the school holiday soon!", exampleZh: "很快就要放假啦！", tip: "记住中间是 i。" },
        { word: "will", highlight: "ll", chunks: "w · i · ll", ipa: "/wɪl/", pos: "modal", zh: "将；将要", emoji: "🔮", keyWord: true, formula: "🔮 一般将来时：will + 动词原形（缩写 'll）", example: "How will we get there? We'll take the high-speed train.", exampleZh: "我们怎么去那儿？我们坐高铁去。", tip: "否定形式是 won't。" },
        { word: "soon", highlight: "oo", chunks: "s · oo · n", ipa: "/suːn/", pos: "adv.", zh: "很快；马上", emoji: "⏩", keyWord: true, formula: "⏩ soon = 很快（常配一般将来时）", example: "It'll be the school holiday soon!", exampleZh: "学校假期很快就要到了！", tip: "oo 发长音 /uː/。" },
        { word: "shall", highlight: "sh", chunks: "sh · all", ipa: "/ʃæl/", pos: "modal", zh: "（表示将来的可能性）将", emoji: "🤝", keyWord: true, formula: "🤝 Where shall we go? = 我们去哪儿呢？", example: "Where shall we go for our holiday?", exampleZh: "我们假期去哪儿呢？", tip: "常与 I / we 连用表征求建议。" },
        { word: "high-speed train", highlight: "ee", chunks: "high · speed · train", ipa: "/ˌhaɪ spiːd treɪn/", pos: "n.", zh: "高铁", emoji: "🚄", keyWord: true, formula: "🚄 take the high-speed train = 坐高铁", example: "We'll take the high-speed train to Yan'an.", exampleZh: "我们将坐高铁去延安。", tip: "注意中间连字符 high-speed。" },
        { word: "explore", highlight: "ore", chunks: "ex · plore", ipa: "/ɪkˈsplɔː(r)/", pos: "v.", zh: "探索", emoji: "🔭", keyWord: true, formula: "🔭 explore = 探索、游览", example: "We can explore Yan'an Revolutionary Memorial Hall.", exampleZh: "我们可以参观延安革命纪念馆。", tip: "ore 发 /ɔː/。" },
        { word: "pagoda", highlight: "go", chunks: "pa · go · da", ipa: "/pəˈɡəʊdə/", pos: "n.", zh: "塔", emoji: "🏯", keyWord: true, formula: "🏯 the pagoda on Pagoda Hill = 宝塔山上的宝塔", example: "We'll visit the pagoda on Pagoda Hill.", exampleZh: "我们要参观宝塔山上的宝塔。", tip: "三音节 pa-go-da。" },
        { word: "cave house", highlight: "ou", chunks: "cave · house", ipa: "/keɪv haʊs/", pos: "n.", zh: "窑洞", emoji: "🏜️", keyWord: true, formula: "🏜️ stay in a cave house = 住窑洞", example: "We'll stay in a cave house in Yan'an!", exampleZh: "我们在延安要住窑洞！", tip: "陕北特色民居。" },
        { word: "famous", highlight: "ous", chunks: "fa · mous", ipa: "/ˈfeɪməs/", pos: "adj.", zh: "著名的", emoji: "🌟", keyWord: true, formula: "🌟 be famous for = 因……而著名", example: "Yan'an is famous for deep-fried cakes.", exampleZh: "延安以油炸糕闻名。", tip: "ous 形容词后缀。" },
        { word: "deep-fried cake", highlight: "ie", chunks: "deep · fried · cake", ipa: "/ˌdiːp fraɪd keɪk/", pos: "n.", zh: "油炸糕", emoji: "🍩", keyWord: false, formula: "🍩 deep-fried = 油炸的", example: "Yan'an is famous for deep-fried cakes.", exampleZh: "延安以油炸糕闻名。", tip: "fry 变形容词 fried。" },
        { word: "wonderful", highlight: "ful", chunks: "won · der · ful", ipa: "/ˈwʌndəfl/", pos: "adj.", zh: "令人惊奇的；令人赞叹的", emoji: "✨", keyWord: true, formula: "✨ a wonderful mountain = 令人赞叹的山", example: "Mount Taishan is a wonderful mountain in China.", exampleZh: "泰山是中国一座令人赞叹的名山。", tip: "结尾只有一个 l（-ful）。" },
        { word: "view", highlight: "iew", chunks: "v · iew", ipa: "/vjuː/", pos: "n.", zh: "景色；风景", emoji: "🌄", keyWord: true, formula: "🌄 enjoy the wonderful view = 欣赏美景", example: "The view from Jade Emperor Peak is wonderful!", exampleZh: "玉皇顶的风景美极了！", tip: "iew 发 /juː/。" },
        { word: "It sounds great.", highlight: "ou", chunks: "It · sounds · great", ipa: "/ɪt saʊndz ɡreɪt/", pos: "phr.", zh: "听起来很棒。", emoji: "👍", keyWord: false, formula: "👍 sound + 形容词 = 听起来……", example: "It sounds great. I can't wait to go!", exampleZh: "听起来太棒了，我等不及要去啦！", tip: "主语 It 是三单，sound 加 s。" },
        { word: "I can't wait to go!", highlight: "ai", chunks: "I · can't · wait · to · go", ipa: "/aɪ kɑːnt weɪt tə ɡəʊ/", pos: "phr.", zh: "我等不及要去了！", emoji: "🤩", keyWord: false, formula: "🤩 can't wait to do sth = 迫不及待做某事", example: "It sounds great. I can't wait to go!", exampleZh: "听起来太棒了！我等不及要去了！", tip: "wait 后接 to + 动词原形。" }
      ],
      phrases: [
        { en: "take the high-speed train", zh: "乘坐高铁", highlight: "high-speed", example: "We'll take the high-speed train." },
        { en: "stay in a cave house", zh: "住在窑洞里", highlight: "cave house", example: "We'll stay in a cave house!" },
        { en: "be famous for", zh: "因……而著名", highlight: "famous for", example: "Yan'an is famous for deep-fried cakes." },
        { en: "watch the sunrise", zh: "看日出", highlight: "sunrise", example: "Visitors climb Jade Emperor Peak to watch the sunrise." },
        { en: "It sounds great. / I can't wait to go!", zh: "听起来很棒。/ 我等不及要去了！", highlight: "wait", example: "It sounds great. I can't wait to go!" }
      ],
      keySentences: [
        { en: "It'll be the school holiday soon! Where shall we go?", zh: "很快就要放学校假期啦！我们去哪儿呢？", point: "will / shall 一般将来时" },
        { en: "How will we get there? We'll take the high-speed train.", zh: "我们怎么去那儿？我们坐高铁去。", point: "How 提问交通方式" },
        { en: "Mount Qomolangma is in China and Nepal. It is the world's tallest mountain.", zh: "珠穆朗玛峰位于中国和尼泊尔，是世界最高峰。", point: "形容词最高级 the tallest" }
      ],
      dialogue: [
        { speaker: "Shasha", avatar: "👧", en: "It'll be the school holiday soon! Where shall we go?", zh: "很快就要放学校假期啦！我们去哪儿呢？" },
        { speaker: "Dad", avatar: "👨", en: "Let's go to Yan'an.", zh: "我们去延安吧。" },
        { speaker: "Shasha", avatar: "👧", en: "How will we get there?", zh: "我们怎么去那儿？" },
        { speaker: "Mum", avatar: "👩", en: "We'll take the high-speed train.", zh: "我们坐高铁去。" },
        { speaker: "Jinjin", avatar: "👦", en: "I love trains! What will we do there?", zh: "我爱坐火车！我们在那儿做什么？" },
        { speaker: "Dad", avatar: "👨", en: "We can explore Yan'an Revolutionary Memorial Hall. We'll visit the pagoda on Pagoda Hill and take a bus to visit the Hukou Waterfall.", zh: "我们可以参观延安革命纪念馆、游览宝塔山的宝塔，再坐公交去看壶口瀑布。" },
        { speaker: "Mum", avatar: "👩", en: "We'll stay in a cave house!", zh: "我们要住窑洞！" },
        { speaker: "Dad", avatar: "👨", en: "Yan'an is famous for deep-fried cakes.", zh: "延安以油炸糕闻名。" },
        { speaker: "Shasha", avatar: "👧", en: "It sounds great. I can't wait to go!", zh: "听起来太棒了！我等不及要去啦！" }
      ],
      sentences: [
        { en: "Where shall we go?", zh: "我们去哪儿呢？", words: ["Where", "shall", "we", "go?"] },
        { en: "We'll take the high-speed train.", zh: "我们将乘坐高铁。", words: ["We'll", "take", "the", "high-speed", "train."] },
        { en: "Yan'an is famous for deep-fried cakes.", zh: "延安以油炸糕闻名。", words: ["Yan'an", "is", "famous", "for", "deep-fried", "cakes."] }
      ],
      reading: {
        title: "📖 Extend 课文：Holidays up high",
        text: "Mountains are tall and beautiful. Many people like to visit them on their holidays. Mount Taishan is a wonderful mountain in China. Visitors can see caves and waterfalls, and climb Jade Emperor Peak to watch the sunrise. Mont Blanc is in France and Italy; in summer visitors hike and in winter they go skiing. Mount Qomolangma is in China and Nepal. It is the world's tallest mountain and it is very hard to climb.",
        zh: "山脉高大又美丽，很多人喜欢在假期登山游览。泰山是中国一座令人赞叹的名山，游客能看到洞穴与瀑布，并登上玉皇顶看日出。勃朗峰位于法国和意大利，夏天徒步、冬天滑雪。珠穆朗玛峰位于中国和尼泊尔，是世界最高峰，攀登起来非常困难。",
        questions: [
          { q: "Why do visitors climb Jade Emperor Peak on Mount Taishan?", options: ["To go skiing", "To watch the sunrise", "To eat deep-fried cakes"], answer: 1 },
          { q: "Which mountain is the world's tallest mountain?", options: ["Mount Taishan", "Mont Blanc", "Mount Qomolangma"], answer: 2 }
        ]
      }
    },

    // ==================== Unit 5 ====================
    {
      id: "sz26_u5",
      number: "Unit 5",
      title: "Living and non-living things",
      zhTitle: "生物与非生物",
      emoji: "🌱",
      patternId: "sprout",
      color: "#10B981",
      colorLight: "#ECFDF5",
      focusPatterns: [
        { pre: "Living things can", key: "grow, change and need air, food and water", post: "." },
        { pre: "A non-living thing does not grow and cannot", key: "move by itself", post: "." }
      ],
      trap: {
        wrong: "A non-living thing does not need air, food and water.",
        right: "A non-living thing does not need air, food or water.",
        why: "否定句中列举并列成分要用 or，不能用 and！另外复数用 by themselves，单数用 by itself。"
      },
      project: "🧩 课本科学探索：找找身边哪些物品原本是生物，后来变成了非生物（如小麦→草帽、竹子→蒸笼）！",
      words: [
        { word: "get sunlight", highlight: "igh", chunks: "get · sun · light", ipa: "/ɡet ˈsʌnlaɪt/", pos: "phr.", zh: "获取阳光", emoji: "☀️", keyWord: true, formula: "☀️ sun(太阳) + light(光) = 阳光", example: "Plants make their food from sunlight, water and air.", exampleZh: "植物利用阳光、水和空气制造养分。", tip: "igh 发 /aɪ/。" },
        { word: "get food and water", highlight: "oo", chunks: "get · food · and · wa · ter", ipa: "/ɡet fuːd ən ˈwɔːtə/", pos: "phr.", zh: "获取食物和水", emoji: "🥣", keyWord: true, formula: "🥣 Animals can get food and water from different places.", example: "They can get food and water from different places.", exampleZh: "它们能从不同地方获取食物和水。", tip: "food 和 water 均为不可数名词。" },
        { word: "grow", highlight: "ow", chunks: "gr · ow", ipa: "/ɡrəʊ/", pos: "v.", zh: "生长", emoji: "🌱", keyWord: true, formula: "🌱 grow and change = 生长和变化", example: "A living thing can grow and change.", exampleZh: "生物能够生长和变化。", tip: "ow 发 /əʊ/。" },
        { word: "change", highlight: "ch", chunks: "ch · ange", ipa: "/tʃeɪndʒ/", pos: "v.", zh: "变化", emoji: "🦋", keyWord: true, formula: "🦋 Non-living things can also change!", example: "A non-living thing does not grow, but it can change.", exampleZh: "非生物不会生长，但它也会变化。", tip: "ge 发 /dʒ/。" },
        { word: "move", highlight: "o_e", chunks: "m · o · ve", ipa: "/muːv/", pos: "v.", zh: "移动", emoji: "🐾", keyWord: true, formula: "🐾 move by itself / by themselves", example: "People and animals can move.", exampleZh: "人和动物可以移动。", tip: "o 在这里发 /uː/。" },
        { word: "living", highlight: "ing", chunks: "li · ving", ipa: "/ˈlɪvɪŋ/", pos: "adj.", zh: "有生命的", emoji: "🌿", keyWord: true, formula: "🌿 living things = 生物", example: "A plant is a living thing. An animal is a living thing.", exampleZh: "植物是生物，动物也是生物。", tip: "live 去 e 加 ing。" },
        { word: "non-living", highlight: "non", chunks: "non · li · ving", ipa: "/ˌnɒnˈlɪvɪŋ/", pos: "adj.", zh: "无生命的", emoji: "🧸", keyWord: true, formula: "🧸 non-(非) + living = 非生物", example: "A toy is a non-living thing.", exampleZh: "玩具是非生物。", tip: "注意中间连字符 non-living。" },
        { word: "thing", highlight: "th", chunks: "th · ing", ipa: "/θɪŋ/", pos: "n.", zh: "东西", emoji: "📦", keyWord: true, formula: "📦 living / non-living things", example: "We see many things in our world every day.", exampleZh: "我们每天在世界里看到许多东西。", tip: "th 咬舌，ng 后鼻音。" },
        { word: "air", highlight: "air", chunks: "air", ipa: "/eə(r)/", pos: "n.", zh: "空气", emoji: "🌬️", keyWord: true, formula: "🌬️ need air, food and water", example: "Living things need air, food and water.", exampleZh: "生物需要空气、食物和水。", tip: "不可数名词，不能加 a/an。" },
        { word: "by themselves", highlight: "selves", chunks: "by · them · selves", ipa: "/baɪ ðəmˈselvz/", pos: "phr.", zh: "独自地；无需外力地", emoji: "🌳", keyWord: true, formula: "🌳 复数主语用 by themselves", example: "Plants cannot move by themselves.", exampleZh: "植物不能靠自己移动。", tip: "self 变复数为 selves。" },
        { word: "important", highlight: "or", chunks: "im · por · tant", ipa: "/ɪmˈpɔːtnt/", pos: "adj.", zh: "重要的", emoji: "⭐", keyWord: true, formula: "⭐ be important = 很重要", example: "All living and non-living things in our world are important.", exampleZh: "我们世界里所有的生物和非生物都很重要。", tip: "注意是 im-por-tant，别拼错 m 和 p。" },
        { word: "by itself", highlight: "self", chunks: "by · it · self", ipa: "/baɪ ɪtˈself/", pos: "phr.", zh: "独自地；无需外力地", emoji: "⚽", keyWord: true, formula: "⚽ 单数物主语用 by itself", example: "A ball cannot move by itself.", exampleZh: "球不能靠自己移动。", tip: "单数用 itself，复数用 themselves。" },
        { word: "look around", highlight: "ou", chunks: "look · a · round", ipa: "/lʊk əˈraʊnd/", pos: "phr.", zh: "环顾", emoji: "👀", keyWord: false, formula: "👀 look around you = 环顾你四周", example: "Look around you. What non-living things do you see?", exampleZh: "环顾四周，你看到了哪些非生物？", tip: "ou 发 /aʊ/。" }
      ],
      phrases: [
        { en: "living things / non-living things", zh: "生物 / 非生物", highlight: "living", example: "All these things are living or non-living." },
        { en: "need air, food and water", zh: "需要空气、食物和水", highlight: "need", example: "Living things need air, food and water." },
        { en: "move by themselves / by itself", zh: "靠自己移动", highlight: "itself", example: "A ball cannot move by itself." },
        { en: "turn ... into ...", zh: "把……变成……", highlight: "into", example: "People turn the bamboo pieces into a steamer." },
        { en: "take care of", zh: "爱护；照顾", highlight: "care", example: "We should take care of them." }
      ],
      keySentences: [
        { en: "A living thing can grow and change. Living things need air, food and water.", zh: "生物能生长和变化。生物需要空气、食物和水。", point: "生物的核心特征" },
        { en: "A non-living thing does not need air, food or water. It cannot move by itself.", zh: "非生物不需要空气、食物或水，也不能靠自己移动。", point: "否定句并列用 or + by itself" },
        { en: "Bamboo begins as a living thing. People make a steamer with it, and it becomes a non-living thing.", zh: "竹子原本是生物。人们用它做成蒸笼，它就变成了非生物。", point: "生物转化为非生物的表达" }
      ],
      dialogue: [
        { speaker: "Teacher", avatar: "👩‍🏫", en: "We see many things in our world every day. How are living and non-living things different?", zh: "我们每天看到许多事物。生物和非生物有什么不同？" },
        { speaker: "Student A", avatar: "👧", en: "A living thing can grow and change. It needs air, food and water!", zh: "生物能生长和变化，它需要空气、食物和水！" },
        { speaker: "Student B", avatar: "👦", en: "A ball can move. Is it a living thing?", zh: "球会动，它是生物吗？" },
        { speaker: "Teacher", avatar: "👩‍🏫", en: "No, it isn't. It cannot move by itself, and it does not grow.", zh: "不，它不是。它不能靠自己移动，也不会生长。" },
        { speaker: "Student A", avatar: "👧", en: "All living and non-living things in our world are important. We should take care of them.", zh: "世界里所有的生物和非生物都很重要，我们应该爱护它们。" }
      ],
      sentences: [
        { en: "Living things need air, food and water.", zh: "生物需要空气、食物和水。", words: ["Living", "things", "need", "air,", "food", "and", "water."] },
        { en: "Plants cannot move by themselves.", zh: "植物不能靠自己移动。", words: ["Plants", "cannot", "move", "by", "themselves."] },
        { en: "It cannot move by itself.", zh: "它不能靠自己移动。", words: ["It", "cannot", "move", "by", "itself."] }
      ],
      reading: {
        title: "📖 Extend 课文：Living things become non-living things",
        text: "Some living things can become non-living things. First, wheat grows in fields. Farmers cut the wheat, it becomes straw, and the sun dries the straw. People make a straw hat with it—the wheat becomes a non-living thing! Similarly, bamboo can grow very tall. People cut down the bamboo into pieces and turn them into a bamboo steamer for Grandma Li to make baozi. The bamboo also becomes a non-living thing.",
        zh: "有些生物可以变成非生物。首先，小麦在田里生长，农民收割后变成麦秆，太阳把麦秆晒干，人们用它编成草帽——小麦就变成了非生物！同样，竹子能长很高，人们把竹子砍下来切成竹片，做成李奶奶蒸包子用的竹蒸笼，竹子也变成了非生物。",
        questions: [
          { q: "What living thing does a straw hat come from?", options: ["Bamboo", "Wheat", "Plastic"], answer: 1 },
          { q: "What does Grandma Li make in her bamboo steamer?", options: ["Baozi", "Deep-fried cakes", "Pancakes"], answer: 0 }
        ]
      }
    },

    // ==================== Unit 6 ====================
    {
      id: "sz26_u6",
      number: "Unit 6",
      title: "Natural resources",
      zhTitle: "自然资源与环境保护",
      emoji: "🌍",
      patternId: "earth",
      color: "#0EA5E9",
      colorLight: "#F0F9FF",
      focusPatterns: [
        { pre: "We should not", key: "hurt our natural resources", post: ". We need them to live." },
        { pre: "We should", key: "use things longer / reduce / recycle our rubbish", post: "." }
      ],
      trap: {
        wrong: "Smoke from cars make air dirty.",
        right: "Smoke from cars makes air dirty.",
        why: "smoke 和 rubbish 都是不可数名词，作主语时动词要用第三人称单数 makes！"
      },
      project: "🧩 课本环保行动：实践 3R（Use longer / Reduce / Recycle），说说今天你能为地球做什么！",
      words: [
        { word: "smoke", highlight: "o_e", chunks: "sm · o · ke", ipa: "/sməʊk/", pos: "n.", zh: "烟", emoji: "💨", keyWord: true, formula: "💨 Smoke from cars and factories = 汽车和工厂排出的烟", example: "Smoke from cars and factories makes air dirty.", exampleZh: "汽车和工厂排出的烟会弄脏空气。", tip: "不可数名词。" },
        { word: "dirty", highlight: "ir", chunks: "dir · ty", ipa: "/ˈdɜːti/", pos: "adj.", zh: "脏的", emoji: "🌫️", keyWord: true, formula: "🌫️ 反义词是 clean（干净的）", example: "Dirty air can make people sick.", exampleZh: "肮脏的空气会令人生病。", tip: "ir 发 /ɜː/。" },
        { word: "rubbish", highlight: "bb", chunks: "rub · bish", ipa: "/ˈrʌbɪʃ/", pos: "n.", zh: "垃圾", emoji: "🗑️", keyWord: true, formula: "🗑️ recycle our rubbish = 回收垃圾", example: "Rubbish makes the land and water dirty.", exampleZh: "垃圾会污染土地和水源。", tip: "双写 b，不可数名词。" },
        { word: "recycle", highlight: "re", chunks: "re · cy · cle", ipa: "/ˌriːˈsaɪkl/", pos: "v.", zh: "回收利用", emoji: "♻️", keyWord: true, formula: "♻️ recycle ... into ... = 把……回收再造成……", example: "People recycled the juice carton into a notebook!", exampleZh: "人们把果汁盒回收做成了笔记本！", tip: "re-(再) + cycle(循环)。" },
        { word: "reduce", highlight: "re", chunks: "re · duce", ipa: "/rɪˈdjuːs/", pos: "v.", zh: "减少", emoji: "📉", keyWord: true, formula: "📉 Reduce the things we use = 减少使用物品", example: "Reduce the things we use.", exampleZh: "减少我们使用的东西。", tip: "环保三原则：reduce / reuse / recycle。" },
        { word: "natural resources", highlight: "al", chunks: "na · tu · ral · re · sour · ces", ipa: "/ˌnætʃrəl rɪˈzɔːsɪz/", pos: "n.", zh: "自然资源", emoji: "🌍", keyWord: true, formula: "🌍 Air, water, wood and land are all natural resources.", example: "We should all take care of the Earth's natural resources.", exampleZh: "我们都应该爱护地球的自然资源。", tip: "常以复数 resources 出现。" },
        { word: "call", highlight: "all", chunks: "c · all", ipa: "/kɔːl/", pos: "v.", zh: "把……叫作", emoji: "🏷️", keyWord: true, formula: "🏷️ call A B = 把 A 叫作 B", example: "We call these things natural resources.", exampleZh: "我们把这些东西叫作自然资源。", tip: "all 发 /ɔːl/。" },
        { word: "wood", highlight: "oo", chunks: "w · oo · d", ipa: "/wʊd/", pos: "n.", zh: "木材", emoji: "🪵", keyWord: true, formula: "🪵 make things with wood = 用木材做东西", example: "We make paper, chairs and houses with wood.", exampleZh: "我们用木材制作纸张、椅子和房子。", tip: "oo 发短音 /ʊ/，不可数名词。" },
        { word: "land", highlight: "and", chunks: "l · and", ipa: "/lænd/", pos: "n.", zh: "土地", emoji: "🏞️", keyWord: true, formula: "🏞️ water and land = 水和土地", example: "Plants need water and land to grow.", exampleZh: "植物需要水和土地来生长。", tip: "不可数名词。" },
        { word: "why", highlight: "wh", chunks: "wh · y", ipa: "/waɪ/", pos: "adv.", zh: "为什么", emoji: "❓", keyWord: true, formula: "❓ Why should we take care of ...?", example: "Why do we need natural resources?", exampleZh: "我们为什么需要自然资源？", tip: "wh 发 /w/。" },
        { word: "clean", highlight: "ea", chunks: "cl · ea · n", ipa: "/kliːn/", pos: "adj.", zh: "干净的", emoji: "✨", keyWord: true, formula: "✨ clean air and clean water", example: "Living things need clean air and clean water to live.", exampleZh: "生物需要干净的空气和水来生存。", tip: "ea 发长音 /iː/。" },
        { word: "hurt", highlight: "ur", chunks: "h · ur · t", ipa: "/hɜːt/", pos: "v.", zh: "伤害", emoji: "🩹", keyWord: true, formula: "🩹 hurt = do harm to = 伤害", example: "We should not hurt our natural resources.", exampleZh: "我们不应该伤害自然资源。", tip: "ur 发 /ɜː/。" },
        { word: "factory", highlight: "ory", chunks: "fac · to · ry", ipa: "/ˈfæktri/", pos: "n.", zh: "工厂", emoji: "🏭", keyWord: true, formula: "🏭 复数去 y 变 ies：factories", example: "Smoke from cars and factories makes air dirty.", exampleZh: "汽车和工厂排出的烟会弄脏空气。", tip: "变复数要改 y 为 i 加 es！" },
        { word: "near", highlight: "ear", chunks: "n · ear", ipa: "/nɪə(r)/", pos: "prep.", zh: "在……附近", emoji: "📍", keyWord: true, formula: "📍 near here = 在这附近", example: "There is a recycling bin near the park.", exampleZh: "公园附近有一个回收箱。", tip: "ear 发 /ɪə/。" },
        { word: "those", highlight: "o_e", chunks: "th · o · se", ipa: "/ðəʊz/", pos: "det.", zh: "那些", emoji: "👉", keyWord: true, formula: "👉 that 的复数是 those", example: "Put those plastic bottles in the recycling bin.", exampleZh: "把那些塑料瓶放进回收箱。", tip: "对应 this → these，that → those。" },
        { word: "turn off", highlight: "ff", chunks: "turn · off", ipa: "/tɜːn ɒf/", pos: "phr.", zh: "关掉", emoji: "💡", keyWord: false, formula: "💡 turn off the lights / tap = 关灯 / 关水龙头", example: "Turn off the tap to save water.", exampleZh: "关掉水龙头以节约用水。", tip: "反义词组是 turn on（打开）。" }
      ],
      phrases: [
        { en: "natural resources", zh: "自然资源", highlight: "resources", example: "Air, water, wood and land are all natural resources." },
        { en: "make air dirty", zh: "弄脏空气", highlight: "dirty", example: "Smoke from cars and factories makes air dirty." },
        { en: "take care of", zh: "爱护；保护", highlight: "take care", example: "We should all take care of the Earth's natural resources." },
        { en: "use things longer / reduce / recycle", zh: "延长使用 / 减少使用 / 回收利用", highlight: "recycle", example: "Use things longer, reduce the things we use, and recycle our rubbish." },
        { en: "put ... in the bin", zh: "把……放进垃圾桶", highlight: "bin", example: "She should put me in the bin!" }
      ],
      keySentences: [
        { en: "The Earth gives us important things. We call these things natural resources.", zh: "地球给了我们重要的东西，我们称之为自然资源。", point: "call A B 结构" },
        { en: "Smoke from cars and factories makes air dirty. Dirty air can make people sick.", zh: "汽车和工厂的烟弄脏空气，脏空气会让人得病。", point: "make + 宾语 + 形容词" },
        { en: "We should use things longer, reduce the things we use, and recycle our rubbish.", zh: "我们应该更久地使用物品、减少消耗并回收垃圾。", point: "should + 动词原形环保倡议" }
      ],
      dialogue: [
        { speaker: "Juice Carton", avatar: "🧃", en: "15th June: I'm an orange juice carton! I'm in a supermarket now!", zh: "6月15日：我是一个橙汁盒！我现在在超市里！" },
        { speaker: "Juice Carton", avatar: "🧃", en: "17th June: The little girl leaves me on the grass. No! She should put me in the bin!", zh: "6月17日：小女孩把我丢在草地上了。不！她应该把我放进垃圾桶！" },
        { speaker: "Juice Carton", avatar: "🧃", en: "18th June: A man sees me and puts me in his boat with a plastic bottle. Yeah! We aren't rubbish now!", zh: "6月18日：一位叔叔看到了我，把我跟塑料瓶一起捞上船。太好了，我们不再是垃圾啦！" },
        { speaker: "Juice Carton", avatar: "🧃", en: "20th July: Now I'm in a shop! Yes, people recycled me into a notebook! I'm very happy and excited.", zh: "7月20日：现在我在商店里！人们把我回收做成了一本笔记本！我好开心好兴奋！" }
      ],
      sentences: [
        { en: "We call these things natural resources.", zh: "我们把这些东西叫作自然资源。", words: ["We", "call", "these", "things", "natural", "resources."] },
        { en: "Smoke from cars and factories makes air dirty.", zh: "汽车和工厂的烟弄脏空气。", words: ["Smoke", "from", "cars", "and", "factories", "makes", "air", "dirty."] },
        { en: "People recycled me into a notebook!", zh: "人们把我回收做成了一本笔记本！", words: ["People", "recycled", "me", "into", "a", "notebook!"] }
      ],
      reading: {
        title: "📖 Explore 课文：Natural resources",
        text: "The Earth gives us important things. We call these things natural resources. Air, water, wood and land are all natural resources. Living things need clean air and clean water to live, and we make paper, chairs and houses with wood. We should not hurt our natural resources. Smoke from cars and factories makes air dirty, and rubbish makes the land and water dirty. We should use things longer, reduce the things we use, and recycle our rubbish.",
        zh: "地球赋予我们许多重要的东西，我们称之为自然资源。空气、水、木材和土地都是自然资源。生物需要干净的空气和水，我们用木材做纸、椅子和房子。我们不能伤害自然资源：汽车和工厂的烟会污染空气，垃圾会污染土地和水源。我们应该延长物品使用时间、减少消耗并回收垃圾。",
        questions: [
          { q: "What makes the air dirty according to the text?", options: ["Clean water", "Smoke from cars and factories", "Paper and chairs"], answer: 1 },
          { q: "What was the orange juice carton recycled into on 20th July?", options: ["A notebook", "A plastic bottle", "A chair"], answer: 0 }
        ]
      }
    },

    // ==================== Unit 7 ====================
    {
      id: "sz26_u7",
      number: "Unit 7",
      title: "Important festivals",
      zhTitle: "中外重要传统节日",
      emoji: "🏮",
      patternId: "lantern",
      color: "#EF4444",
      colorLight: "#FEF2F2",
      focusPatterns: [
        { pre: "It'll be the Spring Festival next month. We'll", key: "make jiaozi / watch a lion dance / have a big meal", post: "." },
        { pre: "In the UK, our main festival is Christmas. We", key: "put up a Christmas tree / put a stocking by my bed", post: "." }
      ],
      trap: {
        wrong: "In Christmas Eve, I put a stocking by my bed.",
        right: "On Christmas Eve, I put a stocking by my bed.",
        why: "具体到某一天或某一天的夜晚（Christmas Eve / Christmas Day / New Year's Day）介词要用 on！"
      },
      project: "🧩 课本邮件：模仿 Li Na 和 Katie，写一封邮件介绍你最喜欢的中国传统节日！",
      words: [
        { word: "aunt", highlight: "au", chunks: "au · nt", ipa: "/ɑːnt/", pos: "n.", zh: "阿姨；姑母；姨母；伯母；舅母；婶母", emoji: "👩", keyWord: true, formula: "👩 visit my aunt and uncle = 探望姑姑和叔叔", example: "We'll visit my aunt and uncle.", exampleZh: "我们将去拜访我的姑姑和叔叔。", tip: "au 发 /ɑː/。" },
        { word: "uncle", highlight: "le", chunks: "un · cle", ipa: "/ˈʌŋkl/", pos: "n.", zh: "舅父；叔父；伯父；姑父；姨父", emoji: "👨", keyWord: true, formula: "👨 aunt and uncle", example: "My aunt and uncle come for a big meal.", exampleZh: "姑姑和叔叔来一起吃大餐。", tip: "结尾 -cle。" },
        { word: "together", highlight: "th", chunks: "to · ge · ther", ipa: "/təˈɡeðə(r)/", pos: "adv.", zh: "一起", emoji: "👨‍👩‍👧‍👦", keyWord: true, formula: "👨‍👩‍👧‍👦 have a big meal together = 一起吃大餐", example: "We'll have a big meal together.", exampleZh: "我们将一起吃一顿大餐。", tip: "to + get + her 拆着记超快！" },
        { word: "celebrate", highlight: "br", chunks: "ce · le · brate", ipa: "/ˈselɪbreɪt/", pos: "v.", zh: "庆祝", emoji: "🎊", keyWord: true, formula: "🎊 celebrate festivals = 庆祝节日", example: "What festivals do you celebrate?", exampleZh: "你们庆祝什么节日？", tip: "三音节 ce-le-brate。" },
        { word: "main", highlight: "ai", chunks: "m · ai · n", ipa: "/meɪn/", pos: "adj.", zh: "主要的", emoji: "⭐", keyWord: true, formula: "⭐ our main festival = 我们最主要的节日", example: "In the UK, our main festival is Christmas.", exampleZh: "在英国，我们最主要的节日是圣诞节。", tip: "ai 发 /eɪ/。" },
        { word: "eve", highlight: "e_e", chunks: "e · ve", ipa: "/iːv/", pos: "n.", zh: "前夕", emoji: "🌙", keyWord: true, formula: "🌙 on Christmas Eve / on New Year's Eve", example: "On Christmas Eve, I always put a stocking by my bed.", exampleZh: "在平安夜，我总会在床边放一只长筒袜。", tip: "前后对称 e-v-e。" },
        { word: "stocking", highlight: "ck", chunks: "sto · cking", ipa: "/ˈstɒkɪŋ/", pos: "n.", zh: "长筒袜", emoji: "🧦", keyWord: true, formula: "🧦 put a stocking by my bed = 在床边放长筒袜", example: "The next morning, there are gifts in the stocking!", exampleZh: "第二天早上，长筒袜里装满了礼物！", tip: "圣诞节挂的长筒袜。" },
        { word: "visit relatives", highlight: "ti", chunks: "vi · sit · re · la · tives", ipa: "/ˈvɪzɪt ˈrelətɪvz/", pos: "phr.", zh: "拜访亲戚；探亲", emoji: "🏠", keyWord: true, formula: "🏠 Spring Festival 习俗：探亲访友", example: "We visit relatives at the Spring Festival.", exampleZh: "我们春节会去拜访亲戚。", tip: "relative 复数加 s。" },
        { word: "eat mooncakes", highlight: "oo", chunks: "eat · moon · cakes", ipa: "/iːt ˈmuːnkeɪks/", pos: "phr.", zh: "吃月饼", emoji: "🥮", keyWord: true, formula: "🥮 Mid-Autumn Festival 习俗", example: "We eat mooncakes at the Mid-Autumn Festival.", exampleZh: "我们在中秋节吃月饼。", tip: "moon + cake 合成词。" },
        { word: "have a dragon boat race", highlight: "oa", chunks: "have a dra · gon boat race", ipa: "/hæv ə ˈdræɡən bəʊt reɪs/", pos: "phr.", zh: "进行龙舟比赛", emoji: "🐉", keyWord: true, formula: "🐉 Dragon Boat Festival 习俗", example: "People have a dragon boat race in summer.", exampleZh: "人们在夏天举办龙舟比赛。", tip: "dragon boat = 龙舟。" },
        { word: "watch lanterns", highlight: "er", chunks: "watch · lan · terns", ipa: "/wɒtʃ ˈlæntənz/", pos: "phr.", zh: "赏花灯", emoji: "🏮", keyWord: true, formula: "🏮 Lantern Festival 习俗", example: "We watch lanterns in the evening.", exampleZh: "我们晚上去赏花灯。", tip: "lan-tern 两音节。" },
        { word: "next month", highlight: "th", chunks: "next · month", ipa: "/nekst mʌnθ/", pos: "phr.", zh: "下个月", emoji: "📆", keyWord: true, formula: "📆 配一般将来时：It'll be ... next month.", example: "It'll be the Spring Festival next month.", exampleZh: "下个月就是春节了。", tip: "month 结尾 th 咬舌。" },
        { word: "make jiaozi", highlight: "ao", chunks: "make · jiao · zi", ipa: "/meɪk ˈdʒaʊtsə/", pos: "phr.", zh: "包饺子", emoji: "🥟", keyWord: true, formula: "🥟 汉语拼音直译词汇 jiaozi", example: "I'll help my grandmother make jiaozi.", exampleZh: "我会帮奶奶包饺子。", tip: "课本原词为斜体 jiaozi。" },
        { word: "watch a lion dance", highlight: "io", chunks: "watch a li · on dance", ipa: "/wɒtʃ ə ˈlaɪən dɑːns/", pos: "phr.", zh: "观看舞狮表演", emoji: "🦁", keyWord: true, formula: "🦁 watch a lion dance = 看舞狮", example: "Then I'll watch a lion dance with my family.", exampleZh: "然后我会和家人一起看舞狮表演。", tip: "lion 发 /ˈlaɪən/。" },
        { word: "have a big meal", highlight: "ea", chunks: "have a big · meal", ipa: "/hæv ə bɪɡ miːl/", pos: "phr.", zh: "吃大餐", emoji: "🍲", keyWord: true, formula: "🍲 have / eat a big meal = 吃一顿大餐", example: "We'll have a big meal together.", exampleZh: "我们将一起吃顿大餐。", tip: "ea 发长音 /iː/。" },
        { word: "put up", highlight: "up", chunks: "put · up", ipa: "/pʊt ʌp/", pos: "phr.", zh: "搭建；张贴；挂起", emoji: "🎄", keyWord: true, formula: "🎄 put up a Christmas tree = 搭起圣诞树", example: "We put up a Christmas tree at home.", exampleZh: "我们在家里搭起一棵圣诞树。", tip: "也可表示张贴春联/海报。" }
      ],
      phrases: [
        { en: "clean our house / bring good luck", zh: "打扫房子 / 带来好运", highlight: "good luck", example: "This is hard work, but it'll bring good luck." },
        { en: "make jiaozi / watch a lion dance", zh: "包饺子 / 看舞狮表演", highlight: "jiaozi", example: "I'll help my grandmother make jiaozi." },
        { en: "put up a Christmas tree", zh: "搭起圣诞树", highlight: "put up", example: "About one month before Christmas, we put up a Christmas tree at home." },
        { en: "put a stocking by my bed", zh: "在床边放长筒袜", highlight: "stocking", example: "On Christmas Eve, I always put a stocking by my bed." },
        { en: "watch fireworks on New Year's Eve", zh: "在除夕夜看烟花", highlight: "fireworks", example: "In the USA, people watch fireworks on New Year's Eve." }
      ],
      keySentences: [
        { en: "It'll be the Spring Festival next month. We'll clean our house and make jiaozi.", zh: "下个月就是春节了。我们要打扫房子、包饺子。", point: "一般将来时描述节日计划" },
        { en: "On Christmas Eve, I always put a stocking by my bed. The next morning, there are gifts in it!", zh: "平安夜我总在床边放一只长筒袜，第二天早上里面就有礼物！", point: "on Christmas Eve + there are" },
        { en: "In Spain, people wait for the clock to ring at midnight and eat 12 grapes—one for each chime.", zh: "在西班牙，人们等到午夜钟响，每响一声吃一颗葡萄，共吃 12 颗。", point: "世界各地新年习俗" }
      ],
      dialogue: [
        { speaker: "Li Na", avatar: "👧", en: "Dear Katie, I'm very excited. It'll be the Spring Festival next month!", zh: "亲爱的凯蒂，我太兴奋了。下个月就是春节了！" },
        { speaker: "Li Na", avatar: "👧", en: "We'll clean our house. This is hard work, but it'll bring good luck. I'll help my grandmother make jiaozi.", zh: "我们要大扫除。这很辛苦，但会带来好运。我会帮奶奶包饺子。" },
        { speaker: "Li Na", avatar: "👧", en: "Then I'll watch a lion dance with my family, visit my aunt and uncle, and have a big meal together.", zh: "然后我和家人一起看舞狮、探望姑姑叔叔，再一起吃大餐。" },
        { speaker: "Katie", avatar: "👱‍♀️", en: "The Spring Festival sounds fun! In the UK, our main festival is Christmas.", zh: "春节听起来好有趣！在英国，我们最主要的节日是圣诞节。" },
        { speaker: "Katie", avatar: "👱‍♀️", en: "We put up a Christmas tree at home. On Christmas Eve, I always put a stocking by my bed. First, we open our gifts. Then, we eat a big meal.", zh: "我们在家搭圣诞树，平安夜我在床边放长筒袜。圣诞节我们先拆礼物，再吃大餐。" }
      ],
      sentences: [
        { en: "It'll be the Spring Festival next month.", zh: "下个月就是春节了。", words: ["It'll", "be", "the", "Spring", "Festival", "next", "month."] },
        { en: "We'll have a big meal together.", zh: "我们将一起吃顿大餐。", words: ["We'll", "have", "a", "big", "meal", "together."] },
        { en: "We put up a Christmas tree at home.", zh: "我们在家里搭起一棵圣诞树。", words: ["We", "put", "up", "a", "Christmas", "tree", "at", "home."] }
      ],
      reading: {
        title: "📖 Extend 课文：New Year's Day around the world",
        text: "It will be New Year's Day in two days. How do people around the world celebrate it? In China, we celebrate New Year's Day with our family and friends, relax and have fun. In the USA, people watch fireworks on New Year's Eve and watch American football matches on New Year's Day. In Scotland, people visit family and friends and bring a piece of coal for good luck. In Spain, people wait for the clock to ring at midnight and eat 12 grapes—one for each chime!",
        zh: "两天后就是元旦了，世界各地的人怎么庆祝新年呢？在中国，我们和家人朋友一起放松玩乐，祈愿新年顺利。在美国，人们除夕看烟花、元旦看美式橄榄球赛。在苏格兰，人们走亲访友时会带一块煤象征好运。在西班牙，人们等午夜钟声敲响，每响一声吃一颗葡萄，一共吃 12 颗！",
        questions: [
          { q: "What do people in Scotland bring for good luck on New Year's Day?", options: ["12 grapes", "A piece of coal", "Mooncakes"], answer: 1 },
          { q: "What do people in Spain do at midnight on New Year's Eve?", options: ["Eat 12 grapes", "Watch a lion dance", "Put up a Christmas tree"], answer: 0 }
        ]
      }
    },

    // ==================== Unit 8 ====================
    {
      id: "sz26_u8",
      number: "Unit 8",
      title: "How music makes us feel",
      zhTitle: "音乐、情绪与想象力",
      emoji: "🎵",
      patternId: "smile",
      color: "#8B5CF6",
      colorLight: "#F5F3FF",
      focusPatterns: [
        { pre: "How does it make you feel? → Slow music may make us feel", key: "relaxed", post: ", and fast music may make us feel excited." },
        { pre: "Music can help us", key: "imagine things", post: ". With fast music, we may imagine an animal running." }
      ],
      trap: {
        wrong: "Fast music makes me feel exciting.",
        right: "Fast music makes me feel excited.",
        why: "形容“人感到兴奋/放松”用 -ed（excited / relaxed）；形容“音乐令人兴奋”才用 -ing（exciting）！"
      },
      project: "🧩 课本分享：选一首你今天想听的音乐，说说它让你产生怎样的感受与想象！",
      words: [
        { word: "fast", highlight: "a", chunks: "f · a · st", ipa: "/fɑːst/", pos: "adj.", zh: "快的", emoji: "⚡", keyWord: true, formula: "⚡ fast music = 快节奏音乐", example: "Fast music may make us feel excited.", exampleZh: "快音乐可能会让我们感到兴奋。", tip: "反义词是 slow。" },
        { word: "slow", highlight: "ow", chunks: "sl · ow", ipa: "/sləʊ/", pos: "adj.", zh: "慢的", emoji: "🐢", keyWord: true, formula: "🐢 slow music = 舒缓的慢音乐", example: "Zhang Liang listens to slow music at night.", exampleZh: "张亮晚上听慢音乐。", tip: "ow 发 /əʊ/。" },
        { word: "excited", highlight: "ed", chunks: "ex · ci · ted", ipa: "/ɪkˈsaɪtɪd/", pos: "adj.", zh: "兴奋的", emoji: "🤩", keyWord: true, formula: "🤩 feel excited = 感到兴奋（形容人）", example: "Fast music may make us feel excited.", exampleZh: "快音乐可能会让我们感到兴奋。", tip: "修饰人用 -ed。" },
        { word: "unhappy", highlight: "un", chunks: "un · hap · py", ipa: "/ʌnˈhæpi/", pos: "adj.", zh: "不开心的", emoji: "😔", keyWord: true, formula: "😔 un-(否定前缀) + happy = 不开心", example: "The same music can make one person feel happy and another unhappy.", exampleZh: "同一首音乐可能让一个人开心，让另一个人不开心。", tip: "un- 表示“不”。" },
        { word: "feel", highlight: "ee", chunks: "f · ee · l", ipa: "/fiːl/", pos: "v.", zh: "觉得；感到", emoji: "💓", keyWord: true, formula: "💓 make sb feel + 形容词", example: "How does this flute music make you feel?", exampleZh: "这段长笛音乐让你感觉如何？", tip: "ee 发长音 /iː/。" },
        { word: "feeling", highlight: "ing", chunks: "fee · ling", ipa: "/ˈfiːlɪŋ/", pos: "n.", zh: "感情；情绪", emoji: "🎭", keyWord: true, formula: "🎭 different feelings = 不同的情绪感受", example: "Different music makes us have different feelings.", exampleZh: "不同的音乐带给我们不同的感受。", tip: "可数名词，常加 s。" },
        { word: "relaxed", highlight: "ed", chunks: "re · laxed", ipa: "/rɪˈlækst/", pos: "adj.", zh: "放松的", emoji: "😌", keyWord: true, formula: "😌 feel relaxed = 感到放松", example: "Slow music may make us feel relaxed.", exampleZh: "慢音乐可能会让我们感到放松。", tip: "ed 在 x 后发 /t/。" },
        { word: "person", highlight: "er", chunks: "per · son", ipa: "/ˈpɜːsn/", pos: "n.", zh: "人", emoji: "🧑", keyWord: true, formula: "🧑 one person ... and another ...", example: "The same music can make one person feel happy and another unhappy.", exampleZh: "同一首音乐可以让一个人开心、另一个人不开心。", tip: "单数人用 person，复数常用 people。" },
        { word: "imagination", highlight: "tion", chunks: "i · ma · gi · na · tion", ipa: "/ɪˌmædʒɪˈneɪʃn/", pos: "n.", zh: "想象；想象力", emoji: "🌈", keyWord: true, formula: "🌈 Music and imagination = 音乐与想象力", example: "Music is great for our imagination.", exampleZh: "音乐非常有助于我们的想象力。", tip: "名词后缀 -tion。" },
        { word: "imagine", highlight: "gi", chunks: "i · ma · gine", ipa: "/ɪˈmædʒɪn/", pos: "v.", zh: "想象", emoji: "💭", keyWord: true, formula: "💭 imagine an animal running = 想象一只动物在奔跑", example: "With fast music, we may imagine an animal running.", exampleZh: "听着快音乐，我们可能会想象一只动物在奔跑。", tip: "动词 imagine → 名词 imagination。" },
        { word: "all over the world", highlight: "or", chunks: "all · o · ver · the · world", ipa: "/ɔːl ˈəʊvə ðə wɜːld/", pos: "phr.", zh: "世界各地", emoji: "🌎", keyWord: true, formula: "🌎 all over the world = around the world", example: "People all over the world enjoy music.", exampleZh: "世界各地的人们都喜爱音乐。", tip: "world 中 or 发 /ɜː/。" }
      ],
      phrases: [
        { en: "all over the world / around the world", zh: "世界各地", highlight: "world", example: "People around the world enjoy music." },
        { en: "make us feel relaxed / excited", zh: "让我们感到放松 / 兴奋", highlight: "feel", example: "Slow music may make us feel relaxed, and fast music may make us feel excited." },
        { en: "help us imagine things", zh: "帮助我们想象事物", highlight: "imagine", example: "Music can help us imagine things." },
        { en: "sound like birds or rain", zh: "听起来像鸟鸣或雨声", highlight: "sound like", example: "The fast notes sound like birds or rain." },
        { en: "enjoy the music", zh: "享受音乐", highlight: "enjoy", example: "You work hard and play well, but don't forget to enjoy the music." }
      ],
      keySentences: [
        { en: "Different music makes us have different feelings.", zh: "不同的音乐让我们产生不同的感受。", point: "make sb do sth" },
        { en: "Slow music may make us feel relaxed, and fast music may make us feel excited.", zh: "慢音乐可能让我们感到放松，快音乐可能让我们感到兴奋。", point: "may 表示推测 + -ed 情绪形容词" },
        { en: "With fast music, we may imagine an animal running. With slow music, we may imagine an animal sleeping.", zh: "伴着快音乐，我们可能想象动物在奔跑；伴着慢音乐，我们可能想象动物在睡觉。", point: "imagine sb/sth doing" }
      ],
      dialogue: [
        { speaker: "Mr White", avatar: "👨‍🏫", en: "Eric is sick. You're going to play his part tonight.", zh: "埃里克生病了，今晚由你来演奏他的部分。" },
        { speaker: "Lisa", avatar: "👧", en: "Eric is so good. I can't play like Eric.", zh: "埃里克吹得太好了，我吹不出他那样。" },
        { speaker: "Mr White", avatar: "👨‍🏫", en: "Eric plays well, and so do you. Listen to this recording on my computer.", zh: "埃里克吹得好，你也是。听听我电脑里这段录音。" },
        { speaker: "Lisa", avatar: "👧", en: "The fast notes sound like birds or rain. That's beautiful. I'll play like that one day!", zh: "那些快速音符听起来像鸟鸣或雨声，太美了！总有一天我也要吹成那样！" },
        { speaker: "Mr White", avatar: "👨‍🏫", en: "Lisa, that's you playing! You work hard and play well, but don't forget to enjoy the music. You're a great musician.", zh: "丽莎，那就是你在吹呀！你很努力也吹得很好，但别忘了享受音乐，你是很棒的音乐家。" }
      ],
      sentences: [
        { en: "Slow music may make us feel relaxed.", zh: "慢音乐可能让我们感到放松。", words: ["Slow", "music", "may", "make", "us", "feel", "relaxed."] },
        { en: "Music can help us imagine things.", zh: "音乐可以帮助我们想象事物。", words: ["Music", "can", "help", "us", "imagine", "things."] },
        { en: "The fast notes sound like birds or rain.", zh: "快速音符听起来像鸟鸣或雨声。", words: ["The", "fast", "notes", "sound", "like", "birds", "or", "rain."] }
      ],
      reading: {
        title: "📖 Explore & Extend 课文：How music makes us feel & Lisa's flute",
        text: "People around the world enjoy music. Different music makes us have different feelings: slow music may make us feel relaxed, and fast music may make us feel excited. Music can also help us imagine an animal running or sleeping. In 'Lisa's flute', Lisa is worried before the big concert because Eric is sick and she has to play his part. Mr White plays a recording where the fast notes sound like birds or rain. Lisa loves it—and is surprised to learn it is her own playing! Mr White reminds her: 'Don't forget to enjoy the music. You're a great musician.'",
        zh: "世界各地的人们都喜爱音乐。不同的音乐带给我们不同的感受：慢音乐令人放松，快音乐令人兴奋，音乐还能激发我们想象动物奔跑或沉睡。在《丽莎的长笛》故事里，埃里克生病了，丽莎要顶替他登台演出，非常紧张。怀特老师播放了一段如鸟鸣雨声般动听的录音，丽莎赞叹不已，没想到那正是她自己吹的！怀特老师鼓励她：“别忘了享受音乐，你是一位很棒的音乐家。”",
        questions: [
          { q: "What may we imagine with slow music?", options: ["An animal sleeping", "An animal running", "A high-speed train"], answer: 0 },
          { q: "Who was actually playing the flute in Mr White's computer recording?", options: ["Eric", "Mr White", "Lisa"], answer: 2 }
        ]
      }
    },

    // ==================== Bonus Unit: Perler Beads ====================
    {
      id: "sz26_bonus_beads",
      number: "Bonus",
      title: "Perler Bead Workshop",
      zhTitle: "拼豆英语小词典（彩蛋关）",
      emoji: "🌈",
      patternId: "rainbow",
      color: "#EC4899",
      colorLight: "#FDF2F8",
      focusPatterns: [
        { pre: "First, put the beads on the", key: "pegboard", post: " with tweezers." },
        { pre: "Then, iron them so they", key: "melt together into a keychain", post: "!" }
      ],
      trap: {
        wrong: "a tweezer",
        right: "a pair of tweezers",
        why: "tweezers（镊子）像 scissors（剪刀）一样成双成对，必须用复数形式！"
      },
      project: "🧩 彩蛋任务：去全屏拼豆工坊创作一枚原创 12×12 像素挂件，并用英语介绍制作步骤！",
      words: [
        { word: "bead", highlight: "ea", chunks: "b · ea · d", ipa: "/biːd/", pos: "n.", zh: "珠子；拼豆", emoji: "🫧", keyWord: true, formula: "🫧 Perler beads = 拼豆", example: "Put a red bead on the pegboard.", exampleZh: "放一颗红拼豆到钉板上。", tip: "ea 发长音 /iː/。" },
        { word: "pegboard", highlight: "board", chunks: "peg · board", ipa: "/ˈpeɡbɔːd/", pos: "n.", zh: "拼豆钉板", emoji: "🎛️", keyWord: true, formula: "🎛️ peg(钉子) + board(板)", example: "First, choose a square pegboard.", exampleZh: "首先选一块方形钉板。", tip: "合成词非常好记。" },
        { word: "tweezers", highlight: "ee", chunks: "twee · zers", ipa: "/ˈtwiːzəz/", pos: "n.", zh: "镊子", emoji: "🥢", keyWord: true, formula: "🥢 a pair of tweezers = 一把镊子", example: "Pick up the tiny bead with a pair of tweezers.", exampleZh: "用镊子夹起小小的拼豆。", tip: "总是用复数！" },
        { word: "pattern", highlight: "tt", chunks: "pat · tern", ipa: "/ˈpætn/", pos: "n.", zh: "图纸；图案", emoji: "📐", keyWord: true, formula: "📐 follow the pattern = 照着图纸拼", example: "Follow the pattern step by step.", exampleZh: "一步步照着图纸拼。", tip: "双写 t。" },
        { word: "iron", highlight: "ir", chunks: "i · ron", ipa: "/ˈaɪən/", pos: "v./n.", zh: "熨烫；熨斗", emoji: "🔥", keyWord: true, formula: "🔥 ask parents to iron them = 请爸妈帮忙熨烫", example: "My mum helps me iron the beads.", exampleZh: "妈妈帮我熨烫拼豆。", tip: "字母 r 在英音里不发音。" },
        { word: "keychain", highlight: "ai", chunks: "key · chain", ipa: "/ˈkiːtʃeɪn/", pos: "n.", zh: "钥匙扣；挂件", emoji: "🔑", keyWord: true, formula: "🔑 key(钥匙) + chain(链条) = 挂件", example: "My rainbow beads turn into a cool keychain!", exampleZh: "我的彩虹拼豆变成了一个酷炫挂件！", tip: "ai 发 /eɪ/。" }
      ],
      phrases: [
        { en: "a pair of tweezers", zh: "一把镊子", highlight: "tweezers", example: "Pick up the tiny bead with a pair of tweezers." },
        { en: "follow the pattern", zh: "跟着图纸拼", highlight: "pattern", example: "Follow the pattern step by step." },
        { en: "melt together", zh: "融化粘在一起", highlight: "melt", example: "The beads melt together under the hot iron." },
        { en: "turn into a keychain", zh: "变成一个挂件", highlight: "keychain", example: "My rainbow beads turn into a cool keychain!" }
      ],
      keySentences: [
        { en: "First, choose a pattern and put the beads on the pegboard.", zh: "首先，选一张图纸，把豆子一颗颗放到钉板上。", point: "First... Then... 步骤表达" },
        { en: "Then, cover them with ironing paper and ask parents to iron them.", zh: "然后盖上烘焙纸，请爸爸妈妈帮忙熨烫。", point: "安全用熨斗表达" }
      ],
      dialogue: [
        { speaker: "Lily", avatar: "👧", en: "Look at my 3D Perler bead keychain! First, I follow the pattern on the pegboard.", zh: "看我的 3D 拼豆挂件！首先我照着图纸在钉板上拼。" },
        { speaker: "Mum", avatar: "👩", en: "Let me help you iron it with ironing paper so the beads melt together!", zh: "我来帮你垫上烘焙纸熨烫，让豆子融化粘在一起！" }
      ],
      sentences: [
        { en: "Follow the pattern step by step.", zh: "一步一步照着图纸拼。", words: ["Follow", "the", "pattern", "step", "by", "step."] },
        { en: "My rainbow beads turn into a cool keychain!", zh: "我的彩虹拼豆变成了一个酷炫挂件！", words: ["My", "rainbow", "beads", "turn", "into", "a", "cool", "keychain!"] }
      ],
      reading: {
        title: "📖 My Little Bead Workshop",
        text: "Making Perler beads is a super fun hobby! First, I choose a colourful pattern like a red lantern or a cute bunny. Next, I use a pair of tweezers to put each bead on the pegboard. Finally, my mum helps me iron the beads so they melt together into a shiny 3D keychain!",
        zh: "做拼豆是一个超级有趣的爱好！首先，我选一张彩色图纸，比如红灯笼或奶油兔。接着，我用镊子把每颗豆子放到钉板上。最后，妈妈帮我把豆子熨烫融合在一起，变成一枚闪亮的 3D 挂件！",
        questions: [
          { q: "What tool do we use to pick up small beads?", options: ["A pair of tweezers", "A spoon", "A ruler"], answer: 0 },
          { q: "Who helps iron the hot beads?", options: ["A cat", "Mum / Parents", "Nobody"], answer: 1 }
        ]
      }
    }
  ]
};
