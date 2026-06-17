import { createBrowserRouter } from "react-router-dom";
import { MainLayout } from "../layouts/MainLayout";
import { LandingPage } from "../pages/Landing/LandingPage";
import { RegisterPage } from "../pages/Register/RegisterPage";
import { MyProfilePage } from "../pages/Profile/MyProfilePage";
import { QuestionnairePage } from "../pages/Questionnaire/QuestionnairePage";
import { MatchesPage } from "../pages/Matches/MatchesPage";
import { StatusPage } from "../pages/Status/StatusPage";
import { LoginPage } from "../pages/Login/LoginPage";
import { ChatPage } from "../pages/Chat/ChatPage";
import { ProtectedRoute } from "./ProtectedRoute";



export const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: "register", element: <RegisterPage /> },
      { path: "me", element: <ProtectedRoute><MyProfilePage /></ProtectedRoute> },
      { path: "questionnaire", element: <ProtectedRoute><QuestionnairePage /></ProtectedRoute> },
      { path: "matches", element: <ProtectedRoute><MatchesPage /></ProtectedRoute> },
      { path: "status", element: <ProtectedRoute><StatusPage /></ProtectedRoute> },
      { path: "login", element: <LoginPage /> },
      { path: "chat", element: <ChatPage /> },
    ],
  },
]);
