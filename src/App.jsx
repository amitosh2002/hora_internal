import { Provider } from "react-redux";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ToolBoxLayout from "./components/Layout/ToolBoxLayout";
import ToastProvider from "./components/ui/ToastProvider";
import ChatActionsPage from "./pages/ChatActionsPage";
import ConfigPage from "./pages/ConfigPage";
import DashboardPage from "./pages/DashboardPage";
import DemosPage from "./pages/DemosPage";
import FeatureFlagsPage from "./pages/FeatureFlagsPage";
import LoginPage from "./pages/LoginPage";
import PartnerCodesPage from "./pages/PartnerCodesPage";
import ServicesPage from "./pages/ServicesPage";
import StaffPage from "./pages/StaffPage";
import store from "./store/store";
import "./styles/main.scss";
import "./styles/ui.scss";

export default function App() {
  return (
    <Provider store={store}>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<ToolBoxLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/featureflag" element={<FeatureFlagsPage />} />
              <Route path="/config" element={<ConfigPage />} />
              <Route path="/chat-actions" element={<ChatActionsPage />} />
              <Route path="/partner-codes" element={<PartnerCodesPage />} />
              <Route path="/demos" element={<DemosPage />} />
              <Route path="/onboarding" element={<StaffPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </Provider>
  );
}
