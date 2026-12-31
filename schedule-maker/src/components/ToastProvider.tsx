import React, { createContext, useCallback, useContext, useState } from "react";
import { Box, Flex, Text, VStack } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { BRAND } from "../utils/colors";

export type ToastStatus = "success" | "warning" | "error" | "info";

export interface ToastOptions {
  title: string;
  description?: string;
  status?: ToastStatus;
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: string;
  status: ToastStatus;
}

const slideUp = keyframes`
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

const STATUS_ACCENT: Record<ToastStatus, { dot: string; tint: string }> = {
  success: { dot: "#22A06B", tint: "#E6F6EC" },
  warning: { dot: "#E09100", tint: "#FEF3DC" },
  error: { dot: BRAND.crimson, tint: "#FDE8EA" },
  info: { dot: BRAND.coral, tint: BRAND.blush },
};

const ToastContext = createContext<(opts: ToastOptions) => void>(() => {});

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (opts: ToastOptions) => {
      const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const item: ToastItem = {
        ...opts,
        id,
        status: opts.status ?? "info",
      };
      setToasts((prev) => [...prev.slice(-2), item]);

      const duration = opts.duration ?? 3000;
      if (duration > 0) {
        window.setTimeout(() => {
          dismiss(id);
        }, duration);
      }
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={showToast}>
      {children}

      {toasts.length > 0 && (
        <VStack
          position="fixed"
          bottom={{ base: 4, md: 5 }}
          right={{ base: 4, md: 6 }}
          left={{ base: 4, md: "auto" }}
          zIndex={1600}
          spacing={2}
          align={{ base: "stretch", md: "flex-end" }}
          pointerEvents="none"
          className="no-print"
        >
          {toasts.map((t) => {
            const accent = STATUS_ACCENT[t.status];
            return (
              <Flex
                key={t.id}
                role="status"
                pointerEvents="auto"
                align="flex-start"
                gap={3}
                bg="white"
                color={BRAND.ink}
                border={`1px solid ${BRAND.border}`}
                borderLeft={`3px solid ${accent.dot}`}
                borderRadius="12px"
                px={3.5}
                py={3}
                maxW={{ base: "100%", md: "360px" }}
                boxShadow="0 10px 28px rgba(34, 24, 28, 0.14)"
                animation={`${slideUp} 0.18s cubic-bezier(0.22, 1, 0.36, 1)`}
              >
                <Box
                  mt="5px"
                  w="8px"
                  h="8px"
                  borderRadius="full"
                  bg={accent.dot}
                  flexShrink={0}
                />
                <Box flex="1" minW={0}>
                  <Text fontSize="sm" fontWeight="700" lineHeight="1.3">
                    {t.title}
                  </Text>
                  {t.description && (
                    <Text
                      fontSize="xs"
                      color={BRAND.mutedInk}
                      mt={0.5}
                      lineHeight="1.4"
                    >
                      {t.description}
                    </Text>
                  )}
                </Box>
                <Box
                  as="button"
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => dismiss(t.id)}
                  color={BRAND.mutedInk}
                  fontSize="16px"
                  lineHeight="1"
                  px={1}
                  borderRadius="6px"
                  _hover={{ color: BRAND.ink, bg: BRAND.blush }}
                >
                  ×
                </Box>
              </Flex>
            );
          })}
        </VStack>
      )}
    </ToastContext.Provider>
  );
};

export function useAppToast() {
  return useContext(ToastContext);
}
