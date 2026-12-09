import type { ThemePreset } from "@/lib/theme-tokens";
import type { RadiusOption } from "./types";

export const THEME_PRESETS: readonly ThemePreset[] = [
  // Preschool (>= 4.5:1 primary on white)
  {
    id: "warm_sunshine",
    label: "Warm Sunshine",
    school_type: "preschool",
    tokens: {
      primary: "#9A3412",
      primary_foreground: "#FFFFFF",
      accent: "#0369A1",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },
  {
    id: "playful_meadow",
    label: "Playful Meadow",
    school_type: "preschool",
    tokens: {
      primary: "#15803D",
      primary_foreground: "#FFFFFF",
      accent: "#B45309",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },
  {
    id: "berry_sprout",
    label: "Berry Sprout",
    school_type: "preschool",
    tokens: {
      primary: "#831843",
      primary_foreground: "#FFFFFF",
      accent: "#0F766E",
      accent_foreground: "#FFFFFF",
      radius: "1rem",
      font_heading: "Fredoka",
    },
  },

  // K-12 (>= 4.5:1 primary on white)
  {
    id: "classic_navy",
    label: "Classic Navy",
    school_type: "k12",
    tokens: {
      primary: "#112B4F",
      primary_foreground: "#FFFFFF",
      accent: "#92400E",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  },
  {
    id: "royal_emerald",
    label: "Royal Emerald",
    school_type: "k12",
    tokens: {
      primary: "#065F46",
      primary_foreground: "#FFFFFF",
      accent: "#1E40AF",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  },
  {
    id: "heritage_maroon",
    label: "Heritage Maroon",
    school_type: "k12",
    tokens: {
      primary: "#7F1D1D",
      primary_foreground: "#FFFFFF",
      accent: "#0F766E",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Merriweather",
    },
  },

  // College (>= 4.5:1 primary on white)
  {
    id: "campus_slate",
    label: "Campus Slate",
    school_type: "college",
    tokens: {
      primary: "#0F172A",
      primary_foreground: "#FFFFFF",
      accent: "#0369A1",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Inter",
    },
  },
  {
    id: "academic_indigo",
    label: "Academic Indigo",
    school_type: "college",
    tokens: {
      primary: "#1E3A8A",
      primary_foreground: "#FFFFFF",
      accent: "#047857",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Inter",
    },
  },
  {
    id: "deep_teal",
    label: "Deep Teal",
    school_type: "college",
    tokens: {
      primary: "#134E4A",
      primary_foreground: "#FFFFFF",
      accent: "#9A3412",
      accent_foreground: "#FFFFFF",
      radius: "0.375rem",
      font_heading: "Inter",
    },
  },
];

export const RADIUS_OPTIONS: readonly RadiusOption[] = [
  { label: "Sharp", value: "0.125rem" },
  { label: "Balanced", value: "0.375rem" },
  { label: "Soft", value: "1rem" },
];