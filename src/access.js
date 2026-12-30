// Staff access levels, as defined in the backend's InternalUserModel. The
// server checks every request; these only decide what the app offers.
export const LEVEL = { VIEWER: 100, EDITOR: 200, EDITOR_PLUS: 300, ADMIN: 400, SUPER_ADMIN: 500 };

export const ROLES = [
  { level: LEVEL.VIEWER, label: "Viewer", can: "See services, flags, configuration and chat actions." },
  { level: LEVEL.EDITOR, label: "Editor", can: "Create and change services, flags, configuration and chat actions. See partner codes." },
  { level: LEVEL.EDITOR_PLUS, label: "Editor Plus", can: "Also delete flags and configuration." },
  { level: LEVEL.ADMIN, label: "Admin", can: "Also delete services, set partner discounts and make client demos." },
  { level: LEVEL.SUPER_ADMIN, label: "Super Admin", can: "Also manage staff accounts and reset passwords." },
];

export const roleLabel = (level) => ROLES.find((role) => role.level === level)?.label || `Level ${level}`;
