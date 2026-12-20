import type { IconType } from 'react-icons';
import {
  BsAward, BsBarChart, BsBook, BsBriefcase, BsBuilding, BsCalculator, BsCalendarCheck, BsCameraVideo, BsCashCoin,
  BsChatQuote, BsCheck2Circle, BsClipboardCheck, BsClock, BsCloud, BsCodeSlash, BsCpu, BsCurrencyRupee, BsDatabase,
  BsDisplay, BsEmojiSmile, BsFileEarmarkText, BsGear, BsGlobe, BsGraphUpArrow, BsHeadset, BsHeart, BsHouse, BsJournalCode,
  BsKeyboard, BsLaptop, BsLightbulb, BsLightning, BsMegaphone, BsMortarboard, BsPalette, BsPatchCheck, BsPcDisplay,
  BsPeople, BsPersonBadge, BsPersonVideo3, BsPhone, BsPiggyBank, BsPrinter, BsRocketTakeoff, BsShieldCheck, BsStar,
  BsStars, BsTrophy, BsWifi, BsWindow, BsTerminal, BsBezier2, BsCart, BsBank, BsHandThumbsUp, BsBullseye, BsTools,
} from 'react-icons/bs';

/** Curated icon set selectable in the admin panel (stored by name in the database). */
export const ICONS: Record<string, IconType> = {
  BsAward, BsBarChart, BsBook, BsBriefcase, BsBuilding, BsCalculator, BsCalendarCheck, BsCameraVideo, BsCashCoin,
  BsChatQuote, BsCheck2Circle, BsClipboardCheck, BsClock, BsCloud, BsCodeSlash, BsCpu, BsCurrencyRupee, BsDatabase,
  BsDisplay, BsEmojiSmile, BsFileEarmarkText, BsGear, BsGlobe, BsGraphUpArrow, BsHeadset, BsHeart, BsHouse, BsJournalCode,
  BsKeyboard, BsLaptop, BsLightbulb, BsLightning, BsMegaphone, BsMortarboard, BsPalette, BsPatchCheck, BsPcDisplay,
  BsPeople, BsPersonBadge, BsPersonVideo3, BsPhone, BsPiggyBank, BsPrinter, BsRocketTakeoff, BsShieldCheck, BsStar,
  BsStars, BsTrophy, BsWifi, BsWindow, BsTerminal, BsBezier2, BsCart, BsBank, BsHandThumbsUp, BsBullseye, BsTools,
};

export const ICON_NAMES = Object.keys(ICONS);

export function DynamicIcon({ name, size = 24, className }: { name?: string | null; size?: number; className?: string }) {
  const Icon = (name && ICONS[name]) || BsStars;
  return <Icon size={size} className={className} aria-hidden="true" />;
}
