import VocabularyCheckout, { VocabularyGate } from "./pages/VocabularyCheckout";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import { Navigate } from "react-router-dom";
import NotFound from "./pages/NotFound";
import Pricing from "./pages/Pricing";
import Programs from "./pages/Programs";
import ArabicClasses from "./pages/ArabicClasses";
import IslamicStudies from "./pages/IslamicStudies";
import QuranClasses from "./pages/QuranClasses";
import Curriculum from "./pages/Curriculum";
import About from "./pages/About";
import Contact from "./pages/Contact";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import RefundPolicy from "./pages/RefundPolicy";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { AppShell } from "@/components/app/AppShell";
import AuthCallback from "@/pages/auth/AuthCallback";
import ResetPassword from "@/pages/auth/ResetPassword";
import StudentDashboard from "@/pages/app/StudentDashboard";
import CoursesPage from "@/pages/app/CoursesPage";
import CourseDetailPage from "@/pages/app/CourseDetailPage";
import WordsPage from "@/pages/app/WordsPage";
import WordDetailPage from "@/pages/app/WordDetailPage";
import ProgressPage from "@/pages/app/ProgressPage";
import TeacherDashboard from "@/pages/teacher/TeacherDashboard";
import TeacherCoursesPage from "@/pages/teacher/TeacherCoursesPage";
import TeacherCourseEditorPage from "@/pages/teacher/TeacherCourseEditorPage";
import TeacherLessonEditorPage from "@/pages/teacher/TeacherLessonEditorPage";
import TeacherLiveClassesPage from "@/pages/teacher/TeacherLiveClassesPage";
import TeacherLiveStudioPage from "@/pages/teacher/TeacherLiveStudioPage";
import TeacherRecordingsPage from "@/pages/teacher/TeacherRecordingsPage";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminTeachersPage from "@/pages/admin/AdminTeachersPage";
import AdminUsersPage from "@/pages/admin/AdminUsersPage";
import AdminCoursesPage from "@/pages/admin/AdminCoursesPage";
import AdminLiveClassesPage from "@/pages/admin/AdminLiveClassesPage";
import AdminRecordingsPage from "@/pages/admin/AdminRecordingsPage";
import MobileApp from "@/pages/MobileApp";
import AccountDeletion from "@/pages/AccountDeletion";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/auth/callback" element={<AuthCallback />} />
            <Route path="/auth/reset-password" element={<ResetPassword />} />
            <Route path="/dashboard/*" element={<Navigate to="/app" replace />} />
            <Route path="/checkout/quranic-700" element={<VocabularyCheckout />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/programs" element={<Programs />} />
            <Route path="/curriculum" element={<Curriculum />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/mobile-app" element={<MobileApp />} />
            <Route path="/arabic-classes" element={<ArabicClasses />} />
            <Route path="/islamic-studies" element={<IslamicStudies />} />
            <Route path="/quran-classes" element={<QuranClasses />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms" element={<TermsOfService />} />
            <Route path="/refund-policy" element={<RefundPolicy />} />
            <Route path="/account-deletion" element={<AccountDeletion />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<AppShell />}>
                <Route path="/app" element={<StudentDashboard />} />
                <Route path="/app/courses" element={<CoursesPage />} />
                <Route path="/app/courses/:courseId" element={<CourseDetailPage />} />
                <Route element={<VocabularyGate />}>
                <Route path="/app/words" element={<WordsPage />} />
                <Route path="/app/words/:wordId" element={<WordDetailPage />} />
                </Route>
                <Route path="/app/progress" element={<ProgressPage />} />
              </Route>
            </Route>
            <Route element={<ProtectedRoute roles={["teacher", "super_admin"]} />}>
              <Route element={<AppShell />}>
                <Route path="/teacher" element={<TeacherDashboard />} />
                <Route path="/teacher/courses" element={<TeacherCoursesPage />} />
                <Route path="/teacher/courses/:courseId" element={<TeacherCourseEditorPage />} />
                <Route path="/teacher/courses/:courseId/lessons/new" element={<TeacherLessonEditorPage />} />
                <Route path="/teacher/courses/:courseId/lessons/:lessonId" element={<TeacherLessonEditorPage />} />
                <Route path="/teacher/live-classes" element={<TeacherLiveClassesPage />} />
                <Route path="/teacher/live-classes/:classId" element={<TeacherLiveStudioPage />} />
                <Route path="/teacher/recordings" element={<TeacherRecordingsPage />} />
              </Route>
            </Route>
            <Route element={<ProtectedRoute roles={["super_admin"]} />}>
              <Route element={<AppShell />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/users" element={<AdminUsersPage />} />
                <Route path="/admin/teachers" element={<AdminTeachersPage />} />
                <Route path="/admin/courses" element={<AdminCoursesPage />} />
                <Route path="/admin/live-classes" element={<AdminLiveClassesPage />} />
                <Route path="/admin/recordings" element={<AdminRecordingsPage />} />
              </Route>
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
