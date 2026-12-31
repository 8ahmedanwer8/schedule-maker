import { CalendarEvent } from "../hooks/useGenerateSchedule";

const pad = (n: number) => String(n).padStart(2, "0");

function formatLocalDateTime(date: Date): string {
  return (
    `${date.getFullYear()}` +
    `${pad(date.getMonth() + 1)}` +
    `${pad(date.getDate())}` +
    `T${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  );
}

function formatUtcStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(
      date.getUTCSeconds()
    )}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/**
 * Generates an RFC 5545 .ics string for the given weekly schedule.
 * Events repeat weekly for 16 weeks (a standard university semester).
 */
export function buildScheduleIcs(
  events: CalendarEvent[],
  weeksCount = 16
): string {
  const nowStamp = formatUtcStamp(new Date());
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Classnap//Weekly Schedule Maker//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Classnap Schedule",
  ];

  events.forEach((ev, idx) => {
    const dayCode = BYDAY[ev.start.getDay()] ?? "MO";
    const descParts: string[] = [];
    if (ev.instructors?.length) {
      descParts.push(`Instructor: ${ev.instructors.join(", ")}`);
    }
    descParts.push("Created with classnap.com");

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:classnap-${ev.id || idx}@classnap.com`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART:${formatLocalDateTime(ev.start)}`);
    lines.push(`DTEND:${formatLocalDateTime(ev.end)}`);
    lines.push(`RRULE:FREQ=WEEKLY;COUNT=${weeksCount};BYDAY=${dayCode}`);
    lines.push(`SUMMARY:${escapeIcsText(ev.title || "Untitled Class")}`);
    if (ev.location) {
      lines.push(`LOCATION:${escapeIcsText(ev.location)}`);
    }
    lines.push(`DESCRIPTION:${escapeIcsText(descParts.join("\n"))}`);
    lines.push("END:VEVENT");
  });

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadScheduleIcs(events: CalendarEvent[]): void {
  if (!events.length) return;
  const icsContent = buildScheduleIcs(events);
  const blob = new Blob([icsContent], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "classnap-schedule.ics";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
