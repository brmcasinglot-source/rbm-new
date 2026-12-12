export const CONFERENCE_TIME_MIN = "07:00";
export const CONFERENCE_TIME_MAX = "17:00";

export function isValidConferenceTime(time) {
  if (!/^\d{2}:\d{2}$/.test(time || "")) return false;
  const [hour, minute] = time.split(":").map(Number);
  return hour >= 7 && hour <= 17 && minute >= 0 && minute <= 59 &&
    (hour < 17 || minute === 0);
}
