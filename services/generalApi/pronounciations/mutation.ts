/* eslint-disable @typescript-eslint/no-explicit-any */
 import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getPronunciationList, getPronunciationById, addPronunciation, pronunciationFeedback } from "./api";
import { refreshParaPointsQueries } from "@/lib/points/refreshParaPointsQueries";

export function useGetAllPronunciation() {
  return useQuery({
    queryKey: ['getAllPronunciation'],
    queryFn: () => getPronunciationList(),
    refetchOnMount: true,
    enabled: true,
    refetchOnWindowFocus: false,
  });
}
export function useGetPronunciationById(id: string) {
  return useQuery({
    queryKey: ['getPronunciationById', id],
    queryFn: () => getPronunciationById(id),
    refetchOnMount: true,
    enabled: !!id,
    refetchOnWindowFocus: false,
  });
}

export function useAddPronunciation() {
  return useQuery({
    queryKey: ['addPronunciation'],
    queryFn: (payload: Record<string, any>) => addPronunciation(payload),
    refetchOnMount: true,
    enabled: true,
    refetchOnWindowFocus: false,
  });
}

// getPronunciationFeedback
export function usePronunciationFeedback() {
  const queryClient = useQueryClient();
  return useMutation({
   mutationFn: ({ id, payload }: { id: string; payload: FormData }) =>
      pronunciationFeedback(id, payload),
    onSuccess: async (data) => {
      await refreshParaPointsQueries(queryClient, data?.data?.pointsAwardStatus);
      return data;
    },
    onError: (error) => {
      // Handle error (e.g., show an error message)
      console.error("Error submitting feedback:", error);
    },
  });
}