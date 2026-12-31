import React, { useEffect } from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { BRAND } from "../utils/colors";

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const popIn = keyframes`
  from { opacity: 0; transform: translateY(6px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
`;

interface CustomDialogProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxW?: string;
}

const CustomDialog: React.FC<CustomDialogProps> = ({
  isOpen,
  onClose,
  title,
  children,
  footer,
  maxW = "440px",
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <Box
      role="dialog"
      aria-modal="true"
      aria-label={title}
      position="fixed"
      inset={0}
      zIndex={1400}
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={4}
      py={6}
      bg="rgba(34, 24, 28, 0.38)"
      backdropFilter="blur(4px)"
      animation={`${fadeIn} 0.14s ease-out`}
      onClick={onClose}
    >
      <Box
        width="100%"
        maxW={maxW}
        maxH="90vh"
        display="flex"
        flexDirection="column"
        bg="white"
        border={`1px solid ${BRAND.border}`}
        borderRadius="16px"
        boxShadow="0 20px 50px rgba(34, 24, 28, 0.18)"
        overflow="hidden"
        animation={`${popIn} 0.16s cubic-bezier(0.22, 1, 0.36, 1)`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <Flex
          align="center"
          justify="space-between"
          px={5}
          py={3.5}
          bg="#FCF9FA"
          borderBottom={`1px solid ${BRAND.border}`}
        >
          <Text
            fontSize="md"
            fontWeight="700"
            letterSpacing="-0.01em"
            color={BRAND.ink}
          >
            {title}
          </Text>
          <Box
            as="button"
            type="button"
            aria-label="Close dialog"
            onClick={onClose}
            w="28px"
            h="28px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            borderRadius="8px"
            color={BRAND.mutedInk}
            fontSize="18px"
            lineHeight="1"
            transition="background 0.12s ease, color 0.12s ease"
            _hover={{ bg: BRAND.blush, color: BRAND.ink }}
          >
            ×
          </Box>
        </Flex>

        {/* Body */}
        <Box px={5} py={4} overflowY="auto">
          {children}
        </Box>

        {/* Footer */}
        {footer && (
          <Box
            px={5}
            py={3.5}
            bg="#FCF9FA"
            borderTop={`1px solid ${BRAND.border}`}
          >
            {footer}
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default CustomDialog;
