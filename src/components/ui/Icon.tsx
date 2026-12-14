import { config, type IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faInstagram, faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { faCalendar, faClock, faEnvelope } from "@fortawesome/free-regular-svg-icons";
import {
  faArrowLeft,
  faArrowRight,
  faArrowUpRightFromSquare,
  faBars,
  faBed,
  faCar,
  faCheck,
  faChevronDown,
  faChevronLeft,
  faChevronRight,
  faCircleExclamation,
  faCopy,
  faDiamondTurnRight,
  faFire,
  faLeaf,
  faLocationCrosshairs,
  faLocationDot,
  faLock,
  faMagnifyingGlass,
  faPhone,
  faQrcode,
  faRoute,
  faStar,
  faUsers,
  faUtensils,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { cn } from "@/lib/utils/format";

// Prevent runtime inline <style> injection; CSS is bundled cleanly via globals.css
config.autoAddCss = false;

const ICON_REGISTRY = {
  "arrow-right": faArrowRight,
  "arrow-left": faArrowLeft,
  "arrow-external": faArrowUpRightFromSquare,
  bars: faBars,
  close: faXmark,
  calendar: faCalendar,
  clock: faClock,
  location: faLocationDot,
  phone: faPhone,
  envelope: faEnvelope,
  utensils: faUtensils,
  bed: faBed,
  users: faUsers,
  search: faMagnifyingGlass,
  check: faCheck,
  alert: faCircleExclamation,
  "chevron-down": faChevronDown,
  "chevron-left": faChevronLeft,
  "chevron-right": faChevronRight,
  leaf: faLeaf,
  fire: faFire,
  star: faStar,
  whatsapp: faWhatsapp,
  instagram: faInstagram,
  copy: faCopy,
  qrcode: faQrcode,
  car: faCar,
  directions: faDiamondTurnRight,
  crosshairs: faLocationCrosshairs,
  lock: faLock,
  route: faRoute,
} as const satisfies Record<string, IconDefinition>;

export type IconName = keyof typeof ICON_REGISTRY;

export interface IconProps {
  name: IconName;
  className?: string;
  /** Provide an accessible label ONLY when the icon conveys meaning without visible text. */
  label?: string;
}

export function Icon({ name, className, label }: IconProps) {
  const icon = ICON_REGISTRY[name];

  return (
    <FontAwesomeIcon
      icon={icon}
      className={cn("inline-block h-[1em] w-[1em] shrink-0 align-[-0.125em]", className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
      focusable="false"
    />
  );
}
