import { useCallback } from "react";
import { useToast } from "../components/ui/toastContext";
import { errorMessage } from "../services/client";

/** Run a change and report what really happened. Resolves to whether it worked. */
export const useAction = () => {
  const toast = useToast();
  return useCallback(async (change, success) => {
    try {
      await change();
      toast(success);
      return true;
    } catch (error) {
      toast(errorMessage(error, "That did not work. Nothing was changed."), "error");
      return false;
    }
  }, [toast]);
};
