import { createRouter, createWebHistory } from "vue-router";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      name: "landing",
      component: () => import("./views/LandingView.vue"),
    },
    {
      path: "/collect",
      name: "home",
      component: () => import("./views/HomeView.vue"),
    },
    {
      path: "/testimonials",
      name: "testimonials",
      component: () => import("./views/TestimonialsView.vue"),
    },
    {
      path: "/blog",
      name: "blog",
      component: () => import("./views/BlogListView.vue"),
    },
    {
      path: "/blog/:slug",
      name: "blog-post",
      component: () => import("./views/BlogPostView.vue"),
    },
    {
      path: "/why-premium",
      name: "why-premium",
      component: () => import("./views/PremiumView.vue"),
    },
    {
      path: "/releases",
      name: "releases",
      component: () => import("./views/ReleasesView.vue"),
    },
    {
      path: "/feed",
      name: "feed",
      component: () => import("./views/FeedView.vue"),
    },
    {
      path: "/alerts",
      name: "alerts",
      component: () => import("./views/AlertsView.vue"),
    },
    {
      path: "/matches",
      name: "matches",
      component: () => import("./views/MatchesView.vue"),
    },
    {
      path: "/u/:username",
      name: "profile",
      component: () => import("./views/ProfileView.vue"),
    },
    {
      path: "/u/:username/followers",
      name: "followers",
      component: () => import("./views/FollowListView.vue"),
    },
    {
      path: "/u/:username/following",
      name: "following",
      component: () => import("./views/FollowListView.vue"),
    },
    {
      path: "/u/:username/binders",
      name: "binder-list",
      component: () => import("./views/BinderListView.vue"),
    },
    {
      path: "/u/:username/binders/:slug",
      name: "binder-view",
      component: () => import("./views/BinderView.vue"),
    },
    {
      path: "/u/:username/binders/:slug/edit",
      name: "binder-edit",
      component: () => import("./views/BinderEditView.vue"),
    },
    {
      path: "/settings",
      name: "settings",
      component: () => import("./views/SettingsView.vue"),
    },
    {
      path: "/forgot-password",
      name: "forgot-password",
      component: () => import("./views/ForgotPasswordView.vue"),
    },
    {
      path: "/reset-password",
      name: "reset-password",
      component: () => import("./views/ResetPasswordView.vue"),
    },
    {
      path: "/:pathMatch(.*)*",
      name: "not-found",
      component: () => import("./views/NotFoundView.vue"),
    },
  ],
});

export default router;
