/* MeHeartMe | Recurring announcement calendar (America/New_York)
   Actual event dates, announcement deadlines, and visual palettes are independent.
   Each event remains current through its entire local calendar day.
   No events, videos, locations, or products are published by this script. */
(function () {
  "use strict";
  const zone = "America/New_York";
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
  });
  const pad = n => String(n).padStart(2, "0");
  const key = (y, m, d) => String(y).padStart(4, "0") + "-" + pad(m) + "-" + pad(d);
  function utcDate(k) {
    const [y,m,d] = k.split("-").map(Number);
    return new Date(Date.UTC(y,m-1,d));
  }
  function addDays(k, n) {
    const date = utcDate(k);
    date.setUTCDate(date.getUTCDate() + n);
    return key(date.getUTCFullYear(), date.getUTCMonth()+1, date.getUTCDate());
  }
  function parts(ms) {
    const result = {};
    for (const p of fmt.formatToParts(new Date(ms))) result[p.type] = p.value;
    return result;
  }
  function easternDate(ms) {
    const p = parts(ms);
    return p.year+"-"+p.month+"-"+p.day;
  }
  // Resolve midnight using the actual timezone offset, not the device timezone
  // or a fixed 24-hour assumption across daylight saving changes.
  function easternMidnight(k) {
    const nominal = utcDate(k).getTime();
    let trial = nominal;
    for (let i=0; i<4; i++) {
      const p = parts(trial);
      const represented = Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute,+p.second);
      const next = trial + (nominal-represented);
      if (next === trial) {
        if (easternDate(trial) === k && p.hour === "00" && p.minute === "00" && p.second === "00") return trial;
        break;
      }
      trial = next;
    }
    throw new Error("Unable to resolve Eastern midnight: "+k);
  }
  // Gregorian Western Easter, Meeus/Jones/Butcher computus.
  function easter(year) {
    const a=year%19, b=Math.floor(year/100), c=year%100,
      d=Math.floor(b/4), e=b%4, f=Math.floor((b+8)/25),
      g=Math.floor((b-f+1)/3), h=(19*a+b-d-g+15)%30,
      i=Math.floor(c/4), k=c%4, l=(32+2*e+2*i-h-k)%7,
      m=Math.floor((a+11*h+22*l)/451), x=h+l-7*m+114;
    return key(year,Math.floor(x/31),x%31+1);
  }
  function mothersDay(year) {
    const first = utcDate(key(year,5,1)).getUTCDay();
    return key(year,5,8+((7-first)%7));
  }
  const memo = new Map();
  function yearCalendar(year) {
    if (!Number.isInteger(year) || year<1900 || year>9998) throw new Error("Unsupported calendar year");
    if (memo.has(year)) return memo.get(year);
    const e = easter(year), m = mothersDay(year);
    const list = [
      ["valentine","Valentine’s Day",key(year,2,7),key(year,2,14)],
      ["easter","Easter",addDays(e,-7),e],
      ["mothers-day","Mother’s Day",addDays(m,-7),m],
      ["summer","Summer",key(year,6,22),key(year,6,22)],
      ["back-to-school","Back to School",key(year,7,15),key(year,7,15)],
      ["halloween","Halloween",key(year,10,21),key(year,10,31)],
      ["christmas","Christmas",key(year,12,19),key(year,12,25)]
    ].map(([id,name,announcement,event]) => Object.freeze({
      id, name, year, announcement, event, idYear:year+"-"+id,
      announcementMs:easternMidnight(announcement), endsOn:addDays(event,1)
    }));
    for (let i=0;i<list.length;i++) {
      const current=list[i];
      if (current.announcement>current.event || (i>0 && list[i-1].event>=current.announcement)) {
        throw new Error("Conflicting seasonal announcement calendar");
      }
    }
    const frozen=Object.freeze(list);
    memo.set(year,frozen);
    return frozen;
  }
  function stateAt(ms) {
    if (!Number.isFinite(ms)) throw new Error("Invalid time");
    const today=easternDate(ms), y=Number(today.slice(0,4));
    let event=yearCalendar(y).find(item=>today<item.endsOn);
    if (!event) event=yearCalendar(y+1)[0];
    const phase=ms < event.announcementMs ? "countdown" : "announcement";
    return { phase, event, seconds:phase==="countdown" ? Math.ceil((event.announcementMs-ms)/1000) : null };
  }
  // Mother's Day artwork is independent of the recurring visual color stages.
  // The actual event's end controls the hero change; the selected Summer boundary
  // controls when Game Night returns to the normal seasonal hero.
  function artworkAt(ms, settings) {
    const art=settings && settings.mothersDay;
    if (!art) return {};
    const today=easternDate(ms), year=Number(today.slice(0,4));
    const current=stateAt(ms), mother=yearCalendar(year).find(e=>e.id==="mothers-day");
    const start=year+"-"+art.heroStart;
    const end=art.heroEndsAfterActualEvent ? mother.endsOn : year+"-05-10";
    const summer=year+"-"+art.gameNightEnds;
    return {
      countdownOverlay:current.event.id==="mothers-day" ? art.countdownOverlay : "",
      hero:today>=start && today<end ? art.hero :
           today>=end && today<summer ? art.gameNightHero : ""
    };
  }
  const labelFormat=new Intl.DateTimeFormat("en-US", {
    timeZone:"UTC", weekday:"long", month:"long", day:"numeric", year:"numeric"
  });
  const dateLabel=k=>labelFormat.format(utcDate(k));
  function mount() {
    const container=document.getElementById("countdown-container");
    if (!container) return;
    const cfg=window.MeHeartMeAnnouncementContent;
    if (!cfg || cfg.enabled!==true) return;
    const title=document.getElementById("countdown-title"),
      caption=document.getElementById("announcement-date"),
      numbers=document.getElementById("countdown-numbers"),
      reveal=document.getElementById("announcement-details"),
      fields=["days","hours","minutes","seconds"].map(id=>document.getElementById(id));
    if (!title || !caption || !numbers || !reveal || fields.some(f=>!f)) return;
    function setText(el,value) { if (el.textContent!==value) el.textContent=value; }
    let renderedDay = "";
    function update() {
      try {
        const now = Date.now();
        const day = easternDate(now);
        const {phase,event,seconds}=stateAt(now);
        if (phase==="countdown") {
          const named=cfg.countdownTitles && cfg.countdownTitles[event.idYear];
          setText(title,typeof named==="string" && named.trim() ? named : event.name+" Announcement Countdown");
          setText(caption,"Announcement: "+dateLabel(event.announcement)+" • Event date: "+dateLabel(event.event));
          const vals=[Math.floor(seconds/86400),Math.floor(seconds%86400/3600),
            Math.floor(seconds%3600/60),seconds%60].map(pad);
          fields.forEach((f,i)=>setText(f,vals[i]));
          numbers.hidden=false;
          reveal.hidden=true;
          setText(reveal,"");
        } else {
          const data=cfg.announcements && cfg.announcements[event.idYear];
          const approved=data && data.approved===true && typeof data.details==="string" && data.details.trim();
          setText(title,event.name+" Announcement");
          setText(caption,"Event date: "+dateLabel(event.event));
          setText(reveal,approved ? data.details.trim() : "Event details are coming. Check back for confirmed activities and event format.");
          numbers.hidden=true;
          reveal.hidden=false;
        }
        container.hidden=false;
        // Notify the artwork renderer at the Eastern date boundary even in an open tab.
        if (renderedDay !== day) {
          renderedDay = day;
          if (typeof Event === "function" && typeof document.dispatchEvent === "function") {
            document.dispatchEvent(new Event("meheartme-announcement-day"));
          }
        }
      } catch (error) {
        // Hide rather than leave a misleading old timer if configuration fails.
        container.hidden=true;
      }
    }
    update();
    setInterval(update,1000);
    document.addEventListener("visibilitychange",update);
    window.addEventListener("pageshow",update);
  }
  if (typeof module==="object" && module.exports) {
    module.exports={yearCalendar,stateAt,easternMidnight,easternDate,addDays,artworkAt,mount};
  } else if (typeof document!=="undefined") {
    window.MeHeartMeAnnouncementCalendar = { yearCalendar, stateAt, artworkAt };
    mount();
  }
})();
