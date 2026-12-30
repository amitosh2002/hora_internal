import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import heroImg from "../assets/dashboard-hero.png";
import PageHeader from "../components/ui/PageHeader";
import { toolsFor } from "../tools";

export default function DashboardPage() {
  const user = useSelector((state) => state.auth.user);
  return (
    <>
      <div className="dashboard-intro">
        <PageHeader title="Service Control Center" subtitle="Internal tools for running Hora. Check the region in the sidebar before you change anything." />
        <img src={heroImg} alt="" />
      </div>
      <div className="tool-grid">
        {toolsFor(user).map(({ path, label, description, icon: Icon }) => (
          <Link key={path} to={path} className="tool-card">
            <Icon size={20} aria-hidden="true" />
            <h2>{label}</h2>
            <p>{description}</p>
          </Link>
        ))}
      </div>
    </>
  );
}
