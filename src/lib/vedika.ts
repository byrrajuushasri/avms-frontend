/**
 * Parichaya Vedika (matrimony meet) number and date.
 *
 * The meet is held on the FIRST SUNDAY of every month. The 144th meet was on
 * Sunday 01-11-2026; each later month's first Sunday adds one (145th on
 * 06-12-2026, 146th on 03-01-2027, ...). The site shows the latest meet held
 * (on or before today, India time).
 */
const BASE_NUMBER = 144;
const BASE_YEAR = 2026;
const BASE_MONTH = 10; // November (0 = January)

/** Telugu month names (Unicode CLDR, te-IN). */
const TE_MONTHS = [
  "జనవరి",
  "ఫిబ్రవరి",
  "మార్చి",
  "ఏప్రిల్",
  "మే",
  "జూన్",
  "జులై",
  "ఆగస్టు",
  "సెప్టెంబర్",
  "అక్టోబర్",
  "నవంబర్",
  "డిసెంబర్",
];

export interface Vedika {
  number: number;
  year: number;
  /** 0 = January */
  month: number;
  day: number;
}

/** Day of month (1–7) of the first Sunday. */
export function firstSunday(year: number, month: number): number {
  const weekday = new Date(Date.UTC(year, month, 1)).getUTCDay(); // 0 = Sunday
  return 1 + ((7 - weekday) % 7);
}

/** Today's date in India (Asia/Kolkata). */
function todayInIndia(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: get("year"), month: get("month") - 1, day: get("day") };
}

/** The latest meet held on or before `now` (never earlier than the 144th). */
export function latestVedika(now: Date = new Date()): Vedika {
  const today = todayInIndia(now);
  let { year, month } = today;
  if (today.day < firstSunday(year, month)) {
    month -= 1;
    if (month < 0) {
      month = 11;
      year -= 1;
    }
  }
  const monthsSinceBase = year * 12 + month - (BASE_YEAR * 12 + BASE_MONTH);
  if (monthsSinceBase < 0) {
    return { number: BASE_NUMBER, year: BASE_YEAR, month: BASE_MONTH, day: firstSunday(BASE_YEAR, BASE_MONTH) };
  }
  return { number: BASE_NUMBER + monthsSinceBase, year, month, day: firstSunday(year, month) };
}

const pad = (value: number) => String(value).padStart(2, "0");

/** 06-12-2026 */
export const formatDate = (v: Vedika) => `${pad(v.day)}-${pad(v.month + 1)}-${v.year}`;
/** 6-12-2026 */
export const formatDateShort = (v: Vedika) => `${v.day}-${v.month + 1}-${v.year}`;
/** 06 డిసెంబర్ 2026 */
export const formatDateTelugu = (v: Vedika) => `${pad(v.day)} ${TE_MONTHS[v.month]} ${v.year}`;

export type VedikaPart = "number" | "date" | "dateShort" | "dateTelugu";

export function formatVedika(v: Vedika, part: VedikaPart): string {
  switch (part) {
    case "number":
      return String(v.number);
    case "date":
      return formatDate(v);
    case "dateShort":
      return formatDateShort(v);
    case "dateTelugu":
      return formatDateTelugu(v);
  }
}

/**
 * Inline script (runs before first paint) that puts today's value into the
 * element with the given id: same rules as latestVedika(), in plain ES5.
 */
export function vedikaInlineScript(id: string, part: VedikaPart): string {
  return `(function(){try{var el=document.getElementById(${JSON.stringify(id)});if(!el)return;var p=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Kolkata",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());function g(t){for(var i=0;i<p.length;i++)if(p[i].type===t)return +p[i].value}function fs(y,m){var w=new Date(Date.UTC(y,m,1)).getUTCDay();return 1+((7-w)%7)}function pd(x){return(x<10?"0":"")+x}var y=g("year"),m=g("month")-1,d=g("day");if(d<fs(y,m)){m--;if(m<0){m=11;y--}}var k=y*12+m-(${BASE_YEAR}*12+${BASE_MONTH});if(k<0){k=0;y=${BASE_YEAR};m=${BASE_MONTH}}var day=fs(y,m),M=${JSON.stringify(TE_MONTHS)};var out={number:String(${BASE_NUMBER}+k),date:pd(day)+"-"+pd(m+1)+"-"+y,dateShort:day+"-"+(m+1)+"-"+y,dateTelugu:pd(day)+" "+M[m]+" "+y}[${JSON.stringify(part)}];if(out)el.textContent=out}catch(e){}})()`;
}
