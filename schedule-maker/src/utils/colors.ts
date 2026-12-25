export const BRAND = {
  coral: "#F45B69",
  coralHover: "#E14957",
  blush: "#F6E8EA",
  pageBg: "#FAF6F7",
  ink: "#22181C",
  mutedInk: "#5F5257",
  burgundy: "#5A0001",
  crimson: "#F13030",
  border: "#E8DCE0",
} as const;

export type CourseColorOption = {
  id: string;
  name: string;
  bg: string;
  border: string;
  text: string;
};

export const COURSE_COLORS: CourseColorOption[] = [
  {
    id: "coral",
    name: "Coral",
    bg: "#FDE8EA",
    border: "#F45B69",
    text: "#5A0001",
  },
  {
    id: "sky",
    name: "Sky",
    bg: "#E6F3FF",
    border: "#3B82F6",
    text: "#1E3A5F",
  },
  {
    id: "sage",
    name: "Sage",
    bg: "#E6F6EC",
    border: "#22A06B",
    text: "#164E33",
  },
  {
    id: "amber",
    name: "Amber",
    bg: "#FEF3DC",
    border: "#E09100",
    text: "#5C3A00",
  },
  {
    id: "lavender",
    name: "Lavender",
    bg: "#F1EBFE",
    border: "#7C5CFF",
    text: "#35216E",
  },
  {
    id: "teal",
    name: "Teal",
    bg: "#E4F7F6",
    border: "#0D9488",
    text: "#134E4A",
  },
  {
    id: "rose",
    name: "Rose",
    bg: "#FCE7F3",
    border: "#DB2777",
    text: "#6B123B",
  },
  {
    id: "slate",
    name: "Slate",
    bg: "#EDF0F5",
    border: "#64748B",
    text: "#22181C",
  },
];

export function getCourseColorById(id?: string): CourseColorOption {
  if (!id) return COURSE_COLORS[0];
  return COURSE_COLORS.find((c) => c.id === id) ?? COURSE_COLORS[0];
}

// Strip trailing section types like "- Lecture", "- Lab", "- Tutorial"
// so all meetings of the same course automatically share one color.
export function normalizeCourseGroupKey(title: string): string {
  return title
    .trim()
    .toLowerCase()
    .replace(
      /\s*[-–—:(]?\s*(lecture|lec|lab|laboratory|tutorial|tut|seminar|sem|recitation|rec|discussion|disc)\s*\)?\s*$/i,
      ""
    )
    .trim();
}

// Deterministic color assignment by normalized course title so
// lectures + labs of the same course share one color.
export function assignCourseColorId(
  title: string,
  titleToColorMap?: Map<string, string>
): string {
  const key = normalizeCourseGroupKey(title) || title.trim().toLowerCase();
  if (titleToColorMap) {
    const existing = titleToColorMap.get(key);
    if (existing) return existing;
    const nextColor =
      COURSE_COLORS[titleToColorMap.size % COURSE_COLORS.length].id;
    titleToColorMap.set(key, nextColor);
    return nextColor;
  }

  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return COURSE_COLORS[hash % COURSE_COLORS.length].id;
}
