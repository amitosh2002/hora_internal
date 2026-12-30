import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { session } from "../services/api";
import { demoSession } from "../services/demoApi";
import { signedOut } from "../store/authSlice";

/** Signs out of this region and of the demo server, so the next person on this computer gets neither. */
export const useLogout = () => {
  const dispatch = useDispatch();
  return useCallback(() => {
    session.logout();
    demoSession.logout();
    dispatch(signedOut());
  }, [dispatch]);
};
