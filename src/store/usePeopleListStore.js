import { create } from "zustand";

export const usePeopleListStore = create((set) => ({
  hasArchived: false,
  hasArchivedExternal: false,
  hasArchivedPhotos: false,

  setHasArchived: (status) => set({ hasArchived: status }),
  setHasArchivedExternal: (status) => set({ hasArchivedExternal: status }),
  setHasArchivedPhotos: (status) => set({ hasArchivedPhotos: status }),

  refreshArchiveStatus: async () => {
    const [all, external, trashedPhotos] = await Promise.all([
      window.peopleAPI.getAll(),
      window.externalAPI.getAll(),
      window.photoAPI.getTrashed(),
    ]);
    set({
      hasArchived: all.some((p) => p.archived),
      hasArchivedExternal: external.some((e) => e.archived),
      hasArchivedPhotos: (trashedPhotos || []).length > 0,
    });
  },
}));
