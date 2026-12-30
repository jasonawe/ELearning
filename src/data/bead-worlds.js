// 3D 拼豆探索小镇场景配置（可扩展至全部 8 个单元）
export const BEAD_WORLD_SCENES = {
  sz26_u1: {
    id: "sz26_u1",
    unitId: "sz26_u1",
    number: "Unit 1",
    title: "Sunny Weekend Park",
    zhTitle: "周末阳光拼豆公园",
    emoji: "🪁",
    skyTop: "#E8F2FA",
    skyBottom: "#FBF3EE",
    fogColor: "#F2EFEA",
    gridSize: 22,
    spawn: { x: 0, z: 7 },
    collectibles: [
      {
        id: "go jogging",
        word: "go jogging",
        zh: "去慢跑",
        emoji: "🏃",
        ipa: "/ɡəʊ ˈdʒɒɡɪŋ/",
        example: "I'm going to go jogging early on Sunday.",
        color: "#E398AD",
        pos: { x: -5.5, z: 4.5 }
      },
      {
        id: "warm up",
        word: "warm up",
        zh: "热身",
        emoji: "🤸",
        ipa: "/wɔːm ʌp/",
        example: "Always warm up before you go jogging.",
        color: "#E6B87A",
        pos: { x: -6.5, z: -0.5 }
      },
      {
        id: "have a picnic",
        word: "have a picnic",
        zh: "野餐",
        emoji: "🧺",
        ipa: "/hæv ə ˈpɪknɪk/",
        example: "Let's have a picnic on Sunday afternoon.",
        color: "#D98A9E",
        pos: { x: -1.5, z: -4.8 }
      },
      {
        id: "play with friends",
        word: "play with friends",
        zh: "和朋友一起玩",
        emoji: "🤝",
        ipa: "/pleɪ wɪð frendz/",
        example: "I'm going to play with friends in the park.",
        color: "#A492CC",
        pos: { x: 2.2, z: -5.2 }
      },
      {
        id: "go fishing",
        word: "go fishing",
        zh: "去钓鱼",
        emoji: "🎣",
        ipa: "/ɡəʊ ˈfɪʃɪŋ/",
        example: "Dad and I are going to go fishing this weekend.",
        color: "#7BA5CC",
        pos: { x: 7.4, z: -0.2 }
      },
      {
        id: "do chores",
        word: "do chores",
        zh: "做家务",
        emoji: "🧹",
        ipa: "/duː tʃɔːz/",
        example: "Today is a busy day! We're all going to do chores.",
        color: "#79B89D",
        pos: { x: -2.4, z: -6.8 }
      },
      {
        id: "robot",
        word: "robot",
        zh: "机器人",
        emoji: "🤖",
        ipa: "/ˈrəʊbɒt/",
        example: "The robot can help us sweep the floor.",
        color: "#89B0C4",
        pos: { x: -7.5, z: -5.5 }
      },
      {
        id: "watch TV",
        word: "watch TV",
        zh: "看电视",
        emoji: "📺",
        ipa: "/wɒtʃ ˌtiːˈviː/",
        example: "We can watch TV after we finish our chores.",
        color: "#C7A0B8",
        pos: { x: 5.5, z: -5.8 }
      }
    ],
    npcs: [
      {
        id: "mochi",
        name: "糯米兔 Mochi",
        role: "公园小向导",
        avatar: "🐰",
        bodyColor: "#F6E7EE",
        accentColor: "#D98FA6",
        pos: { x: 1.8, z: 4.5 },
        steps: [
          {
            npcEn: "Hi! Welcome to Sunny Weekend Park! What are you going to do this weekend?",
            npcZh: "嗨！欢迎来到周末阳光拼豆公园！你这周末打算做什么呀？",
            choices: [
              {
                en: "I'm going to go jogging and have a picnic!",
                zh: "我打算去慢跑，还要去野餐！",
                correct: true,
                replyEn: "Wonderful! Remember to use 'be going to + verb'! Let's explore the park!",
                replyZh: "太棒啦！记住 be going to 后面接动词原形哦，快去公园探索吧！"
              },
              {
                en: "I'm going to doing chores.",
                zh: "（语法陷阱）be going to 后面加了 -ing",
                correct: false,
                replyEn: "Oops! After 'going to', we use the base verb: 'do chores', not 'doing chores'! Try again!",
                replyZh: "哎呀掉进易错陷阱啦！be going to 后面必须接动词原形 do chores，再选一次试试～"
              }
            ]
          },
          {
            npcEn: "Do you have any plans for Sunday afternoon?",
            npcZh: "你周日下午有什么计划吗？",
            choices: [
              {
                en: "Yes! I'm going to play with friends after I finish my chores.",
                zh: "有呀！做完家务后我要和朋友们一起玩。",
                correct: true,
                replyEn: "That sounds like a busy and happy weekend! Here are some Perler beads for you!",
                replyZh: "听起来是充实又快乐的周末！奖励你学习拼豆！"
              },
              {
                en: "No, I have some plans.",
                zh: "（小陷阱）否定句里通常不用 some",
                correct: false,
                replyEn: "Careful! In negative sentences and questions, we usually use 'any' instead of 'some'!",
                replyZh: "小心哦！疑问句和否定句里常用 any 代替 some，再选一句吧～"
              }
            ]
          }
        ]
      },
      {
        id: "xiaoyue",
        name: "小月 Xiaoyue",
        role: "拼豆小屋园丁",
        avatar: "👧",
        bodyColor: "#E8B7C7",
        accentColor: "#78B296",
        pos: { x: -4.2, z: -4.0 },
        steps: [
          {
            npcEn: "Today is a busy day! I'm going to water the plants. When does a plant need water?",
            npcZh: "今天好忙呀！我要给植物浇水。植物什么时候需要浇水呢？",
            choices: [
              {
                en: "You must feel the soil. If it feels dry, it needs water!",
                zh: "你必须摸一摸泥土，如果摸起来干，就需要浇水！",
                correct: true,
                replyEn: "Spot on! You remembered Dad's tip from Unit 1!",
                replyZh: "答得太准啦！你牢牢记住了 Unit 1 课本里爸爸教的小妙招！"
              },
              {
                en: "Water it every five minutes!",
                zh: "每五分钟就浇一次水！",
                correct: false,
                replyEn: "Haha, that's too much water! Hint: check the soil first!",
                replyZh: "哈哈那样水太多啦！提示：先摸一摸泥土干不干哦～"
              }
            ]
          },
          {
            npcEn: "Why is Mum using a newspaper to clean the windows?",
            npcZh: "妈妈为什么用报纸来擦窗户呢？",
            choices: [
              {
                en: "Because it makes the window shiny and clean!",
                zh: "因为它能让窗户变得又亮又干净！",
                correct: true,
                replyEn: "Yes! Shiny and clean! You are a Unit 1 master!",
                replyZh: "没错！shiny and clean 又亮又干净，你真是 Unit 1 小达人！"
              },
              {
                en: "Because she wants to read the news.",
                zh: "因为她想看新闻。",
                correct: false,
                replyEn: "Not quite! Think about how the window looks after using a newspaper!",
                replyZh: "不太对哦～想想用报纸擦完后窗户会变成什么样？"
              }
            ]
          }
        ]
      },
      {
        id: "xiaoliang",
        name: "小亮 Xiaoliang",
        role: "湖边垂钓小将",
        avatar: "👦",
        bodyColor: "#94B7D6",
        accentColor: "#E0AF6F",
        pos: { x: 4.8, z: 2.2 },
        steps: [
          {
            npcEn: "Hey! I'm going to go jogging first, then go fishing by the pond. What should I do before jogging?",
            npcZh: "嘿！我打算先去慢跑，再去池塘边钓鱼。慢跑前我应该先做什么？",
            choices: [
              {
                en: "You should warm up before you go jogging!",
                zh: "慢跑前一定要先热身（warm up）！",
                correct: true,
                replyEn: "Great advice! Warming up keeps us safe and energetic!",
                replyZh: "好建议！先热身才不容易受伤，元气满满！"
              },
              {
                en: "You should watch TV for three hours.",
                zh: "先看三个小时电视。",
                correct: false,
                replyEn: "Haha, we can watch TV after chores and exercise! What helps our body get ready?",
                replyZh: "哈哈，电视要等做完家务和运动再看！运动前让身体热起来叫什么？"
              }
            ]
          }
        ]
      }
    ]
  }
};

export function getBeadWorldScene(sceneId = "sz26_u1") {
  return BEAD_WORLD_SCENES[sceneId] || BEAD_WORLD_SCENES.sz26_u1;
}
