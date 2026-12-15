import { NavLink, Route, Routes } from "react-router-dom";
import { cx } from "@/components/ui";
import Overview from "./Overview";
import Styles from "./Styles";
import SettingsPanel from "./SettingsPanel";
import Credits from "./Credits";
import Safety from "./Safety";
import Setup from "./Setup";

const TABS = [
  ["", "Jobs & costs"],
  ["styles", "Styles"],
  ["settings", "Settings"],
  ["credits", "Credits"],
  ["safety", "Safety"],
  ["setup", "Setup"],
];

export default function Admin() {
  return (
    <div>
      <h1 className="font-display text-h2">Admin</h1>
      <nav className="mt-4 flex gap-1 overflow-x-auto border-b border-line" aria-label="Admin">
        {TABS.map(([to, label]) => (
          <NavLink key={to} to={to} end className={({ isActive }) => cx("focus-ring whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold",
            isActive ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink")}>{label}</NavLink>
        ))}
      </nav>
      <div className="mt-6">
        <Routes>
          <Route index element={<Overview />} />
          <Route path="styles" element={<Styles />} />
          <Route path="settings" element={<SettingsPanel />} />
          <Route path="credits" element={<Credits />} />
          <Route path="safety" element={<Safety />} />
          <Route path="setup" element={<Setup />} />
        </Routes>
      </div>
    </div>
  );
}
