import {
  Combine,
  Scissors,
  Minimize2,
  Image as ImageIcon,
  Images,
  FileText,
  Crop,
  RotateCw,
  ListOrdered,
  Calendar,
  CalendarHeart,
  PenLine,
  LockOpen,
  Lock,
  LayoutGrid,
  Hash,
  Stamp,
  CreditCard,
  Heart,
  EyeOff,
  ScanSearch,
  Sparkles,
  Table,
  ImagePlus,
  type LucideIcon } from "lucide-react";
import { TOOLS_DATA, type ToolData } from "./toolsData";

/**
 * The tool list with its icons attached.
 *
 * The strings live in `toolsData.ts`, which has no imports so that Node can
 * read it during the build. This file is the React-facing half and exists only
 * to pair each entry with a component. Adding a tool means editing the data
 * file and adding one line to ICONS below.
 */

export interface ToolEntry extends ToolData {
  icon: LucideIcon;
}

const ICONS: Record<string, LucideIcon> = {
  "redact-pdf": EyeOff,
  "pdf-safety-check": ScanSearch,
  "pdf-to-markdown": Sparkles,
  "bank-statement-to-excel": Table,
  "sign-pdf": PenLine,
  "protect-pdf": Lock,
  "unlock-pdf": LockOpen,
  "merge-pdf": Combine,
  "split-pdf": Scissors,
  "compress-pdf": Minimize2,
  "pdf-to-images": ImageIcon,
  "images-to-pdf": Images,
  "app": FileText,
  "resize-image": Minimize2,
  "id-photo-crop": Crop,
  "merge-photo-and-signature": ImagePlus,
  "rotate-pdf": RotateCw,
  "delete-pdf-pages": Scissors,
  "reorder-pdf-pages": ListOrdered,
  "2027-calendar": Calendar,
  "2027-photo-calendar": CalendarHeart,
  "organize-pdf": LayoutGrid,
  "add-page-numbers-to-pdf": Hash,
  "watermark-pdf": Stamp,
  "id-card-front-back-print": CreditCard,
  "love-coupon-maker": Heart,
};

export const TOOLS: ToolEntry[] = TOOLS_DATA.map((t) => ({ ...t, icon: ICONS[t.slug] }));
