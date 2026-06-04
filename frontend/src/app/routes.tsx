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



export const router = createBrowserRouter([
  {
    path: "/",
    element: <MainLayout />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: "register", element: <RegisterPage /> },
      { path: "me", element: <MyProfilePage /> },
      { path: "questionnaire", element: <QuestionnairePage /> },
      { path: "matches", element: <MatchesPage /> },
      { path: "status", element: <StatusPage /> },
      { path: "login", element: <LoginPage /> },
      { path: "chat", element: <ChatPage /> },
    ],
  },
]);
