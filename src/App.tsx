import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { LanguageProvider } from "@/context/LanguageContext";
import { ConnectivityProvider } from "@/context/ConnectivityContext";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ConnectivityBanner } from "@/components/ConnectivityBanner";
import Index from "./pages/Index";
import Assistant from "./pages/Assistant";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <LanguageProvider>
      <ConnectivityProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-background">
              <ConnectivityBanner />
              <Header />
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/assistant" element={<Assistant />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
              <Footer />
            </div>
          </BrowserRouter>
        </TooltipProvider>
      </ConnectivityProvider>
    </LanguageProvider>
  </QueryClientProvider>
);

export default App;
