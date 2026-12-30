import { Database, MessageSquare, MonitorPlay, Settings, Sliders, TicketPercent, Users } from "lucide-react";
import { LEVEL } from "./access";

/** Every tool, for the sidebar and the dashboard. */
export const TOOLS = [
  { path: "/services", label: "Service Management", icon: Settings, description: "The services projects can use, and whether each is free or paid." },
  { path: "/featureflag", label: "Feature Flags", icon: Sliders, description: "Turn platform features on and off without a deployment." },
  { path: "/config", label: "Key-Value Pairs", icon: Database, description: "Platform-wide settings and limits." },
  { path: "/chat-actions", label: "Chat Actions", icon: MessageSquare, description: "The slash commands people can use in chat." },
  { path: "/partner-codes", label: "Partner Discounts", icon: TicketPercent, description: "Partner codes and the discount each takes off invoices.", minLevel: LEVEL.EDITOR },
  { path: "/demos", label: "Client Demos", icon: MonitorPlay, description: "Make and end private demo workspaces for clients.", minLevel: LEVEL.ADMIN },
  { path: "/onboarding", label: "Staff & Access", icon: Users, description: "What each access level can do, and who has it." },
];

export const toolsFor = (user) => TOOLS.filter((tool) => (user?.accessType || 0) >= (tool.minLevel || 0));
