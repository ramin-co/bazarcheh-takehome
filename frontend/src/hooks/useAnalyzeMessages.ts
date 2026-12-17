import { useMutation } from '@tanstack/react-query';
import { analyzeMessages } from '../api/analysis';

export function useAnalyzeMessages() {
  return useMutation({
    mutationFn: analyzeMessages,
    retry: false,
  });
}
