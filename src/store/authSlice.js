import { createSlice } from "@reduxjs/toolkit";
import { session } from "../services/api";

const authSlice = createSlice({
  name: "auth",
  // user is loaded from the server when a saved login is reopened (see ToolBoxLayout).
  initialState: () => ({ isAuthenticated: session.hasSession(), user: null }),
  reducers: {
    signedIn: (state, action) => {
      state.isAuthenticated = true;
      state.user = action.payload;
    },
    signedOut: (state) => {
      state.isAuthenticated = false;
      state.user = null;
    },
  },
});

export const { signedIn, signedOut } = authSlice.actions;
export default authSlice.reducer;
