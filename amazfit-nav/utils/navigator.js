// Chạy trên đồng hồ: so vị trí GPS với lộ trình, cho biết ngã rẽ kế tiếp và lúc nào cần rung.
import { decodePolyline, distanceM, projectOnSegment } from "./geo";

export const FAR_ALERT_M = 200;
export const NEAR_ALERT_M = 50;
const OFF_ROUTE_M = 45;
const BACKWARD_M = 80;
const BAD_FIXES = 3;
const ARRIVE_M = 25;
const FOLLOWUP_M = 50;
const WINDOW_BACK_M = 150;
const WINDOW_AHEAD_M = 1000;
// Đường có thể đi qua gần chỗ cũ (quay đầu, làn song song): ưu tiên đoạn nối tiếp vị trí vừa rồi.
const JUMP_FREE_M = 20;
const JUMP_PENALTY = 0.1;
const BACKTRACK_PENALTY = 0.2;

export function createNavigator(route) {
  const points = decodePolyline(route.shape, 5);
  const along = [0];
  for (let i = 1; i < points.length; i++) along[i] = along[i - 1] + distanceM(points[i - 1], points[i]);
  const total = along[along.length - 1];
  const turns = route.turns.map((t) => ({ ...t, m: along[t.at] }));
  let progress = 0;
  let furthest = 0;
  let badFixes = 0;
  const alerted = {};

  function match(pos, from, to) {
    let best = { dist: Infinity, m: 0, score: Infinity };
    for (let i = 1; i < points.length; i++) {
      if (along[i] < from || along[i - 1] > to) continue;
      const { f, dist } = projectOnSegment(pos, points[i - 1], points[i]);
      const m = along[i - 1] + f * (along[i] - along[i - 1]);
      const jump = Math.max(0, Math.abs(m - progress) - JUMP_FREE_M);
      const backtrack = Math.max(0, furthest - m);
      // Đoạn quá xa vị trí thật không được thắng chỉ vì nằm gần tiến độ cũ.
      const score = dist + jump * JUMP_PENALTY + backtrack * BACKTRACK_PENALTY + (dist > OFF_ROUTE_M ? 1e6 : 0);
      if (score < best.score) best = { dist, m, score };
    }
    return best;
  }

  return {
    total,
    update(pos) {
      let hit = match(pos, progress - WINDOW_BACK_M, progress + WINDOW_AHEAD_M);
      if (hit.dist > OFF_ROUTE_M) hit = match(pos, 0, total);

      const lost = hit.dist > OFF_ROUTE_M;
      if (!lost) {
        progress = hit.m;
        furthest = Math.max(furthest, progress);
      }
      const backward = !lost && progress < furthest - BACKWARD_M;
      badFixes = lost || backward ? badFixes + 1 : 0;

      const left = total - progress;
      const index = turns.findIndex((t) => t.m > progress + 5);
      const turn = index >= 0 ? turns[index] : turns[turns.length - 1];
      const toTurn = index >= 0 ? turn.m - progress : left;
      const following = index >= 0 ? turns[index + 1] : null;
      // Hai ngã rẽ sát nhau: báo luôn cái thứ hai vì có thể không kịp rung riêng.
      const then = following && following.m - turn.m < FOLLOWUP_M ? following : null;
      const arrived = !lost && left < ARRIVE_M;

      let alert = null;
      if (!lost && !backward && !arrived && index >= 0) {
        if (toTurn <= NEAR_ALERT_M && !alerted[`${index}n`]) {
          // Đến nơi có báo riêng, không rung hai lần liền.
          alert = turn.icon === "arrive" ? null : "near";
          alerted[`${index}n`] = alerted[`${index}f`] = true;
        } else if (toTurn <= FAR_ALERT_M && !alerted[`${index}f`]) {
          alert = "far";
          alerted[`${index}f`] = true;
        }
      }
      return {
        turn, then, toTurn, left, arrived, alert,
        offRoute: badFixes >= BAD_FIXES,
        secondsLeft: total ? (route.seconds * left) / total : 0,
      };
    },
  };
}
