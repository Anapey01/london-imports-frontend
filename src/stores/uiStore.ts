import { create } from 'zustand';

interface UIState {
  isMobileMenuOpen: boolean;
  setMobileMenuOpen: (open: boolean) => void;
  toggleMobileMenu: () => void;
  /** Miss London, the shopping assistant */
  isAssistantOpen: boolean;
  setAssistantOpen: (open: boolean) => void;
  /** A question to send as soon as Miss London opens (from a question chip on a page) */
  assistantPrompt: string | null;
  askAssistant: (question: string) => void;
  clearAssistantPrompt: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  isMobileMenuOpen: false,
  setMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),
  toggleMobileMenu: () => set((state) => ({ isMobileMenuOpen: !state.isMobileMenuOpen })),
  isAssistantOpen: false,
  setAssistantOpen: (open) => set({ isAssistantOpen: open }),
  assistantPrompt: null,
  askAssistant: (question) => set({ isAssistantOpen: true, assistantPrompt: question }),
  clearAssistantPrompt: () => set({ assistantPrompt: null }),
}));
