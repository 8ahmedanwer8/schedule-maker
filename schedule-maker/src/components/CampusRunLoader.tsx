import React from "react";
import { Box, Text, VStack } from "@chakra-ui/react";
import { keyframes } from "@emotion/react";
import { BRAND } from "../utils/colors";

const scrollGround = keyframes`
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
`;

const scrollClouds = keyframes`
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
`;

const scrollCampus = keyframes`
  0% { transform: translateX(0); }
  100% { transform: translateX(-50%); }
`;

const shadowPulse = keyframes`
  0%, 100% { transform: translateX(-50%) scaleX(1); opacity: 0.22; }
  50% { transform: translateX(-50%) scaleX(0.82); opacity: 0.14; }
`;

const progressSlide = keyframes`
  0% { transform: translateX(-100%); }
  100% { transform: translateX(250%); }
`;

const MESSAGES = [
  "Running to grab your classes...",
  "Decoding your school portal...",
  "Untangling lectures & labs...",
  "Color-coding your week...",
  "Almost there — don't be late!",
];

const CampusSilhouetteStrip: React.FC = () => (
  <Box display="flex" width="200%" height="100%" alignItems="flex-end">
    {[0, 1].map((dup) => (
      <Box
        key={dup}
        width="50%"
        height="100%"
        display="flex"
        alignItems="flex-end"
        justifyContent="space-around"
        px={4}
      >
        {/* Minimal campus buildings & trees */}
        <Box w="38px" h="44px" bg="#EAE0E4" borderTopRadius="4px" />
        <Box
          w="18px"
          h="28px"
          bg="#E3D5DA"
          borderTopRadius="full"
          mb="2px"
        />
        <Box w="54px" h="58px" bg="#E7DBE0" borderTopRadius="4px" position="relative">
          <Box
            position="absolute"
            top="-10px"
            left="50%"
            transform="translateX(-50%)"
            w="18px"
            h="12px"
            bg="#E7DBE0"
            borderTopRadius="3px"
          />
        </Box>
        <Box w="14px" h="22px" bg="#E3D5DA" borderTopRadius="full" />
        <Box w="42px" h="36px" bg="#ECE2E6" borderTopRadius="4px" />
        <Box w="20px" h="30px" bg="#E3D5DA" borderTopRadius="full" />
      </Box>
    ))}
  </Box>
);

const CampusRunLoader: React.FC = () => {
  const [msgIndex, setMsgIndex] = React.useState(0);

  React.useEffect(() => {
    const id = window.setInterval(() => {
      setMsgIndex((i) => (i + 1) % MESSAGES.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, []);

  return (
    <Box
      position="absolute"
      inset={0}
      zIndex={20}
      borderRadius="12px"
      bg="rgba(255, 255, 255, 0.82)"
      backdropFilter="blur(3px)"
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={{ base: 3, sm: 4 }}
    >
      <VStack
        spacing={3.5}
        bg="white"
        border={`1px solid ${BRAND.border}`}
        borderRadius="16px"
        p={{ base: 3.5, sm: 5 }}
        width="100%"
        maxW={{ base: "300px", sm: "400px" }}
        boxShadow="0 12px 32px rgba(34, 24, 28, 0.14)"
      >
        {/* Animated running scene */}
        <Box
          position="relative"
          width="100%"
          height="175px"
          borderRadius="12px"
          overflow="hidden"
          bgGradient={`linear(to-b, #FFFFFF 0%, ${BRAND.pageBg} 68%, ${BRAND.blush} 100%)`}
          border={`1px solid ${BRAND.border}`}
        >
          {/* Slow drifting clouds */}
          <Box
            position="absolute"
            top="16px"
            left={0}
            width="200%"
            height="32px"
            display="flex"
            animation={`${scrollClouds} 14s linear infinite`}
          >
            {[0, 1].map((dup) => (
              <Box
                key={dup}
                width="50%"
                position="relative"
                height="100%"
              >
                <Box
                  position="absolute"
                  left="12%"
                  top="4px"
                  w="46px"
                  h="14px"
                  bg="white"
                  borderRadius="full"
                  opacity={0.9}
                />
                <Box
                  position="absolute"
                  left="55%"
                  top="12px"
                  w="60px"
                  h="16px"
                  bg="white"
                  borderRadius="full"
                  opacity={0.85}
                />
                <Box
                  position="absolute"
                  left="82%"
                  top="2px"
                  w="36px"
                  h="12px"
                  bg="white"
                  borderRadius="full"
                  opacity={0.8}
                />
              </Box>
            ))}
          </Box>

          {/* Midground campus silhouettes */}
          <Box
            position="absolute"
            bottom="30px"
            left={0}
            width="100%"
            height="72px"
            overflow="hidden"
            opacity={0.75}
          >
            <Box
              width="100%"
              height="100%"
              animation={`${scrollCampus} 7s linear infinite`}
            >
              <CampusSilhouetteStrip />
            </Box>
          </Box>

          {/* Ground / Sidewalk */}
          <Box
            position="absolute"
            bottom={0}
            left={0}
            right={0}
            height="32px"
            bg="#F2E4E7"
            borderTop={`2px solid ${BRAND.border}`}
            overflow="hidden"
          >
            {/* Fast scrolling pavement dashes */}
            <Box
              position="absolute"
              top="12px"
              left={0}
              width="200%"
              height="4px"
              backgroundImage={`repeating-linear-gradient(to right, ${BRAND.coral}66 0px, ${BRAND.coral}66 18px, transparent 18px, transparent 42px)`}
              animation={`${scrollGround} 0.9s linear infinite`}
            />
          </Box>

          {/* Soft shadow under the runner's feet */}
          <Box
            position="absolute"
            bottom="22px"
            left="50%"
            w="62px"
            h="10px"
            bg={BRAND.ink}
            borderRadius="full"
            filter="blur(2px)"
            animation={`${shadowPulse} 0.45s ease-in-out infinite`}
          />

          {/* Running student sprite */}
          <Box
            position="absolute"
            bottom="22px"
            left="50%"
            transform="translateX(-50%)"
            w="116px"
            h="116px"
            display="flex"
            alignItems="center"
            justifyContent="center"
            pointerEvents="none"
          >
            <picture>
              <source srcSet="/CampusRun.webp" type="image/webp" />
              <img
                src="/CampusRun.gif"
                alt="Running to class"
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  display: "block",
                }}
              />
            </picture>
          </Box>
        </Box>

        {/* Caption & subtle coral loading bar */}
        <VStack spacing={2} width="100%">
          <Text
            fontSize="sm"
            fontWeight="700"
            color={BRAND.ink}
            textAlign="center"
          >
            {MESSAGES[msgIndex]}
          </Text>
          <Box
            width="100%"
            height="5px"
            bg={BRAND.blush}
            borderRadius="full"
            overflow="hidden"
          >
            <Box
              width="40%"
              height="100%"
              bg={BRAND.coral}
              borderRadius="full"
              animation={`${progressSlide} 1.4s ease-in-out infinite`}
            />
          </Box>
        </VStack>
      </VStack>
    </Box>
  );
};

export default CampusRunLoader;
