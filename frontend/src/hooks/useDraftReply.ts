import { useMutation } from '@tanstack/react-query';
import { requestDraft } from '../api/drafts';

export function useDraftReply() {
  return useMutation({
    mutationFn: requestDraft,
    retry: false,
  });
}
