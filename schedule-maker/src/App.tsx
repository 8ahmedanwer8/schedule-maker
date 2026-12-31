import { Routes, Route } from "react-router-dom";
import HomePage from "./Homepage";
import { ChakraProvider, extendTheme } from "@chakra-ui/react";
import { Global } from "@emotion/react";
import { BRAND } from "./utils/colors";
import { ToastProvider } from "./components/ToastProvider";

const theme = extendTheme({
  styles: {
    global: {
      body: {
        bg: BRAND.pageBg,
        color: BRAND.ink,
      },
    },
  },
  fonts: {
    heading: `'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`,
    body: `'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`,
  },
});

function App() {
  return (
    <ChakraProvider theme={theme}>
      <Global
        styles={{
          ".rbc-calendar": {
            backgroundColor: "#ffffff",
            color: BRAND.ink,
          },
          ".rbc-today": {
            backgroundColor: "transparent !important",
          },
          ".rbc-time-column .rbc-today": {
            backgroundColor: "transparent !important",
          },
          ".rbc-event-label": {
            display: "none",
          },
          ".rbc-time-header .rbc-allday-cell": {
            display: "none !important",
          },
          ".rbc-time-header": {
            borderBottom: `1px solid ${BRAND.border} !important`,
            backgroundColor: "#FCF9FA",
          },
          ".rbc-time-header-content": {
            borderLeft: `1px solid ${BRAND.border} !important`,
          },
          ".rbc-time-header-content .rbc-row": {
            minHeight: "38px",
          },
          ".rbc-time-header .rbc-header": {
            paddingTop: "8px",
            paddingBottom: "8px",
            lineHeight: 1.2,
            overflow: "visible",
            borderBottom: "none !important",
            borderLeft: `1px solid ${BRAND.border} !important`,
            color: BRAND.ink,
            fontSize: "13px",
            letterSpacing: "0.02em",
          },
          ".rbc-time-view": {
            border: `1px solid ${BRAND.border} !important`,
            borderRadius: "10px",
            overflow: "hidden",
          },
          ".rbc-time-content": {
            borderTop: "none !important",
          },
          ".rbc-time-content > * + * > *": {
            borderLeft: `1px solid ${BRAND.border} !important`,
          },
          ".rbc-timeslot-group": {
            borderBottom: `1px solid #EFE6E9 !important`,
            minHeight: "48px",
          },
          ".rbc-time-slot": {
            borderTop: "none !important",
          },
          ".rbc-label": {
            fontSize: "11px",
            color: BRAND.mutedInk,
            fontWeight: 500,
          },
          ".rbc-current-time-indicator": {
            display: "none",
          },
          ".rbc-event": {
            boxShadow: "0 1px 2px rgba(34, 24, 28, 0.08)",
            transition: "transform 0.12s ease, box-shadow 0.12s ease",
          },
          ".rbc-event:hover": {
            boxShadow: "0 3px 8px rgba(34, 24, 28, 0.14)",
          },
          ".rbc-event, .rbc-event-content": {
            whiteSpace: "normal !important",
          },
          "@media print": {
            ".no-print": {
              display: "none !important",
            },
            body: {
              background: "#ffffff !important",
            },
          },
        }}
      />

      <ToastProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
        </Routes>
      </ToastProvider>
    </ChakraProvider>
  );
}

export default App;
