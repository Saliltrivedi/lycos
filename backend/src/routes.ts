import { Router } from 'express';
import { authenticate } from './middlewares/auth';
import { csrfProtection } from './middlewares/csrf';
import authRoutes from './modules/auth/auth.routes';
import publicRoutes from './modules/public/public.routes';
import { aboutAdminRouter } from './modules/about/about.routes';
import { activityRouter } from './modules/activity/activity.routes';
import { certificateAdminRouter, certificatePublicRouter } from './modules/certificates/certificates.routes';
import { contentRouters } from './modules/content/content.routers';
import { courseAdminRouter, courseCategoryAdminRouter } from './modules/courses/courses.routes';
import { dashboardRouter } from './modules/dashboard/dashboard.routes';
import { enquiryAdminRouter, enquiryPublicRouter } from './modules/enquiries/enquiries.routes';
import { mediaRouter, uploadRouter } from './modules/media/media.routes';
import { adminSeoRouter, adminSettingsRouter } from './modules/settings/settings.routes';
import { adminUsersRouter } from './modules/users/users.routes';

const api = Router();

// ---------- Public ----------
api.use('/', publicRoutes);
api.use('/certificates', certificatePublicRouter);
api.use('/enquiries', enquiryPublicRouter);
api.use('/auth', authRoutes);

// ---------- Admin (JWT + CSRF + per-route role guards) ----------
const admin = Router();
admin.use(authenticate, csrfProtection);
admin.use('/dashboard', dashboardRouter);
admin.use('/uploads', uploadRouter);
admin.use('/media', mediaRouter);
admin.use('/settings', adminSettingsRouter);
admin.use('/seo', adminSeoRouter);
admin.use('/about', aboutAdminRouter);
admin.use('/banners', contentRouters.banners);
admin.use('/home-sections', contentRouters.homeSections);
admin.use('/why-choose-us', contentRouters.whyChooseUs);
admin.use('/statistics', contentRouters.statistics);
admin.use('/achievements', contentRouters.achievements);
admin.use('/facilities', contentRouters.facilities);
admin.use('/faculty', contentRouters.faculty);
admin.use('/course-categories', courseCategoryAdminRouter);
admin.use('/courses', courseAdminRouter);
admin.use('/gallery-categories', contentRouters.galleryCategories);
admin.use('/gallery', contentRouters.gallery);
admin.use('/certificates', certificateAdminRouter);
admin.use('/enquiries', enquiryAdminRouter);
admin.use('/testimonials', contentRouters.testimonials);
admin.use('/announcements', contentRouters.announcements);
admin.use('/admin-users', adminUsersRouter);
admin.use('/activity-logs', activityRouter);

api.use('/admin', admin);

export default api;
