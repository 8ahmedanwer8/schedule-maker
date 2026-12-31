import React from "react";
import { Box, Flex, Text } from "@chakra-ui/react";
import { BRAND } from "../utils/colors";

interface NoticeBannerProps {
  message: string;
}

const NoticeBanner: React.FC<NoticeBannerProps> = ({ message }) => (
  <Flex
    role="alert"
    align="flex-start"
    gap={2.5}
    bg="#FDF2F3"
    border={`1px solid ${BRAND.coral}45`}
    borderLeft={`3px solid ${BRAND.crimson}`}
    borderRadius="8px"
    px={3}
    py={2.5}
  >
    <Box
      mt="5px"
      w="7px"
      h="7px"
      borderRadius="full"
      bg={BRAND.crimson}
      flexShrink={0}
    />
    <Text fontSize="xs" color={BRAND.burgundy} fontWeight="500" lineHeight="1.45">
      {message}
    </Text>
  </Flex>
);

export default NoticeBanner;
