import React, { useState } from "react";
import {
  Box,
  VStack,
  HStack,
  Text,
  Input,
  Textarea,
  Button,
  Divider,
  Collapse,
  Spinner,
  Badge,
} from "@chakra-ui/react";
import { api } from "../api";
import { BRAND } from "../utils/colors";
import { useAppToast } from "./ToastProvider";
import NoticeBanner from "./NoticeBanner";

interface Comment {
  author_name: string;
  comment: string;
  created_at: string;
  timeAgo: string;
}

const CommentSection: React.FC = () => {
  const [comments, setComments] = useState<Comment[]>([]);
  const [authorName, setAuthorName] = useState("");
  const [newComment, setNewComment] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useAppToast();

  const loadComments = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get("/api/comments");
      if (response.data.success) {
        setComments(response.data.comments);
      }
    } catch (err) {
      setError("Failed to load comments");
      console.error("Error loading comments:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadClick = () => {
    if (!isOpen) {
      setIsOpen(true);
      loadComments();
    } else {
      setIsOpen(false);
    }
  };

  const handleSubmit = async () => {
    if (!authorName.trim()) {
      toast({
        title: "Please enter your name",
        status: "warning",
        duration: 2000,
      });
      return;
    }

    if (!newComment.trim()) {
      toast({
        title: "Comment cannot be empty",
        status: "warning",
        duration: 2000,
      });
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post("/api/comments", {
        name: authorName.trim(),
        comment: newComment,
      });

      if (response.data.success) {
        toast({
          title: "Feedback posted!",
          status: "success",
          duration: 2000,
        });
        setNewComment("");
        loadComments();
      }
    } catch (err: any) {
      const message = err.response?.data?.error || "Failed to post comment";
      toast({
        title: "Error",
        description: message,
        status: "error",
        duration: 3000,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      width="100%"
      maxW="820px"
      mx="auto"
      mt={6}
      p={4}
      bg="white"
      borderRadius="12px"
      border={`1px solid ${BRAND.border}`}
    >
      <VStack spacing={4} align="stretch">
        <HStack justify="space-between" align="center">
          <Text fontSize="sm" fontWeight="700" color={BRAND.ink}>
            Feedback &amp; suggestions
          </Text>
          <Button
            size="xs"
            variant="outline"
            borderColor={BRAND.border}
            color={BRAND.ink}
            _hover={{ bg: BRAND.blush }}
            onClick={handleLoadClick}
          >
            {isOpen ? "Hide" : "Leave feedback"}
          </Button>
        </HStack>

        <Collapse in={isOpen} animateOpacity>
          <VStack spacing={4} align="stretch">
            <Box
              p={3}
              borderRadius="8px"
              bg="#FCF9FA"
              border={`1px solid ${BRAND.border}`}
            >
              <VStack spacing={2.5} align="stretch">
                <Input
                  placeholder="Your name"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value.slice(0, 40))}
                  maxLength={40}
                  size="sm"
                  bg="white"
                  borderColor={BRAND.border}
                  _focus={{
                    borderColor: BRAND.coral,
                    boxShadow: `0 0 0 1px ${BRAND.coral}`,
                  }}
                />
                <Textarea
                  placeholder="Say hello!"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value.slice(0, 300))}
                  maxLength={300}
                  size="sm"
                  bg="white"
                  borderColor={BRAND.border}
                  _focus={{
                    borderColor: BRAND.coral,
                    boxShadow: `0 0 0 1px ${BRAND.coral}`,
                  }}
                  resize="none"
                  rows={3}
                />
                <HStack justify="flex-end">
                  <Button
                    size="xs"
                    px={4}
                    bg={BRAND.coral}
                    color="white"
                    _hover={{ bg: BRAND.coralHover }}
                    onClick={handleSubmit}
                    isLoading={submitting}
                    loadingText="Posting..."
                    isDisabled={!authorName.trim() || !newComment.trim() || submitting}
                  >
                    Post
                  </Button>
                </HStack>
              </VStack>
            </Box>

            <Divider borderColor={BRAND.border} />

            {loading ? (
              <HStack justify="center" py={4}>
                <Spinner size="sm" color={BRAND.coral} />
                <Text fontSize="sm" color={BRAND.mutedInk}>
                  Loading comments...
                </Text>
              </HStack>
            ) : error ? (
              <NoticeBanner message={error} />
            ) : comments.length === 0 ? (
              <Box textAlign="center" py={4} color={BRAND.mutedInk}>
                <Text fontSize="sm">0 comments loaded</Text>
              </Box>
            ) : (
              <VStack spacing={2.5} align="stretch" maxH="340px" overflowY="auto">
                {comments.map((comment, index) => (
                  <Box
                    key={index}
                    p={3}
                    borderRadius="8px"
                    bg="#FCF9FA"
                    border={`1px solid ${BRAND.border}`}
                  >
                    <HStack justify="space-between" mb={1.5}>
                      <HStack spacing={2}>
                        <Badge
                          bg={BRAND.blush}
                          color={BRAND.burgundy}
                          fontSize="10px"
                          borderRadius="full"
                          px={2}
                        >
                          {comment.author_name || "Anonymous"}
                        </Badge>
                        <Text fontSize="xs" color={BRAND.mutedInk}>
                          {comment.timeAgo}
                        </Text>
                      </HStack>
                    </HStack>
                    <Text fontSize="sm" color={BRAND.ink}>
                      {comment.comment}
                    </Text>
                  </Box>
                ))}
              </VStack>
            )}
          </VStack>
        </Collapse>
      </VStack>
    </Box>
  );
};

export default CommentSection;
