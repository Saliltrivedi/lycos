import { prisma } from '../../config/prisma';
import { getSingleton } from '../../utils/singleton';

export const SITE_DEFAULTS = {
  instituteName: 'Lycos Computer Education',
  headerMenu: [
    { label: 'Home', href: '/' },
    { label: 'About', href: '/about' },
    { label: 'Courses', href: '/courses' },
    { label: 'Gallery', href: '/gallery' },
    { label: 'Verify Certificate', href: '/verify-certificate' },
    { label: 'Contact', href: '/contact' },
  ],
};

export const CONTACT_DEFAULTS = { address: '', phones: [], emails: [] };

export const SEO_PAGE_KEYS = ['global', 'home', 'about', 'courses', 'gallery', 'contact', 'verify', 'announcements'] as const;

export const getSiteSettings = () => getSingleton<any>(prisma.websiteSetting, SITE_DEFAULTS);
export const getContactSettings = () => getSingleton<any>(prisma.contactSetting, CONTACT_DEFAULTS);
