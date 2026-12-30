import { DAILY_GOAL } from "../data/progression.js";
import { store } from "../store/index.js";
import { playSfx } from "../services/audio.js";
import { burstBeadParticles } from "../services/fx-canvas.js";
import { showToast } from "../utils/dom.js";

export function rewardBeads(count, reason, rareBonus = 0, skipDaily = false) {
  const res = store.actions.addBeads(count, rareBonus, skipDaily);
  burstBeadParticles(Math.min(36, 12 + count * 3));
  if (res.dailyJustFinished) {
    playSfx("iron");
    showToast(`🔥 今日 ${DAILY_GOAL} 豆目标达成！连胜 ${res.streakDays} 天！额外送 +5 豆 + ✨1 稀有闪豆 + 🎁1 个拼豆盲盒！`);
  } else if (reason) {
    const rareText = rareBonus > 0 ? ` + ✨${rareBonus}稀有闪豆` : "";
    showToast(`🫧 +${count} 颗拼豆${rareText}！${reason}`);
  }
  return res;
}
