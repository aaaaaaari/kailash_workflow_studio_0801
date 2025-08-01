import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type { Gateway, GatewayHealth, GatewayMetrics } from '@/types/gateway';

interface GatewayState {
  // State
  gateways: Gateway[];
  selectedGateway: Gateway | null;
  gatewayHealth: Record<string, GatewayHealth>;
  gatewayMetrics: Record<string, GatewayMetrics[]>;
  loading: boolean;
  error: string | null;
  
  // Actions
  setGateways: (gateways: Gateway[]) => void;
  addGateway: (gateway: Gateway) => void;
  updateGateway: (gatewayId: string, updates: Partial<Gateway>) => void;
  removeGateway: (gatewayId: string) => void;
  selectGateway: (gateway: Gateway | null) => void;
  setGatewayHealth: (gatewayId: string, health: GatewayHealth) => void;
  setGatewayMetrics: (gatewayId: string, metrics: GatewayMetrics[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  gateways: [],
  selectedGateway: null,
  gatewayHealth: {},
  gatewayMetrics: {},
  loading: false,
  error: null,
};

export const useGatewayStore = create<GatewayState>()(
  devtools(
    (set) => ({
      ...initialState,

      setGateways: (gateways) => set({ gateways }),

      addGateway: (gateway) =>
        set((state) => ({
          gateways: [...state.gateways, gateway],
        })),

      updateGateway: (gatewayId, updates) =>
        set((state) => ({
          gateways: state.gateways.map((g) =>
            g.id === gatewayId ? { ...g, ...updates } : g
          ),
          selectedGateway:
            state.selectedGateway?.id === gatewayId
              ? { ...state.selectedGateway, ...updates }
              : state.selectedGateway,
        })),

      removeGateway: (gatewayId) =>
        set((state) => ({
          gateways: state.gateways.filter((g) => g.id !== gatewayId),
          selectedGateway:
            state.selectedGateway?.id === gatewayId ? null : state.selectedGateway,
        })),

      selectGateway: (gateway) => set({ selectedGateway: gateway }),

      setGatewayHealth: (gatewayId, health) =>
        set((state) => ({
          gatewayHealth: {
            ...state.gatewayHealth,
            [gatewayId]: health,
          },
        })),

      setGatewayMetrics: (gatewayId, metrics) =>
        set((state) => ({
          gatewayMetrics: {
            ...state.gatewayMetrics,
            [gatewayId]: metrics,
          },
        })),

      setLoading: (loading) => set({ loading }),

      setError: (error) => set({ error }),

      reset: () => set(initialState),
    }),
    {
      name: 'gateway-store',
    }
  )
);