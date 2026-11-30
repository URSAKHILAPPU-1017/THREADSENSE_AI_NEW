import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { DashboardLayoutSkeleton } from "./components/DashboardLayoutSkeleton";

const Home = lazy(() => import("@/pages/Home"));
const NotFound = lazy(() => import("@/pages/NotFound"));

function Router() {
  return (
    <Suspense fallback={<DashboardLayoutSkeleton />}>
      <Switch>
        <Route path="/">{() => <Home initialStage="splash" />}</Route>
        <Route path="/login">{() => <Home initialStage="login" />}</Route>
        <Route path="/onboarding">{() => <Home initialStage="onboarding" />}</Route>
        <Route path="/overview">{() => <Home initialView="home" initialStage="app" />}</Route>
        <Route path="/wardrobe">{() => <Home initialView="wardrobe" initialStage="app" />}</Route>
        <Route path="/style-lab">{() => <Home initialView="stylelab" initialStage="app" />}</Route>
        <Route path="/threadview">{() => <Home initialView="threadview" initialStage="app" />}</Route>
        <Route path="/favorites">{() => <Home initialView="favorites" initialStage="app" />}</Route>
        <Route path="/history">{() => <Home initialView="history" initialStage="app" />}</Route>
        <Route path="/weekly-planner">{() => <Home initialView="planner" initialStage="app" />}</Route>
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster theme="dark" position="bottom-right" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
