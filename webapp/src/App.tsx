import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { AppLayout } from "./components/layout/AppLayout";
import CommandCenter from "./pages/CommandCenter";
import OpportunityScanner from "./pages/OpportunityScanner";
import BidPipeline from "./pages/BidPipeline";
import ProposalWorkspace from "./pages/ProposalWorkspace";
import ApprovalQueue from "./pages/ApprovalQueue";
import DocumentVault from "./pages/DocumentVault";
import Compliance from "./pages/Compliance";
import CalendarPage from "./pages/CalendarPage";
import AgentLogs from "./pages/AgentLogs";
import AutomationsPage from "./pages/automations/AutomationsPage";
import SearchBidsPage from "./pages/SearchBidsPage";
import TeamAccess from "./pages/TeamAccess";
import Admin from "./pages/Admin";
import ProfileSettings from "./pages/ProfileSettings";
import MessagesPage from "./pages/MessagesPage";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<CommandCenter />} />
              <Route path="/scanner" element={<OpportunityScanner />} />
              <Route path="/pipeline" element={<BidPipeline />} />
              <Route path="/proposals" element={<ProposalWorkspace />} />
              <Route path="/proposals/:id" element={<ProposalWorkspace />} />
              <Route path="/approvals" element={<ApprovalQueue />} />
              <Route path="/vault" element={<DocumentVault />} />
              <Route path="/compliance" element={<Compliance />} />
              <Route path="/calendar" element={<CalendarPage />} />
              <Route path="/agents" element={<AgentLogs />} />
              <Route path="/automations" element={<AutomationsPage />} />
              <Route path="/search-bids" element={<SearchBidsPage />} />
              <Route path="/team" element={<TeamAccess />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/settings/profile" element={<ProfileSettings />} />
              <Route path="/messages" element={<MessagesPage />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
