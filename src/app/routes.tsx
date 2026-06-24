import { createBrowserRouter } from "react-router-dom";
import { Root } from "./components/root";
import { LoginView } from "./components/auth/login-view";
import { SignupView } from "./components/auth/signup-view";
import { MainApp } from "./components/main-app";
import { ProtectedAdmin } from "./components/admin/protected-admin";
import { AdminLayout } from "./components/admin/admin-layout";
import { AdminUsers } from "./components/admin/admin-users";
import { AdminAds } from "./components/admin/admin-ads";
import { AdminSubscriptionTiers } from "./components/admin/admin-subscription-tiers";
import { AdminContacts } from "./components/admin/admin-contacts";
import { AdminLogin } from "./components/admin/admin-login";
import { ForgotPasswordView } from "./components/auth/forgot-password-view";
import { ResetPasswordView } from "./components/auth/reset-password-view";
import { ContactUsView } from "./components/auth/contact-us-view";
import { PrivacyView } from "./components/auth/privacy-view";

const router = createBrowserRouter([
  {
    path: "/",
    Component: Root,
  },
  {
    path: "/forgot-password",
    element: <ForgotPasswordView />,
  },
  {
    path: "/reset-password",
    element: <ResetPasswordView />,
  },
  {
    path: "/contact-us",
    element: <ContactUsView />,
  },
  {
    path: "/privacy",
    element: <PrivacyView />,
  },
  {
    path: "/admin/login",
    element: <AdminLogin />,
  },
  {
    path: "/admin",
    element: <ProtectedAdmin />, // guard
    children: [
      {
        element: <AdminLayout />, // layout with sidebar
        children: [
          { index: true, element: <AdminUsers /> },
          { path: "users", element: <AdminUsers /> },
          { path: "ads", element: <AdminAds /> },
          { path: "subscriptions", element: <AdminSubscriptionTiers /> },
          { path: "contacts", element: <AdminContacts /> },
        ],
      },
    ],
  },
]);

export default router;
