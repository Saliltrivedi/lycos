/**
 * Seed: one Super Admin (from .env) + realistic sample content for every section.
 *
 *   npm run seed          first-time seed; refuses to run if the site already has content
 *   npm run seed:reset    REPLACES all website content with the samples (admin users are kept)
 *   npm run seed:admin    only creates the Super Admin from .env (safe for production)
 */
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcrypt';
import { PrismaClient } from '@prisma/client';
import { env } from '../src/config/env';
import { storeUpload } from '../src/modules/media/media.service';
import { randomCode } from '../src/utils/crypto';
import { avatarArt, bannerArt, courseArt, darkLogo, faviconFromLogo, ogArt, PALETTES, sceneArt } from './seed-art';

const prisma = new PrismaClient();
const LOGO_PATH = path.resolve(__dirname, 'assets/lycos-logo.png');

async function upload(buffer: Buffer, name: string, folder = 'seed'): Promise<string> {
  const media = await storeUpload(
    { buffer, originalname: name, size: buffer.length, mimetype: 'image/png' } as Express.Multer.File,
    undefined,
    folder,
  );
  return media.url;
}

const html = (...paras: string[]) => paras.map((p) => `<p>${p}</p>`).join('');
const daysAgo = (n: number) => new Date(Date.now() - n * 86400_000);

async function resetContent() {
  // Order matters for foreign keys.
  await prisma.certificateVerificationLog.deleteMany();
  await prisma.certificate.deleteMany();
  await prisma.enquiry.deleteMany();
  await prisma.testimonial.deleteMany();
  await prisma.courseTopic.deleteMany();
  await prisma.courseModule.deleteMany();
  await prisma.course.deleteMany();
  await prisma.courseCategory.deleteMany();
  await prisma.galleryItem.deleteMany();
  await prisma.galleryCategory.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.banner.deleteMany();
  await prisma.homeSection.deleteMany();
  await prisma.whyChooseUsItem.deleteMany();
  await prisma.statistic.deleteMany();
  await prisma.achievement.deleteMany();
  await prisma.facility.deleteMany();
  await prisma.faculty.deleteMany();
  await prisma.aboutContent.deleteMany();
  await prisma.seoSetting.deleteMany();
  await prisma.contactSetting.deleteMany();
  await prisma.websiteSetting.deleteMany();
  await prisma.media.deleteMany({ where: { folder: 'seed' } });
  if (env.STORAGE_DRIVER === 'local') fs.rmSync(path.join(env.uploadDir, 'seed'), { recursive: true, force: true });
}

