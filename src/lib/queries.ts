"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";
import {
  asList,
  toAddress,
  toCustomerOffer,
  toMessage,
  toPrice,
  toRequest,
  toSettings,
  toTailorOffer,
  toTailorProfile,
  toUser,
} from "./normalize";

/** The API has no push channel, so live screens poll. */
const FAST = 4_000;
const SLOW = 15_000;

const list = async <T>(path: string, map: (v: unknown) => T, query?: Record<string, string | number | undefined>) =>
  asList(await api(path, { query })).map(map);

export const useMe = () => useQuery({ queryKey: ["me"], queryFn: async () => toUser(await api("me")), staleTime: 60_000 });

export const useAddresses = () =>
  useQuery({ queryKey: ["addresses"], queryFn: () => list("me/addresses", toAddress) });

export const useRequests = () =>
  useQuery({
    queryKey: ["requests"],
    queryFn: () => list("requests", toRequest, { limit: 100 }),
    refetchInterval: SLOW,
  });

export const useRequest = (id: string) =>
  useQuery({
    queryKey: ["request", id],
    queryFn: async () => toRequest(await api(`requests/${encodeURIComponent(id)}`)),
    refetchInterval: FAST,
  });

export const useRequestOffers = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: ["request-offers", id],
    queryFn: () => list(`requests/${encodeURIComponent(id)}/offers`, toCustomerOffer),
    refetchInterval: FAST,
    enabled,
  });

export const useMessages = (id: string, live: boolean) =>
  useQuery({
    queryKey: ["messages", id],
    queryFn: () => list(`requests/${encodeURIComponent(id)}/messages`, toMessage, { limit: 100 }),
    refetchInterval: live ? FAST : false,
  });

export const useTailorProfile = () =>
  useQuery({
    queryKey: ["tailor-profile"],
    queryFn: async () => {
      try {
        return toTailorProfile(await api("tailors/me/profile"));
      } catch (error) {
        // Not applied yet is a normal state, not a failure.
        if ((error as { status?: number }).status === 404) return null;
        throw error;
      }
    },
    refetchInterval: SLOW,
  });

export const useTailorOffers = () =>
  useQuery({
    queryKey: ["tailor-offers"],
    queryFn: () => list("tailors/me/offers", toTailorOffer, { limit: 100 }),
    refetchInterval: FAST,
  });

export const useOffer = (id: string) =>
  useQuery({
    queryKey: ["offer", id],
    queryFn: async () => toTailorOffer(await api(`offers/${encodeURIComponent(id)}`)),
    refetchInterval: SLOW,
  });

export const usePrices = () =>
  useQuery({ queryKey: ["prices"], queryFn: () => list("tailors/me/prices", toPrice) });

export const useAdminTailors = () =>
  useQuery({
    queryKey: ["admin-tailors"],
    queryFn: () => list("admin/tailors", toTailorProfile, { limit: 100 }),
    refetchInterval: SLOW,
  });

export const useAdminRequests = (offset = 0, limit = 20) =>
  useQuery({
    queryKey: ["admin-requests", offset, limit],
    queryFn: () => list("admin/requests", toRequest, { limit, offset }),
    refetchInterval: SLOW,
  });

export const useSettings = () =>
  useQuery({ queryKey: ["settings"], queryFn: async () => toSettings(await api("admin/settings")) });

/**
 * A write that refreshes the listed queries when it succeeds.
 *
 * Put success effects in `onDone`, not in `mutate(..., { onSuccess })`: the
 * refreshed data often removes the component that started the write, and
 * per-call callbacks are dropped once it unmounts.
 */
export function useAction<V>(
  run: (variables: V) => Promise<unknown>,
  invalidate: string[],
  onDone?: (variables: V) => void,
) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (_data, variables) => {
      onDone?.(variables);
      return Promise.all(invalidate.map((key) => client.invalidateQueries({ queryKey: [key] })));
    },
  });
}
