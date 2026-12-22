"use client";

import React from "react";
import { motion } from "framer-motion";
import type { ViewTab } from "@/types/market";
import { WORKSPACE_TABS } from "./WorkspaceNav";

interface MobileDockProps {
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
}

export const MobileDock: React.FC<MobileDockProps> = ({
  activeTab,
  onTabChange,
}) => {
  return (
    <nav
      aria-label="ناوبری موبایل"
      className="fixed bottom-0 inset-x-0 z-40 md:hidden zp-header-glass border-t border-zp-border px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))]"
    >
      <div className="relative isolate grid grid-cols-5 gap-1">
        {WORKSPACE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? "page" : undefined}
              className={`relative min-h-[50px] flex flex-col items-center justify-center rounded-xl transition-colors ${
                isActive ? "text-zp-gold-bright font-bold" : "text-zp-text-secondary"
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="zp-mobile-dock-active"
                  transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-zp-gold-soft border border-zp-border-strong/50 z-0"
                />
              )}
              <Icon className="relative z-10 w-[18px] h-[18px]" />
              <span className="relative z-10 text-[10px] mt-1 leading-none whitespace-nowrap">
                {tab.shortLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
