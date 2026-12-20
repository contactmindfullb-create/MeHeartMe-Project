/* MeHeartMe announcement content — separate from the recurring holiday calendar,
   visual theme dates, and media publishing. This public file must not contain
   confidential or unreleased media URLs.
   Add year-specific, founder-approved announcement details only.
   Example: "2027-valentine": { approved: true, details: "Approved event details." }
*/
window.MeHeartMeAnnouncementContent = {
  enabled: true,
  // Founder selected this episode as the February 7, 2027 countdown subject.
  // This title is NOT an approval to publish or promise the episode.
  countdownTitles: {
    "2027-valentine": "Olivia’s Self Care Surprise — Valentine’s Announcement"
  },
  // artwork overrides affect hero images / countdown frames only, never the palette.
  artwork: {
    mothersDay: {
      countdownOverlay: "assets/images/MothersDayoverlay.PNG",
      hero: "assets/images/Mothersday-hero.PNG",
      heroStart: "05-01",
      heroEndsAfterActualEvent: true,
      gameNightHero: "assets/images/Game-night-hero.PNG",
      gameNightEnds: "06-01"
    }
  },
  announcements: {}
};
