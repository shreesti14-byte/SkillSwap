import { Route, Routes } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { DashboardLayout } from '../layouts/DashboardLayout';
import {
  AdaptiveLayout,
  AdminRoute,
  GuestOnlyRoute,
  ProtectedRoute,
  UserDashboardGate,
} from './RouteGuards';

import { LandingPage } from '../pages/explore/LandingPage';
import { ExploreMentorsPage } from '../pages/explore/ExploreMentorsPage';
import { ExploreSkillsPage } from '../pages/explore/ExploreSkillsPage';
import { SkillDetailPage } from '../pages/explore/SkillDetailPage';
import { ProfilePage } from '../pages/explore/ProfilePage';
import { AboutPage } from '../pages/explore/AboutPage';
import { FaqsPage } from '../pages/explore/FaqsPage';
import { NotFoundPage } from '../pages/explore/NotFoundPage';

import { LoginPage } from '../pages/auth/LoginPage';
import { SignupPage } from '../pages/auth/SignupPage';
import { ForgotPasswordPage } from '../pages/auth/ForgotPasswordPage';

import { DashboardPage } from '../pages/dashboard/DashboardPage';
import { MyProfilePage } from '../pages/dashboard/MyProfilePage';
import { MySkillsPage } from '../pages/dashboard/MySkillsPage';

import { RequestsPage } from '../pages/mentorship/RequestsPage';
import { MentorshipsPage } from '../pages/mentorship/MentorshipsPage';
import { MentorshipDetailPage } from '../pages/mentorship/MentorshipDetailPage';
import { MessagesPage } from '../pages/mentorship/MessagesPage';
import { SessionsPage } from '../pages/mentorship/SessionsPage';
import { SavedMentorsPage } from '../pages/mentorship/SavedMentorsPage';
import { NotificationsPage } from '../pages/mentorship/NotificationsPage';
import { ResourcesPage } from '../pages/mentorship/ResourcesPage';
import { ReviewsPage } from '../pages/mentorship/ReviewsPage';

import { WalletPage } from '../pages/gamification/WalletPage';
import { RewardsPage } from '../pages/gamification/RewardsPage';
import { LeaderboardPage } from '../pages/gamification/LeaderboardPage';
import { PracticePlatformPage } from '../pages/practice/PracticePlatformPage';
import { CommunitiesPage } from '../pages/community/CommunitiesPage';
import { CommunityDetailPage } from '../pages/community/CommunityDetailPage';

import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Guest-only Routes (Landing + Auth — only accessible without login) */}
      <Route element={<GuestOnlyRoute />}>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>
      </Route>

      {/* Discovery & Shared Routes (stay inside role console when logged in, public layout for guests) */}
      <Route element={<AdaptiveLayout />}>
        <Route path="/mentors" element={<ExploreMentorsPage />} />
        <Route path="/skills" element={<ExploreSkillsPage />} />
        <Route path="/skills/:slug" element={<SkillDetailPage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/faqs" element={<FaqsPage />} />
      </Route>

      {/* Protected Member Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route
            path="/dashboard"
            element={
              <UserDashboardGate>
                <DashboardPage />
              </UserDashboardGate>
            }
          />
          <Route path="/my-profile" element={<MyProfilePage />} />
          <Route path="/my-skills" element={<MySkillsPage />} />
          <Route path="/requests" element={<RequestsPage />} />
          <Route path="/mentorships" element={<MentorshipsPage />} />
          <Route path="/mentorships/:id" element={<MentorshipDetailPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/saved-mentors" element={<SavedMentorsPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/wallet" element={<WalletPage />} />
          <Route path="/rewards" element={<RewardsPage />} />
          <Route path="/practice" element={<PracticePlatformPage />} />
          <Route path="/communities" element={<CommunitiesPage />} />
          <Route path="/communities/:id" element={<CommunityDetailPage />} />
          <Route path="/leaderboard" element={<LeaderboardPage />} />
        </Route>
      </Route>

      {/* Admin Routes */}
      <Route element={<AdminRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
        </Route>
      </Route>

      {/* Catch-all */}
      <Route element={<AdaptiveLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
};
