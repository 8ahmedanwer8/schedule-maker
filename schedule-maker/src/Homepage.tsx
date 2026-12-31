import React from "react";
import {
  Box,
  Input,
  VStack,
  Button,
  Textarea,
  FormControl,
  FormLabel,
  Stack,
  useDisclosure,
  HStack,
  chakra,
  Text,
  Select,
  Badge,
  Checkbox,
  SimpleGrid,
  Flex,
} from "@chakra-ui/react";
import moment from "moment";
import withDragAndDrop from "react-big-calendar/lib/addons/dragAndDrop";
import "react-big-calendar/lib/addons/dragAndDrop/styles.css";
import html2canvas from "html2canvas";
import "react-big-calendar/lib/css/react-big-calendar.css";
import type { View } from "react-big-calendar";
import useGenerateSchedule, {
  CalendarEvent,
} from "./hooks/useGenerateSchedule";
import {
  Calendar,
  momentLocalizer,
  DateLocalizer,
  EventPropGetter,
} from "react-big-calendar";

import CommentSection from "./components/CommentSection";
import CampusRunLoader from "./components/CampusRunLoader";
import CustomDialog from "./components/CustomDialog";
import NoticeBanner from "./components/NoticeBanner";
import { useAppToast } from "./components/ToastProvider";
import {
  BRAND,
  COURSE_COLORS,
  assignCourseColorId,
  getCourseColorById,
  normalizeCourseGroupKey,
} from "./utils/colors";
import { downloadScheduleIcs } from "./utils/icsExport";

const TypedCalendar = Calendar<CalendarEvent>;
const localizer: DateLocalizer = momentLocalizer(moment);
const DragAndDropCalendar = withDragAndDrop<CalendarEvent>(TypedCalendar);

const STORAGE_KEY = "classnap_schedule_v1";
const HIDE_ICS_GUIDE_KEY = "classnap_hide_ics_guide_v1";

const DAYS_OF_WEEK = [
  { label: "Sun", full: "Sunday", index: 0 },
  { label: "Mon", full: "Monday", index: 1 },
  { label: "Tue", full: "Tuesday", index: 2 },
  { label: "Wed", full: "Wednesday", index: 3 },
  { label: "Thu", full: "Thursday", index: 4 },
  { label: "Fri", full: "Friday", index: 5 },
  { label: "Sat", full: "Saturday", index: 6 },
] as const;

const dayIndex: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

const indexToDayName = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const formats = {
  dayFormat: (date: Date) => moment(date).format("dddd"),
};

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

function startOfThisWeekSunday(): Date {
  const d = new Date();
  const sunday = new Date(d);
  sunday.setDate(d.getDate() - d.getDay());
  sunday.setHours(0, 0, 0, 0);
  return sunday;
}

function makeDateInWeek(dayName: string, hhmm: string): Date {
  const [hh, mm] = hhmm.split(":").map(Number);
  const base = startOfThisWeekSunday();
  const d = new Date(base);
  d.setDate(base.getDate() + (dayIndex[dayName] ?? 1));
  d.setHours(hh, mm, 0, 0);
  return d;
}

function formatTimeInput(date: Date): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function loadSavedEvents(): CalendarEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item: any) => ({
        id: String(item.id || uid()),
        title: String(item.title || ""),
        location: String(item.location || ""),
        instructors: Array.isArray(item.instructors) ? item.instructors : [],
        start: new Date(item.start),
        end: new Date(item.end),
        color:
          typeof item.color === "string"
            ? item.color
            : assignCourseColorId(String(item.title || "")),
      }))
      .filter(
        (e: CalendarEvent) =>
          !isNaN(e.start.getTime()) && !isNaN(e.end.getTime())
      );
  } catch {
    return [];
  }
}

