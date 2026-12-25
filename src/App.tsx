import { type ReactNode, lazy, Suspense, useEffect, useState } from "react";
import { ContentProvider, useContent } from "./content";
import { MotionProvider } from "./Motion";
import { robotsPolicy, setCanonical } from "./seoPolicy";
import { LoadBoundary, PageLoading, PageError } from "./Deferred";
import { usePath } from "./router";
import { projectSlugFromPath } from "./projectRoutes";
import { parseCommercialPath } from "./commercialConfig";
import { AnalyticsTracker } from "./AnalyticsTracker";
import { SinhalaPage } from "./CreativeExperiences";
import { NotFound, PrivacyPage } from "./UtilityPages";
import GlobalNavigation from "./GlobalNavigation";
import Home, { Contact } from "./Afterimage";
const Work = lazy(() => import("./Editions").then((m) => ({ default: m.Work })));
const About = lazy(() => import("./Editions").then((m) => ({ default: m.About })));
const CommercialPageRoute = lazy(() =>
  import("./CommercialPages").then((m) => ({ default: m.CommercialPageRoute })),
);
const ClientPortal = lazy(() => import("./ClientPortal"));
const Admin = lazy(() => import("./Admin"));
const CaseStudy = lazy(() => import("./CaseStudy"));
const BlogIndex = lazy(() => import("./Blog").then((m) => ({ default: m.BlogIndex })));
const BlogPost = lazy(() => import("./Blog").then((m) => ({ default: m.BlogPost })));
function ThemeApplier() {
  const { theme } = useContent();
  useEffect(() => {
    document.documentElement.style.setProperty("--site-base-accent", theme.accent);
    document.documentElement.dataset.font = theme.font;
    document.documentElement.style.setProperty(
      "--glass-a",
      String((theme.glassOpacity ?? 55) / 100),
    );
    document.documentElement.style.setProperty("--glass-blur", `${theme.glassBlur ?? 16}px`);
    document.documentElement.style.setProperty("--video-dim", String((theme.videoDim ?? 25) / 100));
  }, [theme]);
  return null;
}

function AdminMeta({ children }: { children: ReactNode }) {
  useEffect(() => {
    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const previous = document.title;
    if (robots) robots.content = robotsPolicy(true);
    setCanonical("");
    document.title = "Portfolio Admin";
    return () => {
      if (robots) robots.content = robotsPolicy();
      document.title = previous;
    };
  }, []);
  return children;
}

const isAdminRoute = () => location.hash.startsWith("#/admin");

export default function App() {
  const [admin, setAdmin] = useState(isAdminRoute());
  const path = usePath();
  useEffect(() => {
    const f = () => setAdmin(isAdminRoute());
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  const pathname = path.split("?")[0].replace(/\/+$/, "");
  let slug = "";
  if (pathname.startsWith("/blog/")) {
    try {
      slug = decodeURIComponent(pathname.slice(6));
    } catch {
      slug = pathname.slice(6);
    }
  }
  const project = projectSlugFromPath(path);
  const commercialRoute = parseCommercialPath(pathname);
  const page = admin ? (
    <AdminMeta>
      <Admin />
    </AdminMeta>
  ) : commercialRoute ? (
    <CommercialPageRoute {...commercialRoute} />
  ) : project !== null ? (
    <CaseStudy key={project} slug={project} />
  ) : pathname === "/contact" ? (
    <Contact />
  ) : pathname === "/about" ? (
    <About />
  ) : pathname === "/work" ? (
    <Work />
  ) : pathname === "/blog" ? (
    <BlogIndex />
  ) : slug ? (
    <BlogPost key={slug} slug={slug} />
  ) : pathname === "/si" ? (
    <SinhalaPage />
  ) : pathname === "/client-portal" ? (
    <ClientPortal />
  ) : pathname === "/privacy" ? (
    <PrivacyPage />
  ) : !pathname ? (
    <Home />
  ) : (
    <NotFound />
  );
  const withNav = !admin && pathname !== "/client-portal";
  const publicPage = withNav ? <GlobalNavigation>{page}</GlobalNavigation> : page;
  return (
    <ContentProvider>
      <ThemeApplier />
      {!admin && pathname !== "/client-portal" && <AnalyticsTracker path={path} />}
      <MotionProvider enabled={!admin && pathname !== "/client-portal"}>
        <LoadBoundary key={`${admin ? "admin" : path}`} fallback={<PageError />}>
          <Suspense fallback={<PageLoading />}>{publicPage}</Suspense>
        </LoadBoundary>
      </MotionProvider>
    </ContentProvider>
  );
}
