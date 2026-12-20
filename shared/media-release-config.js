/* MeHeartMe | Scheduled media: America/New_York.
   Starts inclusive, ends exclusive at midnight Eastern. No countdown or color changes.
   A public GitHub configuration is visible to anyone. Never put private or confidential
   video links here; use YouTube's own scheduled publication for unreleased videos. */
window.MeHeartMeMediaSchedule = {
  timezone: "America/New_York",
  previews: [
    {
      id: "christmas-preview",
      enabled: true,
      annual: { fromYear: 2026, throughYear: 2027, start: "12-19", end: "12-25" }
    }
  ],
  // Add ONLY approved releases. Each item must have a unique id, enabled: true,
  // approved title, kind ("video" or "playlist"), exact YouTube ID and releaseOn.
  // omit hideOn to leave an episode available indefinitely (archive);
  // set hideOn to the first date it should no longer appear.
  // Example structure (placeholders, never publish them):
  // { id: "episode-unique-id", enabled: false, title: "Episode title",
  //   series: "Twin Adventures", kind: "video", youtubeId: "",
  //   releaseOn: "2027-02-14", hideOn: "" }
  watch: []
};