const HomePage: React.FC = () => {
  const toast = useAppToast();
  const scheduleRef = React.useRef<HTMLDivElement>(null);
  const calendarCardRef = React.useRef<HTMLDivElement>(null);

  const [inputText, setInputText] = React.useState<string>("");
  const [events, setEvents] = React.useState<CalendarEvent[]>(() =>
    loadSavedEvents()
  );
  const { generateSchedule, loading, error, setError } = useGenerateSchedule();
  const [isDownloading, setIsDownloading] = React.useState(false);

  // Modal state (Add / Edit)
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [isAddingNew, setIsAddingNew] = React.useState(false);
  const [editingEventId, setEditingEventId] = React.useState<string | null>(
    null
  );
  const [editTitle, setEditTitle] = React.useState("");
  const [editLocation, setEditLocation] = React.useState("");
  const [editInstructors, setEditInstructors] = React.useState("");
  const [editDay, setEditDay] = React.useState("Monday");
  const [selectedDays, setSelectedDays] = React.useState<string[]>([
    "Monday",
    "Wednesday",
  ]);
  const [editStart, setEditStart] = React.useState("10:00");
  const [editEnd, setEditEnd] = React.useState("11:15");
  const [editColor, setEditColor] = React.useState<string>(COURSE_COLORS[0].id);
  const [applyColorToCourse, setApplyColorToCourse] = React.useState(true);
  const [modalError, setModalError] = React.useState<string | null>(null);

  // .ics import help dialog state
  const [icsGuideOpen, setIcsGuideOpen] = React.useState(false);
  const [dontShowIcsGuide, setDontShowIcsGuide] = React.useState(false);

  // Persist schedule to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch {
      // ignore storage quota issues
    }
  }, [events]);

  const handleGenerate = async () => {
    const result = await generateSchedule(inputText);

    if (result.ok) {
      setEvents(result.events);
      if (result.events.length > 0) {
        requestAnimationFrame(() => {
          calendarCardRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      }
    }
  };

  const handleClearSchedule = () => {
    setEvents([]);
    setInputText("");
    setError(null);
  };

  const handleAddNew = () => {
    setIsAddingNew(true);
    setEditingEventId(null);
    setEditTitle("");
    setEditLocation("");
    setEditInstructors("");
    setSelectedDays(["Monday", "Wednesday"]);
    setEditStart("10:00");
    setEditEnd("11:15");
    setEditColor(
      COURSE_COLORS[events.length % COURSE_COLORS.length].id
    );
    setModalError(null);
    onOpen();
  };

  const handleLoadSample = () => {
    const sampleText = `Computer Science 101
Monday Wednesday Friday 10:00 AM - 11:15 AM
Room: Science Building 204
Instructor: Dr. Smith

Math 150 - Calculus I
Tuesday Thursday 2:00 PM - 3:30 PM
Location: Math Hall 101
Prof. Johnson

Physics Lab
Wednesday 3:00 PM - 5:30 PM
Lab Room B15
Dr. Wilson, TA: Sarah`;
    setInputText(sampleText);
  };

  const hasWeekendEvents = React.useMemo(() => {
    return events.some((e) => {
      const d = e.start.getDay();
      return d === 0 || d === 6;
    });
  }, [events]);

  const calendarView: View = hasWeekendEvents ? "week" : "work_week";

  const WeekHeader = ({ date }: { date: Date }) => (
    <div style={{ fontWeight: 700 }}>{moment(date).format("ddd")}</div>
  );

  const floorToHour = (mins: number) => Math.floor(mins / 60) * 60;
  const ceilToHour = (mins: number) => Math.ceil(mins / 60) * 60;

  const [minTime, maxTime] = React.useMemo(() => {
    const min = new Date();
    const max = new Date();

    if (events.length === 0) {
      min.setHours(8, 0, 0, 0);
      max.setHours(18, 0, 0, 0);
      return [min, max];
    }

    const startMins = events.map(
      (e) => e.start.getHours() * 60 + e.start.getMinutes()
    );
    const endMins = events.map(
      (e) => e.end.getHours() * 60 + e.end.getMinutes()
    );

    const minM = Math.max(0, floorToHour(Math.min(...startMins)) - 60);
    const maxM = Math.min(23 * 60 + 59, ceilToHour(Math.max(...endMins)) + 60);

    min.setHours(Math.floor(minM / 60), 0, 0, 0);
    max.setHours(Math.floor(maxM / 60), maxM % 60, 0, 0);

    return [min, max];
  }, [events]);

  const nextPaint = () =>
    new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => resolve());
      });
    });

  const handleDownloadPng = async () => {
    if (!scheduleRef.current || events.length === 0) return;

    setIsDownloading(true);
    const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

    try {
      // @ts-ignore
      if (document.fonts?.ready) {
        // @ts-ignore
        await document.fonts.ready;
      }
      await nextPaint();

      const calendarEl = scheduleRef.current.querySelector(
        ".rbc-calendar"
      ) as HTMLElement | null;
      if (!calendarEl) return;

      const offscreen = document.createElement("div");
      offscreen.style.position = "fixed";
      offscreen.style.left = "-10000px";
      offscreen.style.top = "0";
      offscreen.style.background = "#ffffff";
      offscreen.style.padding = "20px";

      const rect = calendarEl.getBoundingClientRect();
      offscreen.style.width = `${Math.max(Math.ceil(rect.width), 960)}px`;

      const clone = calendarEl.cloneNode(true) as HTMLElement;
      clone.style.background = "#ffffff";
      clone.style.height = "auto";

      const style = document.createElement("style");
      style.innerHTML = `
        .rbc-calendar,
        .rbc-time-view,
        .rbc-time-content,
        .rbc-day-slot,
        .rbc-time-header,
        .rbc-time-header-content,
        .rbc-time-header-gutter,
        .rbc-timeslot-group {
          background: #ffffff !important;
        }
        .rbc-time-header.rbc-overflowing {
          margin-right: 0 !important;
          border-right: none !important;
        }
        .rbc-time-slot,
        .rbc-timeslot-group,
        .rbc-day-slot .rbc-time-slot {
          border-color: rgba(34, 24, 28, 0.08) !important;
        }
        .rbc-event, .rbc-event-content {
          white-space: normal !important;
        }
        .rbc-calendar, .rbc-event, .rbc-event-content {
          font-family: Inter, Arial, sans-serif !important;
          line-height: 1.25 !important;
          box-sizing: border-box !important;
        }
      `;

      offscreen.appendChild(style);
      offscreen.appendChild(clone);
      document.body.appendChild(offscreen);

      await nextPaint();
      await sleep(0);

      const canvas = await html2canvas(offscreen, {
        backgroundColor: "#ffffff",
        scale: 2,
        useCORS: true,
        logging: false,
        width: offscreen.scrollWidth,
        height: offscreen.scrollHeight,
        windowWidth: offscreen.scrollWidth,
        windowHeight: offscreen.scrollHeight,
        scrollX: 0,
        scrollY: 0,
      });

      const dataUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `classnap-schedule-${moment().format("YYYY-MM-DD")}.png`;
      a.click();

      document.body.removeChild(offscreen);
    } catch (err) {
      console.error("Download failed:", err);
      toast({
        title: "Could not export PNG",
        status: "error",
        duration: 2500,
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handleExportIcs = () => {
    if (events.length === 0) return;
    downloadScheduleIcs(events);

    let hideGuide = false;
    try {
      hideGuide = localStorage.getItem(HIDE_ICS_GUIDE_KEY) === "true";
    } catch {
      // ignore storage errors
    }

    if (hideGuide) {
      toast({
        title: "Calendar file downloaded",
        description: "classnap-schedule.ics is ready to import.",
        status: "success",
        duration: 3000,
      });
    } else {
      setDontShowIcsGuide(false);
      setIcsGuideOpen(true);
    }
  };

  const handleCloseIcsGuide = () => {
    if (dontShowIcsGuide) {
      try {
        localStorage.setItem(HIDE_ICS_GUIDE_KEY, "true");
      } catch {
        // ignore storage errors
      }
    }
    setIcsGuideOpen(false);
  };

  const eventPropGetter: EventPropGetter<CalendarEvent> = (event) => {
    const duration =
      (event.end.getTime() - event.start.getTime()) / (1000 * 60);
    const palette = getCourseColorById(event.color);

    return {
      style: {
        backgroundColor: palette.bg,
        color: palette.text,
        border: `1px solid ${palette.border}40`,
        borderLeft: `4px solid ${palette.border}`,
        padding: "3px 6px",
        fontSize: duration < 60 ? "10px" : "11px",
        borderRadius: "6px",
      },
    };
  };

  const dayPropGetter = (date: Date) => {
    if (!hasWeekendEvents) return {};
    const d = date.getDay();
    const isWeekend = d === 0 || d === 6;
    return {
      style: isWeekend ? { backgroundColor: "#FDF7F8" } : {},
    };
  };

  const handleEventSelect = (
    event: CalendarEvent,
    _e?: React.SyntheticEvent
  ) => {
    setEditingEventId(event.id);
    setEditTitle(event.title);
    setEditLocation(event.location);
    setEditInstructors(event.instructors.join(", "));
    setEditDay(indexToDayName[event.start.getDay()] ?? "Monday");
    setEditStart(formatTimeInput(event.start));
    setEditEnd(formatTimeInput(event.end));
    setEditColor(event.color || assignCourseColorId(event.title));
    setApplyColorToCourse(true);
    setIsAddingNew(false);
    setModalError(null);
    onOpen();
  };

  const toggleDaySelection = (dayFull: string) => {
    setSelectedDays((prev) =>
      prev.includes(dayFull)
        ? prev.filter((d) => d !== dayFull)
        : [...prev, dayFull]
    );
  };

  const handleEventSave = () => {
    const trimmedTitle = editTitle.trim();
    if (!trimmedTitle) {
      setModalError("Please enter a class title.");
      return;
    }

    const sampleStart = makeDateInWeek("Monday", editStart);
    const sampleEnd = makeDateInWeek("Monday", editEnd);
    if (sampleEnd <= sampleStart) {
      setModalError("End time must be after start time.");
      return;
    }

    const parsedInstructors = editInstructors
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (isAddingNew) {
      if (selectedDays.length === 0) {
        setModalError("Select at least one day of the week.");
        return;
      }

      const newEvents: CalendarEvent[] = selectedDays.map((dayName) => ({
        id: uid(),
        title: trimmedTitle,
        location: editLocation.trim(),
        instructors: parsedInstructors,
        start: makeDateInWeek(dayName, editStart),
        end: makeDateInWeek(dayName, editEnd),
        color: editColor,
      }));

      setEvents((prev) => [...prev, ...newEvents]);
      onClose();
      return;
    }

    if (!editingEventId) return;

    const currentEvent = events.find((e) => e.id === editingEventId);
    const originalCourseKey = currentEvent
      ? normalizeCourseGroupKey(currentEvent.title)
      : "";

    setEvents((prev) =>
      prev.map((e) => {
        if (e.id === editingEventId) {
          return {
            ...e,
            title: trimmedTitle,
            location: editLocation.trim(),
            instructors: parsedInstructors,
            start: makeDateInWeek(editDay, editStart),
            end: makeDateInWeek(editDay, editEnd),
            color: editColor,
          };
        }
        if (
          applyColorToCourse &&
          originalCourseKey &&
          normalizeCourseGroupKey(e.title) === originalCourseKey
        ) {
          return { ...e, color: editColor };
        }
        return e;
      })
    );
    onClose();
  };

  const handleEventDelete = () => {
    if (!editingEventId) return;
    setEvents((prev) => prev.filter((e) => e.id !== editingEventId));
    onClose();
  };

  const handleEventDrop = ({ event, start, end }: any) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === event.id ? { ...e, start, end } : e))
    );
  };

  const handleEventResize = ({ event, start, end }: any) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === event.id ? { ...e, start, end } : e))
    );
  };

  const calendarDate = events[0]?.start ?? startOfThisWeekSunday();

  const CustomEvent = ({ event }: { event: CalendarEvent }) => {
    const durationMin = (event.end.getTime() - event.start.getTime()) / 60000;
    const showMeta = durationMin >= 45;

    const timeText = `${moment(event.start).format("h:mm A")}–${moment(
      event.end
    ).format("h:mm A")}`;

    const metaParts = [
      showMeta ? event.location : "",
      showMeta && event.instructors?.length ? event.instructors.join(", ") : "",
    ].filter(Boolean);

    return (
      <Box cursor="pointer" height="100%">
        <Text
          fontSize="10px"
          lineHeight="1.25"
          fontWeight="700"
          title={[timeText, event.title, metaParts.join(" • ")]
            .filter(Boolean)
            .join(" • ")}
        >
          {event.title}
        </Text>
        <Text fontSize="10px" lineHeight="1.25" opacity={0.85}>
          {timeText}
        </Text>
        {metaParts.length > 0 && (
          <Text fontSize="9.5px" lineHeight="1.2" opacity={0.78} mt="1px">
            {metaParts.join(" • ")}
          </Text>
        )}
      </Box>
    );
  };

  return (
    <Box minH="100vh" bg={BRAND.pageBg} color={BRAND.ink} pb={10}>
      {/* Top Bar */}
      <Box
        as="header"
        bg="white"
        borderBottom={`1px solid ${BRAND.border}`}
        px={{ base: 4, md: 8 }}
        py={3}
        className="no-print"
      >
        <Flex
          maxW="1280px"
          mx="auto"
          align={{ base: "flex-start", md: "center" }}
          justify="space-between"
          direction={{ base: "column", md: "row" }}
          gap={3}
        >
          <HStack spacing={2.5} align="baseline">
            <Text
              fontSize="xl"
              fontWeight="800"
              letterSpacing="-0.02em"
              color={BRAND.ink}
            >
              Classnap
              <chakra.span color={BRAND.coral}>.</chakra.span>
            </Text>
            <Text
              fontSize="xs"
              color={BRAND.mutedInk}
              display={{ base: "none", sm: "inline" }}
            >
              University schedule maker
            </Text>
          </HStack>
        </Flex>
      </Box>

      {/* Main Content */}
      <Box maxW="1280px" mx="auto" px={{ base: 3, md: 8 }} pt={5}>
        {/* AI Paste Box */}
        <Box
          bg="white"
          border={`1px solid ${BRAND.border}`}
          borderRadius="12px"
          p={{ base: 3, md: 4 }}
          mb={5}
          boxShadow="0 1px 3px rgba(34, 24, 28, 0.04)"
          className="no-print"
        >
          <Flex
            justify="space-between"
            align="center"
            mb={3}
            wrap="wrap"
            gap={2}
          >
            <HStack spacing={2}>
              <Text fontWeight="700" fontSize="sm" color={BRAND.ink}>
                Autogenerate your schedule or create it manually below
              </Text>
            </HStack>
          </Flex>

          <VStack spacing={3} align="stretch">
            <Textarea
              size="sm"
              fontSize="sm"
              placeholder="Paste your raw schedule here as text"
              bg="#FCF9FA"
              borderColor={BRAND.border}
              _focus={{
                borderColor: BRAND.coral,
                boxShadow: `0 0 0 1px ${BRAND.coral}`,
                bg: "white",
              }}
              borderRadius="8px"
              rows={4}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />

            {error && <NoticeBanner message={error} />}

            <Flex
              justify="space-between"
              align={{ base: "stretch", sm: "center" }}
              direction={{ base: "column", sm: "row" }}
              gap={2}
            >
              <HStack spacing={2}>
                <Button
                  size="sm"
                  variant="ghost"
                  color={BRAND.mutedInk}
                  _hover={{ bg: BRAND.blush, color: BRAND.ink }}
                  onClick={handleLoadSample}
                >
                  Load Sample
                </Button>
                {inputText && (
                  <Button
                    size="sm"
                    variant="ghost"
                    color={BRAND.mutedInk}
                    onClick={() => setInputText("")}
                  >
                    Clear text
                  </Button>
                )}
              </HStack>

              <Button
                onClick={handleGenerate}
                isLoading={loading}
                loadingText="Generating..."
                bg={BRAND.coral}
                color="white"
                _hover={{ bg: BRAND.coralHover }}
                _active={{ bg: BRAND.burgundy }}
                size="sm"
                px={6}
                fontWeight="700"
                isDisabled={!inputText.trim()}
              >
                Generate Schedule
              </Button>
            </Flex>
          </VStack>
        </Box>

        {/* Calendar Card */}
        <Box
          ref={calendarCardRef}
          position="relative"
          bg="white"
          border={`1px solid ${BRAND.border}`}
          borderRadius="12px"
          p={{ base: 3, md: 4 }}
          boxShadow="0 2px 8px rgba(34, 24, 28, 0.05)"
        >
          {loading && <CampusRunLoader />}
          <Flex
            justify="space-between"
            align={{ base: "flex-start", md: "center" }}
            direction={{ base: "column", md: "row" }}
            mb={3}
            gap={2}
            className="no-print"
          >
            <VStack align="flex-start" spacing={0.5}>
              <HStack spacing={2}>
                <Text fontWeight="700" fontSize="sm" color={BRAND.ink}>
                  Weekly Schedule
                </Text>
                {events.length > 0 && (
                  <Badge
                    bg={BRAND.blush}
                    color={BRAND.burgundy}
                    borderRadius="full"
                    px={2}
                    fontSize="11px"
                  >
                    {events.length} {events.length === 1 ? "block" : "blocks"}
                  </Badge>
                )}
              </HStack>
              {events.length > 0 && (
                <Text fontSize="xs" color={BRAND.mutedInk}>
                  Click, edit or drag stuff around
                </Text>
              )}
            </VStack>

            <HStack spacing={2} wrap="wrap">
              <Button
                size="sm"
                bg={BRAND.ink}
                color="white"
                _hover={{ bg: BRAND.burgundy }}
                onClick={handleAddNew}
              >
                + Add Class
              </Button>

              <Button
                size="sm"
                variant="outline"
                borderColor={BRAND.border}
                color={BRAND.ink}
                bg="white"
                _hover={{ bg: BRAND.blush }}
                onClick={handleDownloadPng}
                isDisabled={events.length === 0}
                isLoading={isDownloading}
                loadingText="Saving..."
              >
                Download PNG
              </Button>

              <Button
                size="sm"
                variant="outline"
                borderColor={BRAND.border}
                color={BRAND.ink}
                bg="white"
                _hover={{ bg: BRAND.blush }}
                onClick={handleExportIcs}
                isDisabled={events.length === 0}
              >
                Export .ics
              </Button>

              <Button
                size="sm"
                variant="ghost"
                color={BRAND.mutedInk}
                _hover={{ bg: BRAND.blush, color: BRAND.ink }}
                onClick={() => window.print()}
                isDisabled={events.length === 0}
                display={{ base: "none", sm: "inline-flex" }}
              >
                Print
              </Button>

              {events.length > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  color={BRAND.crimson}
                  _hover={{ bg: "#FEECEC" }}
                  onClick={handleClearSchedule}
                >
                  Clear
                </Button>
              )}
            </HStack>
          </Flex>

          <Box
            ref={scheduleRef}
            id="schedule-export-root"
            width="100%"
            overflowX="auto"
            sx={{ WebkitOverflowScrolling: "touch" }}
          >
            <Box minW="760px">
              <DragAndDropCalendar
                localizer={localizer}
                date={calendarDate}
                events={events}
                onSelectEvent={handleEventSelect}
                dayPropGetter={dayPropGetter}
                startAccessor={(e) => e.start}
                endAccessor={(e) => e.end}
                resizable
                onEventDrop={handleEventDrop}
                onEventResize={handleEventResize}
                toolbar={false}
                style={{
                  width: "100%",
                  height: "620px",
                }}
                defaultView={calendarView}
                view={calendarView}
                views={{ week: true, work_week: true }}
                eventPropGetter={eventPropGetter}
                step={60}
                timeslots={1}
                components={{
                  event: CustomEvent,
                  week: { header: WeekHeader as any },
                  work_week: { header: WeekHeader as any },
                }}
                formats={formats}
                min={minTime}
                max={maxTime}
                scrollToTime={minTime}
                dayLayoutAlgorithm="no-overlap"
              />
            </Box>
          </Box>
        </Box>

        {/* Feedback & Footer */}
        <Box className="no-print">
          <CommentSection />
          <Text
            textAlign="center"
            py={5}
            fontSize="xs"
            color={BRAND.mutedInk}
          >
            © {new Date().getFullYear()} Classnap
          </Text>
        </Box>
      </Box>

      {/* Add / Edit Class Dialog */}
      <CustomDialog
        isOpen={isOpen}
        onClose={onClose}
        title={isAddingNew ? "Add Class" : "Edit Class"}
        footer={
          <Stack
            direction="row"
            spacing={2}
            width="100%"
            justify={isAddingNew ? "flex-end" : "space-between"}
          >
            {!isAddingNew && (
              <Button
                size="sm"
                variant="ghost"
                color={BRAND.crimson}
                _hover={{ bg: "#FEECEC" }}
                onClick={handleEventDelete}
              >
                Delete
              </Button>
            )}
            <HStack spacing={2}>
              <Button
                size="sm"
                variant="ghost"
                color={BRAND.mutedInk}
                _hover={{ bg: BRAND.blush, color: BRAND.ink }}
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                bg={BRAND.coral}
                color="white"
                _hover={{ bg: BRAND.coralHover }}
                _active={{ bg: BRAND.burgundy }}
                onClick={handleEventSave}
              >
                {isAddingNew ? "Add to Schedule" : "Save Changes"}
              </Button>
            </HStack>
          </Stack>
        }
      >
        <VStack spacing={3.5} align="stretch">
          {modalError && <NoticeBanner message={modalError} />}

          <FormControl isRequired>
            <FormLabel fontSize="xs" fontWeight="600" color={BRAND.mutedInk} mb={1}>
              Class Title
            </FormLabel>
            <Input
              size="sm"
              borderRadius="8px"
              bg="#FCF9FA"
              borderColor={BRAND.border}
              _focus={{
                borderColor: BRAND.coral,
                boxShadow: `0 0 0 1px ${BRAND.coral}`,
                bg: "white",
              }}
              placeholder="e.g., CS 101 - Intro to CS"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
          </FormControl>

          {isAddingNew ? (
            <FormControl isRequired>
              <FormLabel fontSize="xs" fontWeight="600" color={BRAND.mutedInk} mb={1.5}>
                Days
              </FormLabel>
              <HStack spacing={1.5} wrap="wrap">
                {DAYS_OF_WEEK.map((d) => {
                  const active = selectedDays.includes(d.full);
                  return (
                    <Button
                      key={d.full}
                      size="xs"
                      px={2.5}
                      py={3}
                      borderRadius="6px"
                      bg={active ? BRAND.coral : "#FCF9FA"}
                      color={active ? "white" : BRAND.ink}
                      border={`1px solid ${
                        active ? BRAND.coral : BRAND.border
                      }`}
                      _hover={{
                        bg: active ? BRAND.coralHover : BRAND.blush,
                      }}
                      onClick={() => toggleDaySelection(d.full)}
                    >
                      {d.label}
                    </Button>
                  );
                })}
              </HStack>
            </FormControl>
          ) : (
            <FormControl>
              <FormLabel fontSize="xs" fontWeight="600" color={BRAND.mutedInk} mb={1}>
                Day
              </FormLabel>
              <Select
                size="sm"
                borderRadius="8px"
                bg="#FCF9FA"
                borderColor={BRAND.border}
                _focus={{
                  borderColor: BRAND.coral,
                  boxShadow: `0 0 0 1px ${BRAND.coral}`,
                  bg: "white",
                }}
                value={editDay}
                onChange={(e) => setEditDay(e.target.value)}
              >
                {DAYS_OF_WEEK.map((d) => (
                  <option key={d.full} value={d.full}>
                    {d.full}
                  </option>
                ))}
              </Select>
            </FormControl>
          )}

          <SimpleGrid columns={2} spacing={3}>
            <FormControl isRequired>
              <FormLabel fontSize="xs" fontWeight="600" color={BRAND.mutedInk} mb={1}>
                Start Time
              </FormLabel>
              <Input
                size="sm"
                borderRadius="8px"
                bg="#FCF9FA"
                borderColor={BRAND.border}
                _focus={{
                  borderColor: BRAND.coral,
                  boxShadow: `0 0 0 1px ${BRAND.coral}`,
                  bg: "white",
                }}
                type="time"
                value={editStart}
                onChange={(e) => setEditStart(e.target.value)}
              />
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontSize="xs" fontWeight="600" color={BRAND.mutedInk} mb={1}>
                End Time
              </FormLabel>
              <Input
                size="sm"
                borderRadius="8px"
                bg="#FCF9FA"
                borderColor={BRAND.border}
                _focus={{
                  borderColor: BRAND.coral,
                  boxShadow: `0 0 0 1px ${BRAND.coral}`,
                  bg: "white",
                }}
                type="time"
                value={editEnd}
                onChange={(e) => setEditEnd(e.target.value)}
              />
            </FormControl>
          </SimpleGrid>

          <FormControl>
            <FormLabel fontSize="xs" fontWeight="600" color={BRAND.mutedInk} mb={1}>
              Location / Room
            </FormLabel>
            <Input
              size="sm"
              borderRadius="8px"
              bg="#FCF9FA"
              borderColor={BRAND.border}
              _focus={{
                borderColor: BRAND.coral,
                boxShadow: `0 0 0 1px ${BRAND.coral}`,
                bg: "white",
              }}
              placeholder="e.g., Science Building 204"
              value={editLocation}
              onChange={(e) => setEditLocation(e.target.value)}
            />
          </FormControl>

          <FormControl>
            <FormLabel fontSize="xs" fontWeight="600" color={BRAND.mutedInk} mb={1}>
              Instructor(s)
            </FormLabel>
            <Input
              size="sm"
              borderRadius="8px"
              bg="#FCF9FA"
              borderColor={BRAND.border}
              _focus={{
                borderColor: BRAND.coral,
                boxShadow: `0 0 0 1px ${BRAND.coral}`,
                bg: "white",
              }}
              value={editInstructors}
              onChange={(e) => setEditInstructors(e.target.value)}
              placeholder="Dr. Smith, TA Sarah"
            />
          </FormControl>

          <FormControl>
            <FormLabel fontSize="xs" fontWeight="600" color={BRAND.mutedInk} mb={1.5}>
              Color
            </FormLabel>
            <HStack spacing={2} wrap="wrap">
              {COURSE_COLORS.map((c) => {
                const selected = editColor === c.id;
                return (
                  <Box
                    key={c.id}
                    as="button"
                    type="button"
                    aria-label={c.name}
                    title={c.name}
                    w="28px"
                    h="28px"
                    borderRadius="full"
                    bg={c.bg}
                    border={`3px solid ${c.border}`}
                    boxShadow={
                      selected ? `0 0 0 2px ${BRAND.ink}` : "none"
                    }
                    transform={selected ? "scale(1.1)" : "scale(1)"}
                    transition="all 0.12s ease"
                    onClick={() => setEditColor(c.id)}
                  />
                );
              })}
            </HStack>
            {!isAddingNew && (
              <Checkbox
                mt={2.5}
                size="sm"
                colorScheme="red"
                isChecked={applyColorToCourse}
                onChange={(e) => setApplyColorToCourse(e.target.checked)}
              >
                <Text fontSize="xs" color={BRAND.mutedInk}>
                  Apply color to all meetings of this class
                </Text>
              </Checkbox>
            )}
          </FormControl>
        </VStack>
      </CustomDialog>

      {/* .ics Import Instructions Dialog */}
      <CustomDialog
        isOpen={icsGuideOpen}
        onClose={handleCloseIcsGuide}
        title="How to import classnap-schedule.ics"
        maxW="480px"
        footer={
          <Flex align="center" justify="space-between" gap={3} wrap="wrap">
            <Checkbox
              size="sm"
              colorScheme="red"
              isChecked={dontShowIcsGuide}
              onChange={(e) => setDontShowIcsGuide(e.target.checked)}
            >
              <Text fontSize="xs" color={BRAND.mutedInk}>
                Don&apos;t show again
              </Text>
            </Checkbox>
            <Button
              size="sm"
              px={5}
              bg={BRAND.coral}
              color="white"
              _hover={{ bg: BRAND.coralHover }}
              _active={{ bg: BRAND.burgundy }}
              onClick={handleCloseIcsGuide}
            >
              Got it
            </Button>
          </Flex>
        }
      >
        <VStack spacing={3.5} align="stretch" fontSize="sm" color={BRAND.ink}>
          <Text fontSize="xs" color={BRAND.mutedInk}>
            Your file has been downloaded.
          </Text>

          <Box
            p={3}
            borderRadius="10px"
            bg="#FCF9FA"
            border={`1px solid ${BRAND.border}`}
          >
            <Text fontWeight="700" fontSize="xs" mb={1.5} color={BRAND.ink}>
              Google Calendar (Web)
            </Text>
            <VStack align="stretch" spacing={1} fontSize="xs" color={BRAND.mutedInk}>
              <Text>1. Open calendar.google.com and click the gear icon (Settings).</Text>
              <Text>2. In the left sidebar, click Import &amp; export.</Text>
              <Text>3. Choose classnap-schedule.ics and click Import.</Text>
              <Text color={BRAND.burgundy} pt={0.5}>
                Tip: Create a separate &quot;Classes&quot; calendar first (Other calendars +) so you can recolor or delete the whole semester in one click.
              </Text>
            </VStack>
          </Box>

          <Box
            p={3}
            borderRadius="10px"
            bg="#FCF9FA"
            border={`1px solid ${BRAND.border}`}
          >
            <Text fontWeight="700" fontSize="xs" mb={1} color={BRAND.ink}>
              Apple Calendar &amp; Outlook
            </Text>
            <VStack align="stretch" spacing={1} fontSize="xs" color={BRAND.mutedInk}>
              <Text>
                Apple Calendar: Double-click classnap-schedule.ics or open it directly on iPhone/Mac.
              </Text>
              <Text>
                Outlook: Go to Add calendar &gt; Upload from file and pick classnap-schedule.ics.
              </Text>
            </VStack>
          </Box>
        </VStack>
      </CustomDialog>
    </Box>
  );
};

export default HomePage;
