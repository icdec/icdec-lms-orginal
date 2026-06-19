import { useEffect, useRef } from "react";
import {
  Switch,
  Route,
  Router as WouterRouter,
  useLocation,
  Redirect,
} from "wouter";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import {
  ClerkProvider,
  SignIn,
  SignUp,
  Show,
  useClerk,
  useUser,
} from "@clerk/react";
import { shadcn } from "@clerk/themes";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { queryClient } from "@/lib/queryClient";
import { LanguageProvider } from "@/lib/i18n";

import Home from "@/pages/Home";
import Courses from "@/pages/Courses";
import CourseDetail from "@/pages/CourseDetail";
import Dashboard from "@/pages/Dashboard";
import Learn from "@/pages/Learn";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminCourses from "@/pages/admin/AdminCourses";
import AdminCourseForm from "@/pages/admin/AdminCourseForm";
import AdminUsers from "@/pages/admin/AdminUsers";
import InstructorDashboard from "@/pages/instructor/InstructorDashboard";
import InstructorCourses from "@/pages/instructor/InstructorCourses";
import NotFound from "@/pages/not-found";

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY");
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(359, 79%, 36%)",
    colorForeground: "hsl(224, 71.4%, 4.1%)",
    colorMutedForeground: "hsl(220, 8.9%, 46.1%)",
    colorDanger: "hsl(0, 84.2%, 60.2%)",
    colorBackground: "hsl(0, 0%, 100%)",
    colorInput: "hsl(220, 13%, 91%)",
    colorInputForeground: "hsl(224, 71.4%, 4.1%)",
    colorNeutral: "hsl(220, 13%, 91%)",
    fontFamily: "Inter, sans-serif",
    borderRadius: "0.5rem",
  },
  elements: {
    rootBox: "w-full",
    cardBox:
      "bg-white rounded-2xl w-[440px] max-w-full overflow-hidden shadow-xl",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-gray-900 font-bold",
    headerSubtitle: "text-gray-500",
    socialButtonsBlockButtonText: "text-gray-900 font-medium",
    formFieldLabel: "text-gray-700 font-medium",
    footerActionLink: "text-primary hover:text-primary/80 font-medium",
    footerActionText: "text-primary",
    dividerText: "text-gray-400",
    identityPreviewEditButton: "text-primary",
    formFieldSuccessText: "text-green-600",
    alertText: "text-red-600",
    logoBox: "mb-2",
    logoImage: "h-10 w-auto",
    socialButtonsBlockButton:
      "border border-gray-200 hover:bg-gray-50 transition-colors [&_span]:!text-gray-600 [&_span]:font-medium",
    formButtonPrimary:
      "bg-primary hover:bg-primary/80 text-white font-semibold transition-colors",
    formFieldInput: "border-gray-300 focus:border-primary focus:ring-primary",
    footerAction: "border-t border-gray-100",
    dividerLine: "bg-gray-200",
    alert: "bg-red-50 border border-red-200",
    otpCodeFieldInput: "border-gray-300",
    formFieldRow: "gap-3",
    main: "gap-4",
  },
};

function SignInPage() {
  return (
    <div className='flex min-h-[100dvh] items-center justify-center bg-gradient-to-br from-primary/10 to-cyan-100 px-4'>
      <SignIn
        routing='path'
        path={`${basePath}/sign-in`}
        signUpUrl={`${basePath}/sign-up`}
      />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className='flex min-h-[100dvh] items-center justify-center bg-gradient-to-br from-primary/10 to-cyan-100 px-4'>
      <SignUp
        routing='path'
        path={`${basePath}/sign-up`}
        signInUrl={`${basePath}/sign-in`}
      />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function UserSyncer() {
  const { user, isLoaded } = useUser();
  const syncedRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoaded && user && syncedRef.current !== user.id) {
      syncedRef.current = user.id;
      fetch(`/api/users/me/sync`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: user.emailAddresses[0]?.emailAddress || "",
          firstName: user.firstName,
          lastName: user.lastName,
          imageUrl: user.imageUrl,
        }),
      }).catch(() => {});
    }
  }, [isLoaded, user?.id]);

  return null;
}

function HomeRedirect() {
  return <Home />;
}

function ProtectedRoute({
  component: Component,
}: {
  component: React.ComponentType;
}) {
  return (
    <>
      <Show when='signed-in'>
        <Component />
      </Show>
      <Show when='signed-out'>
        <Redirect to='/sign-in' />
      </Show>
    </>
  );
}

function Router() {
  return (
    <Switch>
      <Route path='/' component={HomeRedirect} />
      <Route path='/sign-in/*?' component={SignInPage} />
      <Route path='/sign-up/*?' component={SignUpPage} />
      <Route path='/courses' component={Courses} />
      <Route path='/courses/:id' component={CourseDetail} />
      <Route path='/dashboard'>
        {() => <ProtectedRoute component={Dashboard} />}
      </Route>
      <Route path='/learn/:courseId'>
        {() => <ProtectedRoute component={Learn} />}
      </Route>

      {/* Instructor routes */}
      <Route path='/instructor'>
        {() => <ProtectedRoute component={InstructorDashboard} />}
      </Route>
      <Route path='/instructor/courses'>
        {() => <ProtectedRoute component={InstructorCourses} />}
      </Route>
      <Route path='/instructor/courses/new'>
        {() => <ProtectedRoute component={AdminCourseForm} />}
      </Route>
      <Route path='/instructor/courses/:id/edit'>
        {() => <ProtectedRoute component={AdminCourseForm} />}
      </Route>

      {/* Admin routes */}
      <Route path='/admin'>
        {() => <ProtectedRoute component={AdminDashboard} />}
      </Route>
      <Route path='/admin/courses'>
        {() => <ProtectedRoute component={AdminCourses} />}
      </Route>
      <Route path='/admin/courses/new'>
        {() => <ProtectedRoute component={AdminCourseForm} />}
      </Route>
      <Route path='/admin/courses/:id/edit'>
        {() => <ProtectedRoute component={AdminCourseForm} />}
      </Route>
      <Route path='/admin/users'>
        {() => <ProtectedRoute component={AdminUsers} />}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <ClerkQueryClientCacheInvalidator />
          <UserSyncer />
          <TooltipProvider>
            <Router />
            <Toaster />
          </TooltipProvider>
        </LanguageProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
