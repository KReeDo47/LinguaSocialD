import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AppProvider, useApp } from "./lib/store";
import { Shell } from "./components/shell";
import { AuthPage } from "./views/Auth";
import { AdminView } from "./views/AdminView";
import { UsersView } from "./modules/users/UsersView";
import { ContentView } from "./modules/content/ContentView";
import { SocialView } from "./modules/social/SocialView";
import { MechanicsView } from "./modules/mechanics/MechanicsView";
import { ReflectionView, TeacherDashboard } from "./modules/reflection/ReflectionView";
import { ModerationView } from "./modules/moderation/ModerationView";
import { Button, Icon } from "./components/ui";
import type { Role } from "./lib/types";

const readHash = () => window.location.hash.replace(/^#\/?/, "").replace(/\/+$/, "");

function useHashRoute(): [string, (r: string) => void] {
  const [route, setRoute] = useState(readHash);
  useEffect(() => {
    const on = () => setRoute(readHash());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const navigate = useCallback((r: string) => {
    window.location.hash = "/" + r;
    window.scrollTo({ top: 0 });
  }, []);
  return [route, navigate];
}

/** «middleware»: карта допустимых ролей по префиксам маршрутов */
function routeAllows(route: string, role: Role): boolean {
  if (route.startsWith("teacher/")) return role === "TEACHER" || role === "ADMIN";
  if (route.startsWith("admin/")) return role === "ADMIN";
  return true; // ученические разделы доступны всем вошедшим (учитель может наблюдать)
}

function Forbidden({ home }: { home: string }) {
  return (
    <div className="anim-pop mx-auto mt-10 max-w-md rounded-xl border-2 border-coral/30 bg-card p-8 text-center">
      <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-coral-soft text-coral">
        <Icon name="shield" size={28} />
      </span>
      <h2 className="mt-4 font-display text-2xl font-black text-ink">403 · Доступ закрыт</h2>
      <p className="mt-2 text-[13.5px] leading-relaxed text-ink-2">
        Этот раздел защищён по роли — проверка выполняется на уровне маршрутизатора
        (в боевом стеке — middleware NextAuth: <code className="rounded bg-paper-2 px-1 font-mono text-[12px]">/teacher/*</code> и{" "}
        <code className="rounded bg-paper-2 px-1 font-mono text-[12px]">/admin/*</code>).
      </p>
      <Button className="mt-5" onClick={() => (window.location.hash = "/" + home)}>
        <Icon name="home" size={15} /> В мой кабинет
      </Button>
    </div>
  );
}

function Router() {
  const { me } = useApp();
  const [route, navigate] = useHashRoute();

  /* дефолтный маршрут при входе */
  useEffect(() => {
    if (!me) return;
    if (!route || !routeAllows(route, me.role) || (me.role === "STUDENT" && (route.startsWith("teacher/") || route.startsWith("admin/")))) {
      const def = me.role === "STUDENT" ? "learn" : me.role === "TEACHER" ? "teacher/dashboard" : "admin/panel";
      if (!route) navigate(def);
    }
  }, [me, route, navigate]);

  if (!me) return <AuthPage navigate={navigate} />;

  const home = me.role === "STUDENT" ? "learn" : me.role === "TEACHER" ? "teacher/dashboard" : "admin/panel";
  if (!routeAllows(route, me.role)) {
    return (
      <Shell route={route} navigate={navigate}>
        <Forbidden home={home} />
      </Shell>
    );
  }

  let page: ReactNode;
  switch (route) {
    case "learn":
      page = <ContentView />;
      break;
    case "teacher/course":
      page = <ContentView teacherMode />;
      break;
    case "social":
      page = <SocialView />;
      break;
    case "progress":
      page = <MechanicsView />;
      break;
    case "reflection":
      page = <ReflectionView />;
      break;
    case "teacher/dashboard":
      page = <TeacherDashboard />;
      break;
    case "teacher/students":
      page = <UsersView />;
      break;
    case "teacher/moderation":
      page = <ModerationView />;
      break;
    case "admin/panel":
      page = <AdminView />;
      break;
    default:
      page = <ContentView />;
  }

  return (
    <Shell route={route} navigate={navigate}>
      <div key={route} className="anim-fade-up">{page}</div>
    </Shell>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Router />
    </AppProvider>
  );
}
