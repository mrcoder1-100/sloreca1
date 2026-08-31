import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppProvider } from "@/stores/appStore";
import { AuthProvider } from "@/stores/authStore";
import RequireAuth from "@/components/RequireAuth";
import SplashGate from "@/components/SplashGate";
import DashboardLayout from "@/layouts/DashboardLayout";
import Index from "@/pages/Index";
import Channels from "@/pages/Channels";
import ChannelWorkspace from "@/pages/ChannelWorkspace";
import Wiki from "@/pages/Wiki";
import Projects from "@/pages/Projects";
import ProjectDetail from "@/pages/ProjectDetail";
import Meetings from "@/pages/Meetings";
import Notifications from "@/pages/Notifications";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/NotFound";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import MeetingAssistant from "@/pages/MeetingAssistant";
import MeetingMemoryDetail from "@/pages/MeetingMemoryDetail";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <AppProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <SplashGate>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/meeting-assistant" element={<MeetingAssistant />} />
                <Route element={<RequireAuth><DashboardLayout /></RequireAuth>}>
                  <Route path="/" element={<Index />} />
                  <Route path="/channels" element={<Channels />} />
                  <Route path="/channels/:channelId" element={<ChannelWorkspace />} />
                  <Route path="/wiki" element={<Wiki />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/projects/:projectId" element={<ProjectDetail />} />
                  <Route path="/meetings" element={<Meetings />} />
                  <Route path="/meetings/memory/:memoryId" element={<MeetingMemoryDetail />} />
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/settings" element={<Settings />} />
                </Route>
                <Route path="*" element={<NotFound />} />
              </Routes>
            </SplashGate>
          </BrowserRouter>
        </AppProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
