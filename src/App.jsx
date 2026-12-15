import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "@/components/Layout";
import Home from "@/pages/Home";
import Create from "@/pages/Create";
import Job from "@/pages/Job";
import Library from "@/pages/Library";
import Profile from "@/pages/Profile";
import Notifications from "@/pages/Notifications";
import Share from "@/pages/Share";
import Takedown from "@/pages/Takedown";
import { Terms, Privacy, Guidelines } from "@/pages/Legal";
import Admin from "@/pages/admin/Admin";
import NotFound from "@/pages/NotFound";
import { useApp } from "@/lib/AppState";

function RequireAdmin({ children }) {
  const { loading, isAdmin } = useApp();
  if (loading) return null;
  return isAdmin ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/create" element={<Create />} />
        <Route path="/jobs/:id" element={<Job />} />
        <Route path="/library" element={<Library />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/v/:shareId" element={<Share />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/guidelines" element={<Guidelines />} />
        <Route path="/takedown" element={<Takedown />} />
        <Route path="/admin/*" element={<RequireAdmin><Admin /></RequireAdmin>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
