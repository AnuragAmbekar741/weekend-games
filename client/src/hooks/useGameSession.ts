import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getGameSnapshot, postGameAnswer, postGameStart } from "../api/gameApi";
import { GAME_QUERY_KEY } from "../query/gameQueryKey";
import type { AnswerKind } from "../types/answer";

export function useGameSession() {
  const queryClient = useQueryClient();

  const gameQuery = useQuery({
    queryKey: GAME_QUERY_KEY,
    queryFn: getGameSnapshot,
    enabled: false,
  });

  const startMutation = useMutation({
    mutationFn: postGameStart,
    onSuccess: (snapshot) => {
      queryClient.setQueryData(GAME_QUERY_KEY, snapshot);
    },
  });

  const answerMutation = useMutation({
    mutationFn: postGameAnswer,
    onSuccess: (snapshot) => {
      queryClient.setQueryData(GAME_QUERY_KEY, snapshot);
    },
  });

  const submitAnswer = (answer: AnswerKind) =>
    answerMutation.mutateAsync(answer);

  return {
    gameQuery,
    startMutation,
    answerMutation,
    submitAnswer,
  };
}
