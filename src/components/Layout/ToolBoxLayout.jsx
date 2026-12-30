import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import { Menu } from "lucide-react";
import Sidebar from "./Sidebar";
import RegionSelect from "../RegionSelect";
import { useLogout } from "../../hooks/useLogout";
import { session } from "../../services/api";
import { errorMessage } from "../../services/client";
import { getRegion } from "../../services/regions";
import { signedIn } from "../../store/authSlice";

const isNarrow = () => window.innerWidth < 1024;

/** The frame around every page. Waits for the signed-in user, so no page guesses what they may do. */
export default function ToolBoxLayout() {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const logout = useLogout();
  const [error, setError] = useState(null);
  const [isMobile, setIsMobile] = useState(isNarrow);
  const [sidebarOpen, setSidebarOpen] = useState(() => !isNarrow());

  const loadUser = useCallback(
    () => session.getMe().then((me) => dispatch(signedIn(me))).catch((err) => setError(errorMessage(err, "Your account could not be loaded."))),
    [dispatch]
  );
  useEffect(() => {
    if (isAuthenticated && !user) loadUser();
  }, [isAuthenticated, user, loadUser]);

  useEffect(() => {
    // Only on crossing the limit: phones also fire resize when the keyboard opens.
    let narrow = isNarrow();
    const onResize = () => {
      if (isNarrow() === narrow) return;
      narrow = !narrow;
      setIsMobile(narrow);
      setSidebarOpen(!narrow);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (!user) {
    return (
      <div className="layout-waiting">
        {error ? (
          <>
            <p role="alert">{error}</p>
            <button type="button" className="ff-btn ff-btn--primary" onClick={() => { setError(null); loadUser(); }}>Try again</button>
            {/* This region may be down: the others must stay reachable. */}
            <RegionSelect />
            <button type="button" className="ff-btn ff-btn--ghost" onClick={logout}>Log out</button>
          </>
        ) : <div className="ff-spinner" role="status" aria-label="Loading" />}
      </div>
    );
  }

  return (
    <div className={`toolbox-layout ${sidebarOpen ? "sh-sidebar" : "sh-collapsed"} ${isMobile ? "is-mobile" : ""}`}>
      {isMobile && sidebarOpen && <div className="mobile-overlay" onClick={() => setSidebarOpen(false)} />}
      <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen((open) => !open)} onNavigate={() => isMobile && setSidebarOpen(false)} />
      <main className="layout-content">
        {isMobile && (
          <div className="mobile-bar">
            <button type="button" className="menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
            <span className={`mobile-region mobile-region--${getRegion().toLowerCase()}`}>Region: {getRegion()}</span>
          </div>
        )}
        <div className="content-inner"><Outlet /></div>
      </main>
    </div>
  );
}
