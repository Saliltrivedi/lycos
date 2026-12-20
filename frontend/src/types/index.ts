export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PageMeta;
  errors?: { field: string; message: string }[];
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface MenuLink {
  label: string;
  href: string;
}

export interface SiteSettings {
  id: string;
  instituteName: string;
  tagline: string | null;
  logoLight: string | null;
  logoDark: string | null;
  favicon: string | null;
  primaryColor: string;
  primaryDark: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  textColor: string;
  footerAbout: string | null;
  copyrightText: string | null;
  headerMenu: MenuLink[];
  footerLinks: MenuLink[] | null;
  headerCtaText: string;
  announcementBar: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  ticker?: { id: string; title: string; slug: string }[];
}

export interface ContactSettings {
  address: string;
  city: string | null;
  phones: string[];
  emails: string[];
  whatsapp: string | null;
  whatsappMessage: string | null;
  workingHours: string | null;
  mapEmbedUrl: string | null;
  facebook: string | null;
  instagram: string | null;
  youtube: string | null;
  linkedin: string | null;
  twitter: string | null;
}

export interface Seo {
  pageKey: string;
  metaTitle: string | null;
  metaDescription: string | null;
  keywords: string | null;
  ogImage: string | null;
}

export interface Banner {
  id: string;
  image: string;
  mobileImage: string | null;
  heading: string;
  subheading: string | null;
  description: string | null;
  button1Text: string | null;
  button1Link: string | null;
  button2Text: string | null;
  button2Link: string | null;
  overlayColor: string | null;
}

export interface CategoryLite {
  id: string;
  name: string;
  slug: string;
}

export interface CourseCategory extends CategoryLite {
  icon: string | null;
  image: string | null;
  description: string | null;
  courseCount?: number;
}

export type CourseLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS';
export type CourseMode = 'OFFLINE' | 'ONLINE' | 'HYBRID';

export interface CourseCard {
  id: string;
  title: string;
  slug: string;
  thumbnail: string | null;
  shortDescription: string | null;
  duration: string | null;
  durationMonths: number | null;
  fees: number | null;
  discountedFees: number | null;
  eligibility: string | null;
  level: CourseLevel;
  mode: CourseMode;
  isFeatured: boolean;
  category: CategoryLite | null;
}

export interface CourseDetail extends CourseCard {
  banner: string | null;
  description: string | null;
  batchTiming: string | null;
  learningOutcomes: string[] | null;
  highlights: string[] | null;
  careerOpportunities: string[] | null;
  faqs: { question: string; answer: string }[] | null;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  ogImage: string | null;
  updatedAt: string;
  modules: { id: string; title: string; topics: { id: string; title: string }[] }[];
}

export interface Testimonial {
  id: string;
  studentName: string;
  photo: string | null;
  courseName: string | null;
  course: { title: string; slug: string } | null;
  rating: number;
  review: string;
}

export interface Announcement {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  image: string | null;
  publishDate: string;
  isPinned: boolean;
}

export interface GalleryItem {
  id: string;
  type: 'IMAGE' | 'VIDEO';
  url: string;
  thumbnail: string | null;
  width: number | null;
  height: number | null;
  title: string | null;
  caption: string | null;
  category?: { name: string; slug: string } | null;
}

export interface GalleryCategory {
  id: string;
  name: string;
  slug: string;
}

export interface WhyItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface Statistic {
  id: string;
  label: string;
  value: number;
  suffix: string | null;
  icon: string | null;
}

export interface Faculty {
  id: string;
  name: string;
  photo: string | null;
  designation: string;
  qualification: string | null;
  experience: string | null;
  bio: string | null;
  facebook: string | null;
  linkedin: string | null;
  twitter: string | null;
  instagram: string | null;
}

export interface AboutData {
  introTitle: string | null;
  introContent: string | null;
  introImage: string | null;
  historyTitle: string | null;
  historyContent: string | null;
  historyImage: string | null;
  mission: string | null;
  vision: string | null;
  directorName: string | null;
  directorDesignation: string | null;
  directorPhoto: string | null;
  directorMessage: string | null;
  achievements: { id: string; year: string | null; title: string; description: string | null; icon: string | null }[];
  facilities: { id: string; title: string; description: string | null; image: string | null }[];
  statistics: Statistic[];
}

export interface HomeSection<T = unknown> {
  id: string;
  key: string;
  eyebrow: string | null;
  title: string | null;
  subtitle: string | null;
  content: Record<string, any> | null;
  data: T;
}

export interface VerifiedCertificate {
  studentName: string;
  fatherName: string | null;
  courseName: string;
  certificateNumber: string;
  enrollmentNumber: string | null;
  verificationCode: string;
  issueDate: string;
  grade: string | null;
  status: string;
  instituteName: string;
  verifiedAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}
