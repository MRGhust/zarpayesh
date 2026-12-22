"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpLeft, ChevronDown, Send } from "lucide-react";

const FAQ_ITEMS = [
  {
    q: "منبع قیمت لحظه‌ای ارز، تتر، طلا، نقره و سکه کجاست؟",
    a: "تمامی نرخ‌های نمایش‌داده‌شده در تابلوهای زنده و تاریخچهٔ نمودارها مستقیماً از شبکه اطلاع‌رسانی طلا، سکه و ارز (TGJU.org) دریافت و پس از اعتبارسنجی به تومان و ریال نمایش داده می‌شوند. هیچ قیمت نمونه یا ساختگی در رابط زنده نمایش داده نمی‌شود.",
  },
  {
    q: "دلار مستتر در طلای ۱۸ عیار چگونه محاسبه می‌شود؟",
    a: "با تبدیل نرخ یک گرم طلای ۱۸ عیار به یک انس جهانی ۲۴ عیار ((طلای ۱۸ / ۰٫۷۵) × ۳۱٫۱۰۳۴۷۶۸) و تقسیم آن بر قیمت دلاری انس جهانی طلا، نرخ دلاری محاسبه‌شده توسط بازار داخلی طلا به دست می‌آید که معیار مهمی برای مقایسه با دلار نقدی است.",
  },
  {
    q: "حباب سکه امامی و ارزش ذاتی چگونه برآورد می‌شود؟",
    a: "ارزش ذاتی هر مسکوک بر پایه وزن استاندارد (مانند ۸٫۱۳۳ گرم با عیار ۲۱٫۶ برای سکه تمام) و نرخ لحظه‌ای طلای خالص محاسبه می‌شود. اختلاف قیمت بازار سکه با این ارزش ذاتی، حباب اسمی و درصدی سکه را نشان می‌دهد.",
  },
  {
    q: "آیا نرخ‌های سنا و نیما با ضریب ثابت نمایش داده می‌شوند؟",
    a: "خیر. فقط در صورتی که نرخ رسمی به صورت زنده از منبع اصلی دریافت شود نمایش داده خواهد شد؛ در غیر این صورت هیچ نرخ تقریبی یا ضریب ساختگی در زرپایش نمایش داده نمی‌شود.",
  },
];

export function MasterFooter() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <footer className="mt-12 border-t border-zp-border bg-zp-panel/50 w-full min-w-0">
      <div className="max-w-[1380px] mx-auto px-3.5 sm:px-6 py-10 space-y-10 min-w-0">
        {/* FAQ Accordion */}
        <section aria-label="پرسش‌های متداول">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
            <div>
              <p className="text-xs font-semibold text-zp-gold mb-1">
                شفافیت داده و روش محاسبه
              </p>
              <h2 className="text-base sm:text-lg font-black text-zp-text">
                پرسش‌های متداول زرپایش
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-zp-border bg-zp-panel overflow-hidden"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenIdx(isOpen ? null : idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-right text-xs sm:text-sm font-bold text-zp-text hover:bg-zp-elevated/60 transition-colors"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-zp-gold shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="overflow-hidden"
                      >
                        <p className="px-4 pb-4 text-xs text-zp-text-secondary leading-7 border-t border-zp-border/60 pt-3">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* Bot CTA & Links */}
        <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 items-center pt-6 border-t border-zp-border">
          <div className="space-y-2.5">
            <h3 className="text-base font-black text-zp-text">
              زرپایش | ایستگاه پایش ارز، تتر، طلا و سکه
            </h3>
            <p className="text-xs text-zp-text-secondary leading-7 max-w-xl">
              تمامی برآوردهای مبدل، فاکتور طلا و سبد دارایی برای آگاهی و تحلیل سریع
              ارائه می‌شوند و شامل کارمزد معاملات یا توصیه خرید و فروش نیستند. ساعت
              دریافت داده در مرورگر با ساعت آخرین اعلام نرخ در منبع تفکیک شده است.
            </p>
            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs font-semibold text-zp-text-secondary">
              <a
                href="https://www.tgju.org/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-zp-gold transition-colors"
              >
                منبع اصلی (TGJU)
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://t.me/az_be_ma_mabot"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-zp-gold transition-colors"
              >
                بات تلگرام
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </a>
              <a
                href="https://github.com/MRGhust/zarpayesh"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-zp-gold transition-colors"
              >
                مخزن پروژه
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-zp-border-strong/40 bg-zp-elevated p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-bold text-zp-text">
                گزارش خودکار و هشدار در تلگرام
              </p>
              <p className="text-xs text-zp-text-secondary leading-6">
                حتی وقتی سایت بسته است، قیمت‌ها و نمودارها را در پیوی یا گروه
                دریافت کنید.
              </p>
            </div>
            <a
              href="https://t.me/az_be_ma_mabot"
              target="_blank"
              rel="noreferrer"
              className="h-10 px-4 rounded-xl zp-btn-gold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              باز کردن بات
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
