import type { IconType } from 'react-icons';
import {
  BsSpeedometer2, BsImages, BsHouseDoor, BsInfoCircle, BsPeople, BsTags, BsJournalCode, BsCamera, BsAward,
  BsEnvelopePaper, BsChatQuote, BsMegaphone, BsTelephone, BsSearch, BsGear, BsFolder2Open, BsShieldLock, BsClockHistory,
} from 'react-icons/bs';
import type { Role } from '@/types';

export interface NavItem {
  href: string;
  label: string;
  icon: IconType;
  roles?: Role[]; // undefined = everyone
}

const ADMIN: Role[] = ['ADMIN'];
const ALL: Role[] = ['ADMIN', 'EDITOR'];

export const NAV: { group: string; items: NavItem[] }[] = [
  { group: 'Overview', items: [{ href: '/admin', label: 'Dashboard', icon: BsSpeedometer2 }] },
  {
    group: 'Website content',
    items: [
      { href: '/admin/banners', label: 'Banners', icon: BsImages, roles: ADMIN },
      { href: '/admin/home', label: 'Home Page', icon: BsHouseDoor, roles: ADMIN },
      { href: '/admin/about', label: 'About Us', icon: BsInfoCircle, roles: ADMIN },
      { href: '/admin/faculty', label: 'Faculty', icon: BsPeople, roles: ADMIN },
      { href: '/admin/testimonials', label: 'Testimonials', icon: BsChatQuote, roles: ALL },
      { href: '/admin/announcements', label: 'Announcements', icon: BsMegaphone, roles: ALL },
      { href: '/admin/gallery', label: 'Gallery', icon: BsCamera, roles: ALL },
    ],
  },
  {
    group: 'Academics',
    items: [
      { href: '/admin/course-categories', label: 'Course Categories', icon: BsTags, roles: ALL },
      { href: '/admin/courses', label: 'Courses', icon: BsJournalCode, roles: ALL },
      { href: '/admin/certificates', label: 'Certificates', icon: BsAward, roles: ALL },
      { href: '/admin/enquiries', label: 'Enquiries', icon: BsEnvelopePaper, roles: ADMIN },
    ],
  },
  {
    group: 'Settings',
    items: [
      { href: '/admin/settings/contact', label: 'Contact Settings', icon: BsTelephone, roles: ADMIN },
      { href: '/admin/seo', label: 'SEO', icon: BsSearch, roles: ADMIN },
      { href: '/admin/settings/site', label: 'Website Settings', icon: BsGear, roles: [] },
      { href: '/admin/media', label: 'Media Library', icon: BsFolder2Open, roles: ALL },
    ],
  },
  {
    group: 'System',
    items: [
      { href: '/admin/users', label: 'Admin Users', icon: BsShieldLock, roles: [] },
      { href: '/admin/activity', label: 'Activity Log', icon: BsClockHistory, roles: ADMIN },
    ],
  },
];

/** Labels for breadcrumbs. */
export const SEGMENT_LABEL: Record<string, string> = {
  admin: 'Dashboard',
  banners: 'Banners',
  home: 'Home Page',
  about: 'About Us',
  faculty: 'Faculty',
  testimonials: 'Testimonials',
  announcements: 'Announcements',
  gallery: 'Gallery',
  'course-categories': 'Course Categories',
  courses: 'Courses',
  certificates: 'Certificates',
  enquiries: 'Enquiries',
  settings: 'Settings',
  contact: 'Contact',
  site: 'Website',
  seo: 'SEO',
  media: 'Media Library',
  users: 'Admin Users',
  activity: 'Activity Log',
  profile: 'My Profile',
  new: 'New',
  'why-choose-us': 'Why Choose Us',
  statistics: 'Statistics',
};
