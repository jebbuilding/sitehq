/* ================= QUIET HOURS: no pop-ups for the trades in the evening and overnight ================= */
import { S, ownerMode } from "./state.js";
export { quietNow };
/* James (Nov 2026): "The app for trades doesn't allow notifications to pop up after 6pm to 7am". Between 6pm and 7am
   the trades' app keeps its pop-ups to itself – James's "asked you to…" reminders (and what he sends them), the
   planner's reminders and the evening "Tomorrow" brief. Anything that arrives in the quiet hours still waits in the app
   and pops up after 7am. James's own app isn't quiet. The hours can be changed in settings/app (quietFrom, quietTo). */
const quietNow = (d) => {
  if (ownerMode()) return false;
  const s = S.settings || {};
  const from = s.quietFrom != null ? +s.quietFrom : 18,
    to = s.quietTo != null ? +s.quietTo : 7;
  const h = (d || new Date()).getHours();
  return from > to ? h >= from || h < to : h >= from && h < to;
};
