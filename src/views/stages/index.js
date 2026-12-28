import { renderStageCards } from "./cards.js";
import { renderStagePhrases } from "./phrases.js";
import { initListenStage, renderStageListen } from "./listen.js";
import { initSpellStage, renderStageSpell } from "./spell.js";
import { initTheatreStage, renderStageTheatre } from "./theatre.js";
import { renderStageBead } from "./bead.js";

// 单元关卡注册表：新增关卡只需在此追加一项即可自动接入标签栏与路由
export const STAGES = [
  { id: "cards", icon: "🃏", label: "1. 单词豆豆卡", render: renderStageCards },
  { id: "phrases", icon: "🧩", label: "2. 短语与句型", render: renderStagePhrases },
  { id: "listen", icon: "🎧", label: "3. 听音抓豆豆", init: initListenStage, render: renderStageListen },
  { id: "spell", icon: "🫧", label: "4. 字母拼豆板", init: initSpellStage, render: renderStageSpell },
  { id: "theatre", icon: "🎭", label: "5. 对话与阅读", init: initTheatreStage, render: renderStageTheatre },
  { id: "bead", icon: "🧊", label: "6. 3D拼豆台", isBeadTab: true, render: renderStageBead }
];

export function getStageDef(id) {
  return STAGES.find((s) => s.id === id) || STAGES[0];
}
