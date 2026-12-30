import { useSelector } from "react-redux";

/** Whether the signed-in staff member has at least this access level. */
export const useCan = (level) => useSelector((state) => (state.auth.user?.accessType || 0) >= level);
