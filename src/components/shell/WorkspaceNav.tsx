"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  Banknote,
  Gem,
  LayoutDashboard,
  LineChart,
} from "lucide-react";
import type { ViewTab } from "@/types/market";

export const WORKSPACE_TABS: {
  id: ViewTab;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "overview",
    label: "پیشخوان بازار",
    shortLabel: "پیشخوان",
    icon: LayoutDashboard,
  },
  {
    id: "forex",
    label: "ارز و تتر",
    shortLabel: "ارزها",
    icon: Banknote,
  },
  {
    id: "gold",
    label: "طلا، سکه و نقره",
    shortLabel: "طلا و سکه",
    icon: Gem,
  },
  {
    id: "technical",
    label: "نمودار و مقایسه",
    shortLabel: "نمودار",
    icon: LineChart,
  },
  {
    id: "tools",
    label: "مبدل و سبد دارایی",
    shortLabel: "مبدل",
    icon: ArrowLeftRight,
  },
];

interface WorkspaceNavProps {
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
}

export const WorkspaceNav: React.FC<WorkspaceNavProps> = ({
  activeTab,
  onTabChange,
}) => {
  return (
    <div className="w-full bg-zp-canvas border-b border-zp-border">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 overflow-x-auto no-scrollbar">
        <nav className="flex items-center gap-1.5 min-w-max h-12" aria-label="فضاهای کاری اصلی">
          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? "page" : undefined}
                className={`relative h-12 px-4 flex items-center gap-2 text-xs sm:text-[13px] font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-zp-gold-bright font-bold"
                    : "text-zp-text-secondary hover:text-zp-text"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="zp-nav-active"
                    transition={{ type: "spring", stiffness: 450, damping: 36 }}
                    className="absolute bottom-0 inset-x-2 h-[2px] rounded-full bg-zp-gold"
                  />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
