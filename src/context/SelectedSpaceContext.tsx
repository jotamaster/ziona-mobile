import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useAuth } from "@/context/AuthContext";
import type { SpaceDto } from "@/lib/api/dto";
import { UnauthorizedError } from "@/lib/api/client";
import { getSpaces } from "@/lib/api/spaces";
import {
  readSelectedSpaceIdFromStorage,
  resolveSelectedSpaceId,
  writeSelectedSpaceIdToStorage,
} from "@/lib/spaces/selected-space-storage";

export type RefreshSpacesOptions = { silent?: boolean };

type SelectedSpaceContextValue = {
  spaces: SpaceDto[];
  selectedSpaceId: string | null;
  selectedSpace: SpaceDto | null;
  loading: boolean;
  hydrated: boolean;
  setSelectedSpaceId: (id: string) => void;
  refreshSpaces: (opts?: RefreshSpacesOptions) => Promise<void>;
};

const SelectedSpaceContext = createContext<SelectedSpaceContextValue | null>(null);

export function SelectedSpaceProvider({ children }: { children: ReactNode }) {
  const { accessToken, signOut } = useAuth();
  const [spaces, setSpaces] = useState<SpaceDto[]>([]);
  const [selectedSpaceId, setSelectedSpaceIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  const applySpaces = useCallback(async (list: SpaceDto[]) => {
    setSpaces(list);
    const stored = await readSelectedSpaceIdFromStorage();
    const next = resolveSelectedSpaceId(list, stored);
    setSelectedSpaceIdState(next);
    await writeSelectedSpaceIdToStorage(next);
  }, []);

  const refreshSpaces = useCallback(
    async (opts?: RefreshSpacesOptions) => {
      if (!accessToken) return;
      const silent = opts?.silent ?? false;
      if (!silent) setLoading(true);
      try {
        const list = await getSpaces(accessToken);
        await applySpaces(list);
      } catch (e) {
        if (e instanceof UnauthorizedError) {
          await signOut();
          return;
        }
        console.warn(e);
      } finally {
        if (!silent) setLoading(false);
        setHydrated(true);
      }
    },
    [accessToken, applySpaces, signOut],
  );

  useEffect(() => {
    if (!accessToken) {
      setSpaces([]);
      setSelectedSpaceIdState(null);
      setLoading(false);
      setHydrated(false);
      return;
    }
    void refreshSpaces({ silent: false });
  }, [accessToken, refreshSpaces]);

  const setSelectedSpaceId = useCallback((id: string) => {
    if (!spaces.some((s) => s.id === id)) return;
    setSelectedSpaceIdState(id);
    void writeSelectedSpaceIdToStorage(id);
  }, [spaces]);

  const selectedSpace = useMemo(() => {
    if (selectedSpaceId == null) return null;
    return spaces.find((s) => s.id === selectedSpaceId) ?? null;
  }, [spaces, selectedSpaceId]);

  const value = useMemo(
    () => ({
      spaces,
      selectedSpaceId,
      selectedSpace,
      loading,
      hydrated,
      setSelectedSpaceId,
      refreshSpaces,
    }),
    [spaces, selectedSpaceId, selectedSpace, loading, hydrated, setSelectedSpaceId, refreshSpaces],
  );

  return <SelectedSpaceContext.Provider value={value}>{children}</SelectedSpaceContext.Provider>;
}

export function useSelectedSpace(): SelectedSpaceContextValue {
  const ctx = useContext(SelectedSpaceContext);
  if (!ctx) {
    throw new Error("useSelectedSpace must be used within SelectedSpaceProvider");
  }
  return ctx;
}
