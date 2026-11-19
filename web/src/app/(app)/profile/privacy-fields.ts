/** The "what friends see" flags shown on the profile page. Column names in user_privacy_settings. */
export const PRIVACY_FIELDS = [
  {
    field: "share_display_name",
    label: "Display name",
    hint: "When hidden, friends see your @username instead (or “A learner” if that is hidden too).",
  },
  {
    field: "share_username",
    label: "Username",
    hint: "When hidden, friends do not see it and nobody can find you by it. Share your invitation code instead.",
  },
  {
    field: "share_streak",
    label: "Study streak",
    hint: "Consecutive days with a completed activity.",
  },
  {
    field: "share_programme_day",
    label: "Programme day",
    hint: "Which of the 180 days you are on.",
  },
  {
    field: "share_target_band",
    label: "Target band",
    hint: "The band you are aiming for (never an estimated band).",
  },
] as const;

export type PrivacyField = (typeof PRIVACY_FIELDS)[number]["field"];
export type PrivacyValues = Record<PrivacyField, boolean>;