async function main() {
  console.log('Seeding database...');

  // ---------- Super Admin ----------
  const email = (process.env.SEED_ADMIN_EMAIL || 'admin@lycoseducation.com').toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const admin = await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: {
      name: process.env.SEED_ADMIN_NAME || 'Super Admin',
      email,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'SUPER_ADMIN',
    },
  });

  if (process.argv.includes('--admin-only')) {
    console.log(`Super Admin ready: ${email}`);
    return;
  }
  if (!process.argv.includes('--force') && (await prisma.course.count()) + (await prisma.banner.count()) > 0) {
    console.log('The database already has website content, so the sample seed was skipped to protect it.');
    console.log('Run "npm run seed:reset" to REPLACE all content with the samples, or "npm run seed:admin" to only create the Super Admin.');
    return;
  }

  await resetContent();

  // ---------- Brand assets ----------
  const logoPng = fs.readFileSync(LOGO_PATH);
  const logoLight = await upload(logoPng, 'lycos-logo.png');
  const logoDark = await upload(await darkLogo(logoPng), 'lycos-logo-dark.png');
  const favicon = await upload(await faviconFromLogo(logoPng), 'favicon.png');
  const ogImage = await upload(await ogArt(logoPng, 'Computer Courses in Kanpur · Since 2006'), 'og-image.png');

  // ---------- Website / contact / SEO ----------
  await prisma.websiteSetting.create({
    data: {
      instituteName: 'Lycos Computer Education',
      tagline: 'An Associate in Global IT Movements',
      logoLight,
      logoDark,
      favicon,
      footerAbout:
        'Since 2006, Lycos Computer Education has trained thousands of students in Kanpur in computer fundamentals, accounting, programming and design with practical, job-ready courses.',
      copyrightText: `© ${new Date().getFullYear()} Lycos Computer Education. All rights reserved.`,
      headerMenu: [
        { label: 'Home', href: '/' },
        { label: 'About', href: '/about' },
        { label: 'Courses', href: '/courses' },
        { label: 'Gallery', href: '/gallery' },
        { label: 'Verify Certificate', href: '/verify-certificate' },
        { label: 'Contact', href: '/contact' },
      ],
      footerLinks: [
        { label: 'About Us', href: '/about' },
        { label: 'All Courses', href: '/courses' },
        { label: 'Announcements', href: '/announcements' },
        { label: 'Gallery', href: '/gallery' },
        { label: 'Verify Certificate', href: '/verify-certificate' },
        { label: 'Contact Us', href: '/contact' },
      ],
      headerCtaText: 'Enquire Now',
      announcementBar: true,
      maintenanceMode: false,
      maintenanceMessage: 'We are updating our website. Please check back shortly or call us.',
    },
  });

  await prisma.contactSetting.create({
    data: {
      address: '128/26, D Block, Kidwai Nagar',
      city: 'Kanpur, Uttar Pradesh',
      phones: ['+91 93696 86271'],
      emails: ['lycoseduonline@gmail.com'],
      whatsapp: '+91 93696 86271',
      whatsappMessage: 'Hello Lycos! I would like to know more about your computer courses.',
      workingHours: 'Mon – Sat: 8:00 AM – 8:00 PM · Sunday: Closed',
      mapEmbedUrl: 'https://maps.google.com/maps?q=128%2F26%20D%20Block%20Kidwai%20Nagar%20Kanpur&z=15&output=embed',
      facebook: 'https://facebook.com/',
      instagram: 'https://instagram.com/',
      youtube: 'https://youtube.com/',
      linkedin: null,
      twitter: null,
    },
  });

  const seo: [string, string, string][] = [
    ['global', 'Lycos Computer Education | Computer Institute in Kanpur', 'Lycos Computer Education, Kidwai Nagar, Kanpur: ADCA, DCA, CCC, Tally Prime, Python, Web Development and Graphic Design courses since 2006.'],
    ['home', 'Lycos Computer Education | Best Computer Institute in Kidwai Nagar, Kanpur', 'Job-ready computer courses in Kanpur since 2006. ADCA, DCA, CCC, Tally with GST, Python, Full Stack Web Development and more. Enquire today.'],
    ['about', 'About Us | Lycos Computer Education, Kanpur', 'Learn about Lycos Computer Education: our history since 2006, mission, faculty and facilities in Kidwai Nagar, Kanpur.'],
    ['courses', 'Computer Courses in Kanpur | Lycos Computer Education', 'Explore diploma, accounting, programming and design courses with fees, duration and syllabus.'],
    ['gallery', 'Gallery | Lycos Computer Education', 'Photos and videos from our classrooms, computer labs, events and certificate ceremonies.'],
    ['contact', 'Contact Us | Lycos Computer Education, Kidwai Nagar, Kanpur', 'Visit us at 128/26 D Block, Kidwai Nagar, Kanpur or call +91 93696 86271.'],
    ['verify', 'Verify Certificate | Lycos Computer Education', 'Verify the authenticity of a certificate issued by Lycos Computer Education.'],
    ['announcements', 'Announcements | Lycos Computer Education', 'Latest admissions, batches, exam dates and news from Lycos Computer Education.'],
  ];
  for (const [pageKey, metaTitle, metaDescription] of seo) {
    await prisma.seoSetting.create({
      data: {
        pageKey,
        metaTitle,
        metaDescription,
        keywords: 'computer institute kanpur, computer course kidwai nagar, ADCA, DCA, CCC, tally course kanpur, python course kanpur',
        ogImage: pageKey === 'global' ? ogImage : null,
      },
    });
  }

  // ---------- Banners ----------
  const banners = [
    {
      heading: 'Build a Career in IT, Right Here in Kanpur',
      subheading: 'Admissions open for the new batch',
      description: 'Practical, job-ready computer courses taught by experienced faculty in modern labs. Trusted since 2006.',
      button1Text: 'Explore Courses',
      button1Link: '/courses',
      button2Text: 'Talk to a Counsellor',
      button2Link: '#enquire',
    },
    {
      heading: 'Master Tally Prime with GST',
      subheading: 'Accounting skills employers ask for',
      description: 'Learn GST, payroll, inventory and real business bookkeeping with hands-on practice.',
      button1Text: 'View Course',
      button1Link: '/courses/tally-prime-with-gst',
      button2Text: 'Enquire Now',
      button2Link: '#enquire',
    },
    {
      heading: 'Code Your Future with Python & Web Development',
      subheading: 'From first line of code to deployed projects',
      description: 'Project-based programming courses with portfolio building and placement guidance.',
      button1Text: 'Full Stack Course',
      button1Link: '/courses/full-stack-web-development',
      button2Text: 'Python Course',
      button2Link: '/courses/python-programming',
    },
  ];
  for (let i = 0; i < banners.length; i++) {
    const image = await upload(await bannerArt(PALETTES[i]!, 100 + i), `banner-${i + 1}.png`);
    await prisma.banner.create({ data: { ...banners[i]!, image, overlayColor: 'rgba(15,12,50,0.55)', sortOrder: i } });
  }

  // ---------- Home sections ----------
  const introImage = await upload(await sceneArt('Our Kidwai Nagar campus', PALETTES[1]!, 201, 1200, 900), 'intro.png');
  const sections = [
    { key: 'hero', title: 'Hero slider' },
    {
      key: 'intro',
      eyebrow: 'WELCOME TO LYCOS',
      title: 'Kanpur’s trusted computer institute since 2006',
      subtitle: 'Practical training, small batches and personal attention, so every student leaves confident and employable.',
      content: {
        body: html(
          'Lycos Computer Education started in 2006 with a simple goal: make quality computer education affordable and accessible for every student in Kanpur. Since then we have helped thousands of students, job seekers and working professionals build real-world IT skills.',
          'From basic computer literacy and government-recognised certifications to accounting, programming and design, our courses are built around hands-on lab practice and the skills local employers ask for.',
        ),
        image: introImage,
        buttonText: 'Read More About Us',
        buttonLink: '/about',
        badgeValue: '20+',
        badgeLabel: 'Years of excellence',
      },
    },
    { key: 'featuredCourses', eyebrow: 'OUR COURSES', title: 'Popular courses to launch your career', subtitle: 'Industry-relevant programs for beginners and professionals.', content: { limit: 6 } },
    { key: 'whyChooseUs', eyebrow: 'WHY CHOOSE US', title: 'Learning that actually gets you hired', subtitle: 'Everything you need to learn, practise and grow, under one roof.' },
    { key: 'statistics', eyebrow: 'OUR IMPACT', title: 'Numbers that speak for us' },
    { key: 'testimonials', eyebrow: 'TESTIMONIALS', title: 'What our students say', subtitle: 'Real stories from students who trained with us.' },
    { key: 'announcements', eyebrow: 'LATEST UPDATES', title: 'Announcements & news' },
    { key: 'gallery', eyebrow: 'GALLERY', title: 'Life at Lycos', subtitle: 'Classrooms, labs, events and celebrations.', content: { limit: 8 } },
    {
      key: 'cta',
      eyebrow: 'ADMISSIONS OPEN',
      title: 'Start your career in IT today',
      subtitle: 'Book a free counselling session and find the right course for your goals.',
      content: { primaryText: 'Apply for Admission', secondaryText: 'Enquire Now' },
    },
    {
      key: 'enquiry',
      eyebrow: 'GET IN TOUCH',
      title: 'Not sure which course is right for you?',
      subtitle: 'Leave your details and our counsellor will call you back within one working day.',
    },
  ];
  for (let i = 0; i < sections.length; i++) {
    await prisma.homeSection.create({ data: { ...sections[i]!, sortOrder: i, isEnabled: true } as any });
  }

  const why = [
    ['BsPersonVideo3', 'Experienced Faculty', 'Learn from certified trainers with years of classroom and industry experience.'],
    ['BsPcDisplay', 'Modern Computer Labs', 'One student, one computer: fully equipped labs with licensed software and high-speed internet.'],
    ['BsPatchCheck', 'Recognised Certificates', 'Earn certificates you can verify online, plus preparation for NIELIT CCC and other exams.'],
    ['BsBriefcase', 'Placement Assistance', 'Resume building, mock interviews and referrals to local businesses and companies.'],
    ['BsClock', 'Flexible Batch Timings', 'Morning, afternoon and evening batches for students and working professionals.'],
    ['BsCurrencyRupee', 'Affordable Fees', 'Quality education at honest prices, with easy instalment options.'],
  ];
  for (let i = 0; i < why.length; i++) {
    const [icon, title, description] = why[i]!;
    await prisma.whyChooseUsItem.create({ data: { icon: icon!, title: title!, description: description!, sortOrder: i } });
  }

  const stats: [string, number, string, string][] = [
    ['Students Trained', 15000, '+', 'BsPeople'],
    ['Courses Offered', 25, '+', 'BsJournalCode'],
    ['Certifications Issued', 12000, '+', 'BsAward'],
    ['Years of Experience', new Date().getFullYear() - 2006, '+', 'BsCalendarCheck'],
    ['Placement Support', 90, '%', 'BsGraphUpArrow'],
  ];
  for (let i = 0; i < stats.length; i++) {
    const [label, value, suffix, icon] = stats[i]!;
    await prisma.statistic.create({ data: { label, value, suffix, icon, sortOrder: i } });
  }

  // ---------- About ----------
  const historyImage = await upload(await sceneArt('Two decades of teaching', PALETTES[3]!, 301, 1200, 900), 'history.png');
  const directorPhoto = await upload(await avatarArt('Director Lycos', PALETTES[0]!), 'director.png');
  await prisma.aboutContent.create({
    data: {
      introTitle: 'Empowering Kanpur with digital skills since 2006',
      introContent: html(
        'Lycos Computer Education is a computer training institute in Kidwai Nagar, Kanpur. We offer career-focused courses in computer applications, accounting, programming, web development and graphic design.',
        'Our approach is simple: small batches, plenty of lab time, and trainers who care about every student’s progress.',
      ),
      introImage,
      historyTitle: 'Our journey',
      historyContent: html(
        'We opened our doors in 2006 with a single classroom and a handful of computers. Word spread through our students, and over the years we expanded our labs, added new courses and trained thousands of learners.',
        'Today Lycos is known across Kanpur for practical training, honest guidance and students who succeed in jobs, businesses and higher studies.',
      ),
      historyImage,
      mission:
        'To provide affordable, practical and up-to-date computer education that helps every learner become confident, employable and ready for a digital world.',
      vision:
        'To be the most trusted name in computer education in Uttar Pradesh, an associate in global IT movements that bridges local talent with global opportunities.',
      directorName: 'Director, Lycos Computer Education',
      directorDesignation: 'Founder & Director',
      directorPhoto,
      directorMessage: html(
        'Dear students, computer skills are no longer optional. They are the foundation of almost every career today. When we started Lycos in 2006, our dream was to make this foundation available to everyone in our city.',
        'I invite you to visit our campus, meet our faculty and see how we teach. Whatever your goal, a government job, a corporate career, your own business or higher studies, we will help you get there.',
      ),
    },
  });

  const achievements = [
    ['2006', 'Institute founded', 'Started in Kidwai Nagar, Kanpur with a mission to make computer education accessible.'],
    ['2010', '1,000 students trained', 'Crossed our first thousand successful students.'],
    ['2015', 'New computer labs', 'Expanded to fully equipped labs with one computer per student.'],
    ['2020', 'Online & hybrid classes', 'Launched online and hybrid batches so learning never stops.'],
    ['2025', '15,000+ alumni', 'Our alumni work across accounting, IT, design and government sectors.'],
  ];
  for (let i = 0; i < achievements.length; i++) {
    const [year, title, description] = achievements[i]!;
    await prisma.achievement.create({ data: { year, title: title!, description, sortOrder: i, icon: 'BsTrophy' } });
  }

  const facilities = [
    ['Air-conditioned Computer Labs', 'Modern systems with licensed software, one computer for every student.'],
    ['Smart Classrooms', 'Projector-based teaching for clear, visual explanations.'],
    ['High-speed Internet & Wi-Fi', 'Reliable connectivity for research, projects and online exams.'],
    ['Library & Study Material', 'Printed notes, practice sets and reference books for every course.'],
  ];
  for (let i = 0; i < facilities.length; i++) {
    const [title, description] = facilities[i]!;
    const image = await upload(await sceneArt(title!, PALETTES[(i + 2) % PALETTES.length]!, 400 + i, 1200, 800), `facility-${i}.png`);
    await prisma.facility.create({ data: { title: title!, description, image, sortOrder: i } });
  }

  const faculty = [
    ['Faculty Member 1', 'Senior Trainer: Computer Applications', 'MCA', '15+ years'],
    ['Faculty Member 2', 'Accounts & Tally Trainer', 'M.Com, Tally Certified', '10+ years'],
    ['Faculty Member 3', 'Programming Trainer', 'B.Tech (CSE)', '8+ years'],
    ['Faculty Member 4', 'Design & Digital Marketing Trainer', 'BFA, Google Certified', '6+ years'],
  ];
  for (let i = 0; i < faculty.length; i++) {
    const [name, designation, qualification, experience] = faculty[i]!;
    const photo = await upload(await avatarArt(`F ${i + 1}`, PALETTES[(i + 1) % PALETTES.length]!), `faculty-${i}.png`);
    await prisma.faculty.create({
      data: { name: name!, designation: designation!, qualification, experience, photo, linkedin: 'https://linkedin.com/', sortOrder: i },
    });
  }

  // ---------- Course categories & courses ----------
  const categories = [
    { name: 'Diploma Programs', slug: 'diploma-programs', icon: 'BsMortarboard', description: 'Comprehensive long-term computer diplomas.' },
    { name: 'Office & Accounting', slug: 'office-accounting', icon: 'BsCalculator', description: 'Office productivity, accounting and certification courses.' },
    { name: 'Programming & Development', slug: 'programming-development', icon: 'BsCodeSlash', description: 'Coding, web and software development.' },
    { name: 'Design & Marketing', slug: 'design-marketing', icon: 'BsPalette', description: 'Graphic design and digital marketing.' },
  ];
  const catIds: Record<string, string> = {};
  for (let i = 0; i < categories.length; i++) {
    const c = await prisma.courseCategory.create({ data: { ...categories[i]!, sortOrder: i } });
    catIds[c.slug] = c.id;
  }

  type SeedCourse = {
    code: string;
    title: string;
    slug: string;
    cat: string;
    short: string;
    duration: string;
    months: number;
    fees: number;
    discounted?: number;
    eligibility: string;
    level: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS';
    mode: 'OFFLINE' | 'ONLINE' | 'HYBRID';
    featured: boolean;
    modules: [string, string[]][];
    outcomes: string[];
    highlights: string[];
    careers: string[];
  };

  const courses: SeedCourse[] = [
    {
      code: 'ADCA', title: 'ADCA: Advanced Diploma in Computer Applications', slug: 'adca', cat: 'diploma-programs',
      short: 'A complete 12-month diploma covering computer fundamentals, MS Office, Tally, internet, DTP and programming basics.',
      duration: '12 Months', months: 12, fees: 18000, discounted: 15000, eligibility: '10th pass or above', level: 'BEGINNER', mode: 'OFFLINE', featured: true,
      modules: [
        ['Computer Fundamentals', ['Introduction to computers', 'Hardware & software', 'Operating systems: Windows', 'File management']],
        ['MS Office', ['MS Word', 'MS Excel with formulas', 'MS PowerPoint', 'MS Access basics']],
        ['Accounting with Tally Prime', ['Company creation', 'Vouchers & ledgers', 'GST basics', 'Reports']],
        ['DTP & Design', ['CorelDRAW basics', 'Photoshop basics', 'Print layouts']],
        ['Internet & Programming Basics', ['Email & internet', 'HTML basics', 'C language fundamentals']],
      ],
      outcomes: ['Use computers confidently for office work', 'Create documents, spreadsheets and presentations', 'Maintain business accounts in Tally', 'Design simple print material'],
      highlights: ['Government-job oriented syllabus', 'Lab practice every class', 'Project work & internal exams', 'Verifiable certificate'],
      careers: ['Computer Operator', 'Data Entry Operator', 'Office Assistant', 'Accounts Assistant', 'DTP Operator'],
    },
    {
      code: 'DCA', title: 'DCA: Diploma in Computer Applications', slug: 'dca', cat: 'diploma-programs',
      short: 'A 6-month diploma for computer basics, MS Office, internet and introductory accounting.',
      duration: '6 Months', months: 6, fees: 9000, discounted: 7500, eligibility: '8th pass or above', level: 'BEGINNER', mode: 'OFFLINE', featured: true,
      modules: [
        ['Computer Basics', ['Parts of a computer', 'Windows', 'Typing practice']],
        ['MS Office', ['Word', 'Excel', 'PowerPoint']],
        ['Internet', ['Browsing & email', 'Online forms & payments', 'Cyber safety']],
        ['Accounting Basics', ['Tally introduction', 'Simple vouchers']],
      ],
      outcomes: ['Operate a computer independently', 'Prepare letters, sheets and slides', 'Use the internet safely'],
      highlights: ['Ideal first computer course', 'Hindi & English explanation', 'Flexible timings'],
      careers: ['Computer Operator', 'Receptionist', 'Data Entry Operator'],
    },
    {
      code: 'CCC', title: 'CCC: Course on Computer Concepts', slug: 'ccc', cat: 'office-accounting',
      short: 'Preparation for the NIELIT CCC exam, often required for government jobs, with full practice tests.',
      duration: '3 Months', months: 3, fees: 4500, eligibility: 'Anyone', level: 'BEGINNER', mode: 'HYBRID', featured: true,
      modules: [
        ['Introduction to Computers', ['Computer concepts', 'Operating systems']],
        ['LibreOffice', ['Writer', 'Calc', 'Impress']],
        ['Internet & Digital Services', ['WWW & browsers', 'Email', 'Digital financial services', 'Cyber security']],
        ['Exam Preparation', ['Online mock tests', 'Previous papers']],
      ],
      outcomes: ['Clear the NIELIT CCC exam', 'Understand digital services and e-governance'],
      highlights: ['Updated NIELIT syllabus', 'Weekly online mock tests', 'Exam form assistance'],
      careers: ['Eligibility for many state & central government jobs'],
    },
    {
      code: 'TALLY', title: 'Tally Prime with GST', slug: 'tally-prime-with-gst', cat: 'office-accounting',
      short: 'Practical accounting with Tally Prime: GST, inventory, payroll and statutory reports using real business examples.',
      duration: '3 Months', months: 3, fees: 7500, discounted: 6500, eligibility: '12th pass (Commerce preferred)', level: 'INTERMEDIATE', mode: 'OFFLINE', featured: true,
      modules: [
        ['Accounting Fundamentals', ['Golden rules', 'Journal & ledger', 'Trial balance']],
        ['Tally Prime Essentials', ['Company setup', 'Masters', 'Voucher entry', 'Bank reconciliation']],
        ['GST', ['GST registration concepts', 'GST invoices', 'GSTR-1 & GSTR-3B', 'E-way bill']],
        ['Inventory & Payroll', ['Stock items & godowns', 'Payroll setup', 'TDS basics']],
      ],
      outcomes: ['Maintain complete books of accounts', 'File GST returns', 'Generate financial reports'],
      highlights: ['Live business case studies', 'GST portal walkthrough', 'Job-ready accounting skills'],
      careers: ['Accountant', 'Accounts Executive', 'GST Practitioner Assistant', 'Billing Executive'],
    },
    {
      code: 'EXCEL', title: 'Advanced Excel & MIS Reporting', slug: 'advanced-excel-mis', cat: 'office-accounting',
      short: 'Formulas, pivot tables, dashboards and MIS reports in Excel for office and analytics roles.',
      duration: '2 Months', months: 2, fees: 6000, eligibility: 'Basic computer knowledge', level: 'INTERMEDIATE', mode: 'HYBRID', featured: false,
      modules: [
        ['Formulas & Functions', ['Lookup functions', 'Logical & text functions', 'Date functions']],
        ['Data Analysis', ['Sorting & filtering', 'Pivot tables', 'Conditional formatting']],
        ['MIS & Dashboards', ['Charts', 'Dashboard design', 'Intro to macros']],
      ],
      outcomes: ['Build MIS reports and dashboards', 'Analyse data quickly with pivots'],
      highlights: ['Real office datasets', 'Dashboard project'],
      careers: ['MIS Executive', 'Data Analyst (Junior)', 'Back Office Executive'],
    },
    {
      code: 'PYTHON', title: 'Python Programming', slug: 'python-programming', cat: 'programming-development',
      short: 'Learn Python from scratch: logic building, data structures, OOP, files and mini projects.',
      duration: '3 Months', months: 3, fees: 9000, discounted: 8000, eligibility: '10th pass or above', level: 'BEGINNER', mode: 'HYBRID', featured: true,
      modules: [
        ['Python Basics', ['Installing Python', 'Variables & data types', 'Operators', 'Input/output']],
        ['Control Flow', ['Conditions', 'Loops', 'Functions']],
        ['Data Structures', ['Lists', 'Tuples', 'Dictionaries', 'Sets']],
        ['OOP & Files', ['Classes & objects', 'Inheritance', 'File handling', 'Exceptions']],
        ['Projects', ['Calculator app', 'Student record system', 'Intro to libraries']],
      ],
      outcomes: ['Write clean Python programs', 'Solve problems with logic', 'Build small applications'],
      highlights: ['Project-based learning', 'Coding practice every class', 'Foundation for AI & data science'],
      careers: ['Junior Python Developer', 'Automation Scripting', 'Further studies in Data Science'],
    },
    {
      code: 'FULL STACK', title: 'Full Stack Web Development', slug: 'full-stack-web-development', cat: 'programming-development',
      short: 'HTML, CSS, JavaScript, React, Node.js and databases: build and deploy real websites and web apps.',
      duration: '6 Months', months: 6, fees: 24000, discounted: 20000, eligibility: '12th pass / graduate', level: 'INTERMEDIATE', mode: 'HYBRID', featured: true,
      modules: [
        ['Web Foundations', ['HTML5', 'CSS3 & Flexbox/Grid', 'Responsive design', 'Bootstrap']],
        ['JavaScript', ['ES6+', 'DOM', 'Fetch & APIs', 'Async programming']],
        ['Frontend with React', ['Components & props', 'State & hooks', 'Routing']],
        ['Backend with Node.js', ['Express', 'REST APIs', 'Authentication']],
        ['Databases & Deployment', ['SQL basics', 'PostgreSQL / MongoDB', 'Git & GitHub', 'Deployment']],
      ],
      outcomes: ['Build responsive websites', 'Create full stack web apps', 'Deploy projects online'],
      highlights: ['3 portfolio projects', 'Git & GitHub workflow', 'Interview preparation'],
      careers: ['Frontend Developer', 'Full Stack Developer', 'Web Designer', 'Freelancer'],
    },
    {
      code: 'C / C++', title: 'C & C++ Programming', slug: 'c-cpp-programming', cat: 'programming-development',
      short: 'Strong programming fundamentals with C and object-oriented programming with C++.',
      duration: '3 Months', months: 3, fees: 6000, eligibility: '10th pass or above', level: 'BEGINNER', mode: 'OFFLINE', featured: false,
      modules: [
        ['C Language', ['Data types', 'Control statements', 'Arrays & strings', 'Pointers', 'Structures']],
        ['C++', ['Classes & objects', 'Constructors', 'Inheritance', 'Polymorphism', 'File handling']],
      ],
      outcomes: ['Understand core programming concepts', 'Prepare for B.Tech/BCA programming subjects'],
      highlights: ['Ideal for students of BCA, B.Tech, Polytechnic', 'Lots of practice problems'],
      careers: ['Foundation for software development careers'],
    },
    {
      code: 'DESIGN', title: 'Graphic Designing', slug: 'graphic-designing', cat: 'design-marketing',
      short: 'Photoshop, CorelDRAW, Illustrator and Canva: design logos, posters, social media creatives and print material.',
      duration: '4 Months', months: 4, fees: 12000, discounted: 10000, eligibility: '10th pass or above', level: 'BEGINNER', mode: 'OFFLINE', featured: false,
      modules: [
        ['Design Principles', ['Colour theory', 'Typography', 'Layout']],
        ['Adobe Photoshop', ['Photo editing', 'Manipulation', 'Social media posts']],
        ['CorelDRAW & Illustrator', ['Logos', 'Visiting cards & flex', 'Vector illustration']],
        ['Portfolio', ['Brand kit project', 'Print vs digital output']],
      ],
      outcomes: ['Design professional print & digital creatives', 'Build a design portfolio'],
      highlights: ['Portfolio of 15+ designs', 'Freelancing guidance'],
      careers: ['Graphic Designer', 'DTP Operator', 'Social Media Designer', 'Freelancer'],
    },
    {
      code: 'DIGITAL', title: 'Digital Marketing', slug: 'digital-marketing', cat: 'design-marketing',
      short: 'SEO, social media marketing, Google Ads, content and analytics to grow businesses online.',
      duration: '3 Months', months: 3, fees: 12000, eligibility: '12th pass / graduate', level: 'ALL_LEVELS', mode: 'HYBRID', featured: false,
      modules: [
        ['Foundations', ['Digital marketing landscape', 'Website basics', 'Google Business Profile']],
        ['SEO', ['Keyword research', 'On-page SEO', 'Local SEO']],
        ['Social Media & Ads', ['Facebook & Instagram marketing', 'Google Ads', 'YouTube marketing']],
        ['Analytics', ['Google Analytics', 'Reporting', 'Campaign optimisation']],
      ],
      outcomes: ['Plan and run online campaigns', 'Rank local businesses on Google'],
      highlights: ['Live campaign practice', 'Certification guidance'],
      careers: ['Digital Marketing Executive', 'SEO Executive', 'Social Media Manager'],
    },
  ];

  const courseIds: Record<string, string> = {};
  for (let i = 0; i < courses.length; i++) {
    const c = courses[i]!;
    const thumbnail = await upload(await courseArt(c.code, (c.title.split(':')[1] ?? c.title).trim(), PALETTES[i % PALETTES.length]!, 500 + i), `course-${c.slug}.png`);
    const banner = await upload(await bannerArt(PALETTES[i % PALETTES.length]!, 600 + i), `course-banner-${c.slug}.png`);
    const created = await prisma.course.create({
      data: {
        title: c.title,
        slug: c.slug,
        categoryId: catIds[c.cat],
        thumbnail,
        banner,
        shortDescription: c.short,
        description: html(
          `${c.short}`,
          `This course is taught in small batches at our Kidwai Nagar centre with plenty of practical lab time. Every module ends with an assignment, and you complete a final assessment before receiving your certificate, which anyone can verify online.`,
        ),
        duration: c.duration,
        durationMonths: c.months,
        fees: c.fees,
        discountedFees: c.discounted ?? null,
        eligibility: c.eligibility,
        level: c.level,
        mode: c.mode,
        batchTiming: 'Morning 8–10 AM · Afternoon 1–3 PM · Evening 5–7 PM',
        learningOutcomes: c.outcomes,
        highlights: c.highlights,
        careerOpportunities: c.careers,
        faqs: [
          { question: 'Do I need prior computer knowledge?', answer: `Eligibility: ${c.eligibility}. Our trainers start from the basics and move at a comfortable pace.` },
          { question: 'Will I get a certificate?', answer: 'Yes. After completing the course and the final assessment you receive a Lycos certificate with a unique verification code that can be checked on our website.' },
          { question: 'Can I pay the fees in instalments?', answer: 'Yes, easy instalment options are available. Contact the office for details.' },
          { question: 'Are weekend or evening batches available?', answer: 'Yes, we run morning, afternoon and evening batches. Ask us about current availability.' },
        ],
        isFeatured: c.featured,
        status: 'PUBLISHED',
        sortOrder: i,
        metaTitle: `${c.title.split(':')[0]} Course in Kanpur | Lycos Computer Education`,
        metaDescription: c.short.slice(0, 160),
        modules: {
          create: c.modules.map(([title, topics], mi) => ({
            title,
            sortOrder: mi,
            topics: { create: topics.map((t, ti) => ({ title: t, sortOrder: ti })) },
          })),
        },
      },
    });
    courseIds[c.slug] = created.id;
  }

  // ---------- Testimonials ----------
  const testimonials: [string, string, number, string][] = [
    ['Priya Verma', 'adca', 5, 'The ADCA course at Lycos gave me the confidence to apply for office jobs. The teachers explain everything patiently and we practised on computers every day.'],
    ['Aman Gupta', 'tally-prime-with-gst', 5, 'I learned Tally and GST with real examples. Within a month of finishing I got a job as an accounts assistant at a firm in Kanpur.'],
    ['Sneha Yadav', 'ccc', 5, 'Cleared my CCC exam on the first attempt thanks to the regular mock tests. Highly recommended for government job aspirants.'],
    ['Rohit Singh', 'full-stack-web-development', 5, 'The full stack course is very practical. I built three projects for my portfolio and now work as a junior web developer.'],
    ['Anjali Mishra', 'graphic-designing', 4, 'Loved the design classes! I now take freelance design orders for local shops and coaching institutes.'],
    ['Mohd. Faizan', 'python-programming', 5, 'Python classes were fun and project-based. The faculty helped me a lot with logic building for my BCA exams.'],
  ];
  for (let i = 0; i < testimonials.length; i++) {
    const [studentName, slug, rating, review] = testimonials[i]!;
    const photo = await upload(await avatarArt(studentName, PALETTES[(i + 3) % PALETTES.length]!), `student-${i}.png`);
    await prisma.testimonial.create({ data: { studentName, courseId: courseIds[slug], rating, review, photo, sortOrder: i } });
  }

  // ---------- Gallery ----------
  const galleryCats = ['Classroom', 'Computer Lab', 'Events', 'Certificate Ceremony'];
  const galleryCatIds: string[] = [];
  for (let i = 0; i < galleryCats.length; i++) {
    const c = await prisma.galleryCategory.create({
      data: { name: galleryCats[i]!, slug: galleryCats[i]!.toLowerCase().replace(/\s+/g, '-'), sortOrder: i },
    });
    galleryCatIds.push(c.id);
  }
  const galleryItems: [string, number][] = [
    ['Morning batch in session', 0], ['Hands-on practical class', 1], ['Annual tech fest', 2], ['Certificate distribution 2025', 3],
    ['Tally practice session', 1], ['Python coding workshop', 0], ['Independence Day celebration', 2], ['Toppers felicitated', 3],
    ['New lab inauguration', 1], ['Career guidance seminar', 2], ['Design students showcase', 0], ['CCC exam preparation', 0],
  ];
  for (let i = 0; i < galleryItems.length; i++) {
    const [title, cat] = galleryItems[i]!;
    const portrait = i % 5 === 2;
    const [w, h] = portrait ? [900, 1200] : [1200, 800];
    const url = await upload(await sceneArt(title, PALETTES[i % PALETTES.length]!, 700 + i, w, h), `gallery-${i}.png`);
    await prisma.galleryItem.create({
      data: { type: 'IMAGE', url, width: w, height: h, title, caption: `${title} at Lycos Computer Education, Kanpur.`, categoryId: galleryCatIds[cat], sortOrder: i, createdAt: daysAgo(i * 6) },
    });
  }
  await prisma.galleryItem.create({
    data: {
      type: 'VIDEO',
      url: 'https://www.youtube.com/watch?v=ysz5S6PUM-U',
      thumbnail: 'https://img.youtube.com/vi/ysz5S6PUM-U/hqdefault.jpg',
      title: 'Campus tour (sample video)',
      caption: 'Replace with your own YouTube video from the admin panel.',
      categoryId: galleryCatIds[2],
      sortOrder: 99,
      createdAt: daysAgo(90),
    },
  });

  // ---------- Announcements ----------
  const ann = [
    ['Admissions open for the new ADCA & DCA batches', 'Limited seats in morning and evening batches. Visit the institute or enquire online to reserve your seat.', true, true],
    ['NIELIT CCC exam: form filling assistance available', 'Students appearing in the upcoming CCC exam can get free form-filling help at our office.', false, true],
    ['Free career counselling every Saturday', 'Meet our counsellors to choose the right course for your career goals. No appointment needed.', false, false],
    ['Certificate distribution ceremony held', 'Congratulations to all students who received their certificates this month. Certificates can be verified online.', false, false],
  ];
  for (let i = 0; i < ann.length; i++) {
    const [title, excerpt, isPinned, showInTicker] = ann[i]! as [string, string, boolean, boolean];
    const image = await upload(await sceneArt(title.slice(0, 34), PALETTES[(i + 4) % PALETTES.length]!, 800 + i, 1200, 700), `announcement-${i}.png`);
    await prisma.announcement.create({
      data: {
        title,
        slug: title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        excerpt,
        content: html(excerpt, 'For details, call us or visit the institute at 128/26, D Block, Kidwai Nagar, Kanpur.'),
        image,
        publishDate: daysAgo(i * 9),
        isPinned,
        showInTicker,
        status: 'PUBLISHED',
      },
    });
  }

  // ---------- Certificates ----------
  const certs: [string, string, string, string, string][] = [
    ['Priya Verma', 'Ramesh Verma', 'adca', 'A+', 'ACTIVE'],
    ['Aman Gupta', 'Sunil Gupta', 'tally-prime-with-gst', 'A', 'ACTIVE'],
    ['Sneha Yadav', 'Rajesh Yadav', 'ccc', 'S', 'ACTIVE'],
    ['Rohit Singh', 'Vijay Singh', 'full-stack-web-development', 'A+', 'ACTIVE'],
    ['Test Revoked', 'Sample Father', 'dca', 'B', 'REVOKED'],
  ];
  const certCodes: string[] = [];
  for (let i = 0; i < certs.length; i++) {
    const [studentName, fatherName, slug, grade, status] = certs[i]!;
    const course = courses.find((c) => c.slug === slug)!;
    const code = randomCode(12);
    const issueDate = daysAgo(30 + i * 20);
    const yr = issueDate.getFullYear();
    certCodes.push(`${studentName.padEnd(14)} ${status.padEnd(8)} code: ${code}`);
    await prisma.certificate.create({
      data: {
        studentName,
        fatherName,
        courseId: courseIds[slug],
        courseNameSnapshot: course.title,
        enrollmentNumber: `LCE-${yr}-${String(101 + i)}`,
        certificateNumber: `LCE/${yr}/${String(i + 1).padStart(5, '0')}`,
        verificationCode: code,
        issueDate,
        grade,
        status: status as any,
      },
    });
  }

  // ---------- Sample enquiries (for the dashboard charts) ----------
  const names = ['Rahul', 'Pooja', 'Vikas', 'Neha', 'Arjun', 'Kavya', 'Saurabh', 'Ritika', 'Deepak', 'Shivani', 'Manish', 'Ayesha'];
  const statuses = ['NEW', 'CONTACTED', 'FOLLOW_UP', 'CONVERTED', 'CLOSED'] as const;
  const slugs = Object.keys(courseIds);
  for (let i = 0; i < 36; i++) {
    await prisma.enquiry.create({
      data: {
        name: `${names[i % names.length]} (sample)`,
        phone: `98${String(10000000 + i * 7919).slice(0, 8)}`,
        email: null,
        courseId: courseIds[slugs[i % slugs.length]!],
        message: 'Please share fee details and batch timings.',
        sourcePage: i % 3 === 0 ? '/contact' : i % 3 === 1 ? '/courses' : '/',
        status: i < 4 ? 'NEW' : statuses[i % statuses.length]!,
        createdAt: daysAgo(Math.floor(i * 9.5)),
      },
    });
  }

  await prisma.activityLog.create({ data: { adminUserId: admin.id, action: 'SEED', entity: 'System', details: { note: 'Database seeded with sample content' } } });

  // Purge the website's cached pages so the new content shows immediately (ignored if the site isn't running).
  const site = (env.REVALIDATE_URL || env.frontendOrigins[0] || '').replace(/\/$/, '');
  if (site && env.REVALIDATE_SECRET) {
    await fetch(`${site}/api/revalidate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-revalidate-secret': env.REVALIDATE_SECRET },
      body: JSON.stringify({ tags: ['all'] }),
      signal: AbortSignal.timeout(5000),
    }).catch(() => undefined);
  }

  console.log('\nSeed complete.');
  console.log(`  Super Admin: ${email} / ${process.env.SEED_ADMIN_PASSWORD ? '(password from SEED_ADMIN_PASSWORD)' : password}`);
  console.log('  Sample certificates (try them on /verify-certificate):');
  certCodes.forEach((c) => console.log(`    ${c}`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
