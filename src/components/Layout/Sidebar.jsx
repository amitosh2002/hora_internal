import { Home, LogOut, PanelLeftClose, User, Zap } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Link, NavLink } from "react-router-dom";
import RegionSelect from "../RegionSelect";
import { roleLabel } from "../../access";
import { session } from "../../services/api";
import { getRegion } from "../../services/regions";
import { signedOut } from "../../store/authSlice";
import { toolsFor } from "../../tools";

export default function Sidebar({ isOpen, onToggle, onNavigate }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const region = getRegion();

  const logout = () => {
    session.logout();
    dispatch(signedOut());
  };

  return (
    <aside className={`sidebar ${isOpen ? "open" : "collapsed"}`}>
      <div className="sidebar-header">
        {isOpen && (
          <Link to="/" className="logo">
            <span className="logo-icon"><Zap size={22} fill="white" /></span>
            <span className="logo-text">Hora ToolBox</span>
          </Link>
        )}
        <button type="button" className="toggle-btn" onClick={onToggle} aria-expanded={isOpen} aria-label="Sidebar"><PanelLeftClose size={20} /></button>
      </div>

      <div className="region-switcher">
        {isOpen ? <RegionSelect /> : <div className={`region-mini-badge region-mini-badge--${region.toLowerCase()}`} title={`Region: ${region}`}>{region.charAt(0)}</div>}
      </div>

      <nav className="sidebar-nav" aria-label="Tools">
        {[{ path: "/", label: "Dashboard", icon: Home }, ...toolsFor(user)].map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} end className="nav-item" title={isOpen ? undefined : label} aria-label={label} onClick={onNavigate}>
            <Icon size={18} />
            {isOpen && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        {isOpen && (
          <>
            <span className="user-avatar"><User size={18} /></span>
            <div className="user-info">
              <p className="user-name">{user.name}</p>
              <p className="user-role">{roleLabel(user.accessType)}</p>
            </div>
          </>
        )}
        <button type="button" className="logout-btn" onClick={logout} aria-label="Log out" title="Log out"><LogOut size={16} /></button>
      </div>
    </aside>
  );
}
