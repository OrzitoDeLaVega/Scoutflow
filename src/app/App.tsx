import { useState, useEffect, useCallback, Suspense, lazy } from "react";
import type { Coach, CRMStage, Page } from "../types";
import { loadCoaches, loadCoachesSync, saveCoaches, addTracking, getContactAllLast, initDatabase, syncToSQLite, initCoaches } from "../lib/storage";
import { logout as authLogout } from "../services/auth";
import { getEmailConfig } from "../services/email";
import Layout from "../components/layout/Layout";
import LoginPage from "../components/pages/LoginPage";
import ComposeEmailModal from "../components/modals/ComposeEmailModal";
import { ToastBar } from "../components/ui/Toast";
import { currentUserId } from "../services/auth";

const DashboardPage = lazy(() => import("../components/pages/DashboardPage"));
const CoachesPage = lazy(() => import("../components/pages/CoachesPage"));
const OutreachPage = lazy(() => import("../components/pages/OutreachPage"));
const BroadcastPage = lazy(() => import("../components/pages/BroadcastPage"));
const PipelinePage = lazy(() => import("../components/pages/PipelinePage"));
const AnalyticsPage = lazy(() => import("../components/pages/AnalyticsPage"));
const ProfilePage = lazy(() => import("../components/pages/ProfilePage"));
const SettingsPage = lazy(() => import("../components/pages/SettingsPage"));

export default function App() {
  const [loggedIn, setLoggedIn] = useState(() => !!currentUserId());
  const [page, setPage] = useState<Page>("dashboard");
  const [profileVersion, setProfileVersion] = useState(0);
  const [coaches, setCoaches] = useState<Coach[]>(() => loadCoachesSync());
  const [trackingVersion, setTrackingVersion] = useState(0);
  const [emailModalCoach, setEmailModalCoach] = useState<Coach | null>(null);

  useEffect(() => {
    initDatabase().catch(() => {});
    initCoaches().then(c => { if (c.length > 0) setCoaches(c); }).catch(() => {});
  }, []);

  const onEmailSent = useCallback((coachId: string, subject: string) => {
    const all = loadCoaches();
    const c = all.find(cf => cf.id === coachId);
    if (c) addTracking(c, "sent", subject);
    const updated = all.map(cf => cf.id === coachId ? { ...cf, stage: (cf.stage === "Not Contacted" ? "Sent" : cf.stage) as CRMStage, lastContact: new Date().toLocaleDateString() } : cf);
    saveCoaches(updated);
    setCoaches(updated);
    setTrackingVersion(v => v + 1);
    syncToSQLite().catch(() => {});
  }, []);

  useEffect(() => {
    const last = getContactAllLast();
    if (last) {
      const daysSince = Math.floor((Date.now() - new Date(last).getTime()) / 86400000);
      if (daysSince >= 5) setPage("broadcast");
    } else {
      setPage("broadcast");
    }
  }, []);

  const cfg = getEmailConfig();
  const gmailConfigured = !!(cfg.user && cfg.pass);

  if (!loggedIn) return <LoginPage onLogin={() => { setLoggedIn(true); initCoaches().then(c => setCoaches(c)).catch(() => {}); initDatabase().catch(() => {}); }} />;

  const handleLogout = () => { authLogout(); setLoggedIn(false); };

  return (
    <Layout key={profileVersion} page={page} setPage={setPage} onLogout={handleLogout}>
      <Suspense fallback={<div className="flex items-center justify-center h-full text-white/30 text-sm">Loading...</div>}>
        {page === "dashboard" && <DashboardPage key={trackingVersion} setPage={setPage} coaches={coaches} trackingVersion={trackingVersion} />}
        {page === "coaches" && <CoachesPage onSendEmail={setEmailModalCoach} onStageChange={(id, stage) => {
          const updated = coaches.map(c => c.id === id ? { ...c, stage } : c);
          saveCoaches(updated);
          setCoaches(updated);
          syncToSQLite().catch(() => {});
        }} coaches={coaches} />}
        {page === "outreach" && <OutreachPage />}
        {page === "broadcast" && <BroadcastPage coaches={coaches} onEmailSent={onEmailSent} />}
        {page === "pipeline" && <PipelinePage coaches={coaches} />}
        {page === "analytics" && <AnalyticsPage />}
        {page === "profile" && <ProfilePage onProfileSave={() => { setProfileVersion(v => v + 1); syncToSQLite().catch(() => {}); }} />}
        {page === "settings" && <SettingsPage setPage={setPage} />}
      </Suspense>

      {emailModalCoach && (
        <ComposeEmailModal coach={emailModalCoach} onClose={() => setEmailModalCoach(null)} onEmailSent={(s) => onEmailSent(emailModalCoach.id, s)} />
      )}

      <ToastBar />
    </Layout>
  );
}
