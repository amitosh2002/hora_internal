import { useCallback, useEffect, useState } from "react";
import api from "../services/api";
import { errorMessage } from "../services/client";

/**
 * A list from the server. A failed load is an error with a retry, never an
 * empty list. `enabled: false` waits (for example for a login).
 */
export const useList = (path, { client = api, pick = (data) => data.data, enabled = true } = {}) => {
  const [state, setState] = useState({ items: [], loading: true, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!enabled) return undefined;
    let current = true;
    client
      .get(path)
      .then(({ data }) => current && setState({ items: pick(data) || [], loading: false, error: null }))
      .catch((error) => current && setState((s) => ({ ...s, loading: false, error: errorMessage(error, "This list could not be loaded.") })));
    return () => {
      current = false;
    };
    // `pick` is written inline by callers; it does not change what is loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, path, enabled, attempt]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const retry = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    reload();
  }, [reload]);

  return { ...state, reload, retry };
};
