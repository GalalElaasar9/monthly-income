import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  CheckCircle2,
  Clock,
  Trash2,
  Edit,
  Repeat,
  Plus,
  Tag,
  Briefcase,
  Calendar,
  Users,
  ChevronLeft,
  ChevronRight,
  Printer,
  ChevronDown,
  X
} from 'lucide-react';
import { CATEGORIES } from '../constants';
import CategoryIcon from './CategoryIcon';

export default function IncomeTable({
  incomes,
  jobs = [],
  wallets = [],
  profileConfig,
  currency,
  onEditIncome,
  onDeleteIncome,
  onToggleStatus,
  onOpenAddModal
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedJobFilter, setSelectedJobFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all'); // all, received, pending
  const [sortBy, setSortBy] = useState('date-desc'); // date-desc, date-asc, amount-desc, amount-asc
  const [statusPopover, setStatusPopover] = useState(null); // { item, statusDraft, walletIdDraft }

  useEffect(() => {
    if (!statusPopover) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setStatusPopover(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [statusPopover]);

  // Filter & Sort
  const filteredIncomes = useMemo(() => {
    return incomes
      .filter((item) => {
        const matchesSearch =
          item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (item.client && item.client.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (item.studentName && item.studentName.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (item.notes && item.notes.toLowerCase().includes(searchQuery.toLowerCase()));

        const selectedJobObj = jobs.find((j) => j.id === selectedJobFilter);
        const matchesJob =
          selectedJobFilter === 'all' ||
          item.jobId === selectedJobFilter ||
          (!item.jobId && selectedJobObj && item.category === selectedJobObj.category) ||
          (selectedJobFilter === 'job-center' && (item.title?.includes('سنتر') || item.client?.includes('سنتر') || item.category === 'center')) ||
          (selectedJobFilter === 'job-private' && (item.title?.includes('فريلانس') || item.title?.includes('خاص') || item.category === 'private'));
        const matchesStatus = statusFilter === 'all' || item.status === statusFilter;

        return matchesSearch && matchesJob && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'date-desc') return new Date(b.date) - new Date(a.date);
        if (sortBy === 'date-asc') return new Date(a.date) - new Date(b.date);
        if (sortBy === 'amount-desc') return b.amount - a.amount;
        if (sortBy === 'amount-asc') return a.amount - b.amount;
        return 0;
      });
  }, [incomes, searchQuery, selectedJobFilter, statusFilter, sortBy]);

  const filteredTotal = filteredIncomes.reduce((acc, curr) => acc + curr.amount, 0);

  const handlePrintReceipt = (item) => {
    const win = window.open('', '_blank', 'width=640,height=680');
    if (!win) return;
    const statusLabel = item.status === 'received' ? 'مُستلم بالكامل ✅' : 'قيد الانتظار ⏳';
    win.document.write(`<!doctype html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="utf-8" />
        <title>إيصال استلام - ${item.title}</title>
        <style>
          body { font-family: Tahoma, Arial, sans-serif; padding: 32px; background: #f8fafc; color: #0f172a; }
          .card { max-width: 520px; margin: 0 auto; background: #fff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 28px; }
          .head { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #10b981; padding-bottom: 14px; margin-bottom: 18px; }
          .brand { font-size: 20px; font-weight: bold; color: #059669; }
          .ref { font-size: 11px; color: #64748b; }
          .amt { font-size: 28px; font-weight: bold; color: #059669; text-align: center; background: #ecfdf5; padding: 14px; border-radius: 12px; margin: 16px 0; }
          .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px dashed #e2e8f0; font-size: 13px; }
          .lbl { color: #64748b; }
          .foot { text-align: center; font-size: 11px; color: #94a3b8; margin-top: 22px; }
        </style>
      </head>
      <body>
        <div class="card">
          <div class="head">
            <div class="brand">رصيدي • إيصال مالي</div>
            <div class="ref">مرجع: #${String(item.id || '').slice(-8).toUpperCase()}</div>
          </div>
          <div class="amt">${Number(item.amount || 0).toLocaleString('ar-EG')} ${currency.symbol}</div>
          <div class="row"><span class="lbl">البيان:</span><strong>${item.title || '-'}</strong></div>
          <div class="row"><span class="lbl">الطرف / العميل:</span><strong>${item.studentName || item.client || 'غير محدد'}</strong></div>
          <div class="row"><span class="lbl">التاريخ:</span><strong>${item.date || '-'}</strong></div>
          <div class="row"><span class="lbl">الحالة:</span><strong>${statusLabel}</strong></div>
          ${item.notes ? `<div class="row"><span class="lbl">ملاحظات:</span><strong>${item.notes}</strong></div>` : ''}
          <div class="foot">تم الإصدار إلكترونياً عبر منصة رصيدي</div>
        </div>
        <script>window.onload = () => { window.print(); };</script>
      </body>
      </html>`);
    win.document.close();
  };

  // Pagination: 8 items per page
  const ITEMS_PER_PAGE = 8;
  const [currentPage, setCurrentPage] = useState(1);

  // Reset page when filters or search change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedJobFilter, statusFilter, sortBy]);

  const totalPages = Math.ceil(filteredIncomes.length / ITEMS_PER_PAGE);
  const validCurrentPage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const startIndex = (validCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedIncomes = filteredIncomes.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden mb-12 transition-all">
      
      {/* Controls & Search Toolbar - Fully Responsive */}
      <div className="p-3.5 sm:p-5 border-b border-slate-200/80 dark:border-slate-800/80 flex flex-col lg:flex-row gap-3 sm:gap-4 justify-between items-stretch lg:items-center">
        
        {/* Search Input */}
        <div className="relative flex-1 max-w-full lg:max-w-md">
          <Search className="w-4 h-4 absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder={profileConfig?.kpi?.searchPlaceholder || 'ابحث بالاسم، المصدر، الملاحظات...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-4 pr-10 py-2.5 sm:py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 text-xs sm:text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 outline-none focus:ring-2 focus:ring-emerald-500 transition"
          />
        </div>

        {/* Filters Group */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-2.5">
          
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
            {/* Job Filter Dropdown */}
            <select
              value={selectedJobFilter}
              onChange={(e) => setSelectedJobFilter(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium rounded-xl px-2.5 sm:px-3 py-2 sm:py-2 text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="all">جميع جهات العمل</option>
              {jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.title}
                </option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full sm:w-auto bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium rounded-xl px-2 sm:px-2.5 py-2 sm:py-2 text-slate-700 dark:text-slate-200 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
            >
              <option value="date-desc">الأحدث أولاً</option>
              <option value="date-asc">الأقدم أولاً</option>
              <option value="amount-desc">الأعلى قيمة</option>
              <option value="amount-asc">الأقل قيمة</option>
            </select>
          </div>

          {/* Status Tabs */}
          <div className="grid grid-cols-3 sm:flex sm:items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700/80 text-xs font-medium w-full sm:w-auto">
            <button
              onClick={() => setStatusFilter('all')}
              className={`py-1.5 px-2 sm:px-3 rounded-lg transition text-center ${
                statusFilter === 'all'
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              الكل
            </button>
            <button
              onClick={() => setStatusFilter('received')}
              className={`py-1.5 px-2 sm:px-3 rounded-lg transition flex items-center justify-center gap-1 text-center ${
                statusFilter === 'received'
                  ? 'bg-emerald-500 text-white shadow-sm font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-emerald-500'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>مستلم</span>
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`py-1.5 px-2 sm:px-3 rounded-lg transition flex items-center justify-center gap-1 text-center ${
                statusFilter === 'pending'
                  ? 'bg-amber-500 text-white shadow-sm font-bold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-amber-500'
              }`}
            >
              <Clock className="w-3 h-3" />
              <span>معلق</span>
            </button>
          </div>

        </div>
      </div>

      {/* Empty State */}
      {filteredIncomes.length === 0 ? (
        <div className="py-14 sm:py-16 px-4 text-center">
          <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto mb-3 sm:mb-4 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
            <Tag className="w-7 h-7 sm:w-8 sm:h-8 opacity-40" />
          </div>
          <h3 className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-200 mb-1">
            لا توجد سجلات دخل مطابقة
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-5">
            {searchQuery || selectedJobFilter !== 'all' || statusFilter !== 'all'
              ? 'جرّب تغيير خيارات البحث أو الفلترة لعرض نتائج أكثر.'
              : 'لم تقم بتسجيل أي دخل في هذا الشهر حتى الآن.'}
          </p>
          <button
            onClick={onOpenAddModal}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            تسجيل دخل لهذا الشهر
          </button>
        </div>
      ) : (
        /* Table View (100% Width with Smooth Horizontal Overflow Scroll & Sticky Header) */
        <div className="w-full overflow-x-auto scrollbar-thin max-h-[620px] overflow-y-auto">
          <table className="w-full text-right border-collapse min-w-[680px]">
            <thead className="sticky top-0 z-20 shadow-sm border-b border-slate-200 dark:border-slate-700/80">
              <tr className="text-xs font-bold text-slate-600 dark:text-slate-300">
                <th className="py-3.5 px-4 sm:px-6 bg-slate-100 dark:bg-slate-800">مصدر الدخل / الوصف</th>
                <th className="py-3.5 px-4 bg-slate-100 dark:bg-slate-800">جهة العمل</th>
                <th className="py-3.5 px-4 bg-slate-100 dark:bg-slate-800">التاريخ</th>
                <th className="py-3.5 px-4 bg-slate-100 dark:bg-slate-800">المبلغ</th>
                <th className="py-3.5 px-4 text-center bg-slate-100 dark:bg-slate-800">الحالة</th>
                <th className="py-3.5 px-4 text-center bg-slate-100 dark:bg-slate-800">الإجراءات</th>
              </tr>
            </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-sm">
                {paginatedIncomes.map((item) => {
                  const matchedJob =
                    jobs.find((j) => j.id === item.jobId) ||
                    jobs.find((j) => j.category === item.category) ||
                    (item.title?.includes('سنتر') || item.client?.includes('سنتر') ? jobs.find((j) => j.id === 'job-center') : null) ||
                    (item.title?.includes('فريلانس') || item.title?.includes('خاص') ? jobs.find((j) => j.id === 'job-private') : null);
                  const categoryMeta = CATEGORIES.find((c) => c.id === item.category) || {
                    name: item.category,
                    color: matchedJob?.color || '#10b981',
                    icon: matchedJob?.icon || 'Briefcase'
                  };
                  const isReceived = item.status === 'received';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/50 transition group"
                    >
                      {/* Title & Details */}
                      <td className="py-4 px-4 sm:px-6">
                        <div className="flex items-start gap-3">
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 shadow-sm"
                            style={{
                              backgroundColor: `${matchedJob?.color || categoryMeta.color}18`,
                              color: matchedJob?.color || categoryMeta.color
                            }}
                          >
                            <CategoryIcon name={matchedJob?.icon || categoryMeta.icon} className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-900 dark:text-white">
                                {item.title}
                              </h4>
                              {item.isRecurring && (
                                <span
                                  title="دخل دوري متكرر كل شهر"
                                  className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                                >
                                  <Repeat className="w-2.5 h-2.5" />
                                  دوري
                                </span>
                              )}
                            </div>
                            
                            <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              {item.studentName ? (
                                <span className="font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                                  {profileConfig?.id === 'teacher' ? '🎓 الطالب:' : `👤 ${profileConfig?.clientSingular || 'العميل'}:`} {item.studentName}
                                </span>
                              ) : item.client ? (
                                <span className="font-medium text-slate-600 dark:text-slate-300">
                                  🏢 {item.client}
                                </span>
                              ) : null}

                              {item.notes && (
                                <span className="truncate max-w-xs text-slate-400 dark:text-slate-500">
                                  • {item.notes}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Job Stream Badge */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        {matchedJob ? (
                          <span
                            className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium"
                            style={{
                              backgroundColor: `${matchedJob.color}15`,
                              color: matchedJob.color,
                              border: `1px solid ${matchedJob.color}30`
                            }}
                          >
                            <CategoryIcon name={matchedJob.icon} className="w-3.5 h-3.5" />
                            <span>{matchedJob.title}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">عام</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-4 px-4 text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap font-medium">
                        {item.date}
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-4 whitespace-nowrap">
                        <div className="flex items-baseline gap-1 font-bold">
                          <span className="text-base text-slate-900 dark:text-white sensitive-amount tabular-nums">
                            {item.amount.toLocaleString('ar-EG')}
                          </span>
                          <span className="text-xs text-slate-400 font-normal">
                            {currency.symbol}
                          </span>
                        </div>
                      </td>

                      {/* Status Popover Trigger */}
                      <td className="py-4 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setStatusPopover({
                              item,
                              statusDraft: item.status || 'received',
                              walletIdDraft: item.walletId || wallets[0]?.id || ''
                            })
                          }
                          title="انقر لفتح قائمة تغيير الحالة"
                          className={`inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full font-semibold transition active:scale-95 border ${
                            isReceived
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                          }`}
                        >
                          {isReceived ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              <span>مُستلم</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              <span>معلق</span>
                            </>
                          )}
                          <ChevronDown className="w-3 h-3 opacity-70" />
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePrintReceipt(item)}
                            title="إيصال دفع / طباعة فاتورة"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 transition"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onEditIncome(item)}
                            title="تعديل هذا الدخل"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeleteIncome(item.id)}
                            title="حذف هذا الدخل"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-800 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
      )}

      {/* Pagination Bar (when filteredIncomes.length > 8) */}
      {totalPages > 1 && (
        <div className="p-3.5 sm:p-4 bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="text-slate-500 dark:text-slate-400 font-medium">
            عرض <span className="font-bold text-slate-800 dark:text-slate-200">{startIndex + 1} - {Math.min(startIndex + ITEMS_PER_PAGE, filteredIncomes.length)}</span> من أصل <span className="font-bold text-slate-800 dark:text-slate-200">{filteredIncomes.length}</span> بند دخْل
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={validCurrentPage === 1}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-1 font-bold shadow-sm active:scale-95"
            >
              <ChevronRight className="w-4 h-4" />
              <span>السابق</span>
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-8 h-8 rounded-xl text-xs font-bold transition flex items-center justify-center ${
                    validCurrentPage === pageNum
                      ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25 ring-2 ring-emerald-500/30'
                      : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/80 shadow-sm'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={validCurrentPage === totalPages}
              className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 dark:hover:bg-slate-700 transition flex items-center gap-1 font-bold shadow-sm active:scale-95"
            >
              <span>التالي</span>
              <ChevronLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Footer Bar */}
      {filteredIncomes.length > 0 && (
        <div className="p-3.5 sm:p-4 bg-slate-50/60 dark:bg-slate-800/40 border-t border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
          <div>
            عرض <span className="font-bold text-slate-700 dark:text-slate-200">{filteredIncomes.length}</span> من أصل <span className="font-bold text-slate-700 dark:text-slate-200">{incomes.length}</span> بند دخْل
          </div>
          <div className="flex items-center gap-2">
            <span>إجمالي المعروض:</span>
            <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
              {filteredTotal.toLocaleString('ar-EG')} {currency.symbol}
            </span>
          </div>
        </div>
      )}

      {/* Status Change Popover / Popup */}
      {statusPopover && typeof document !== 'undefined' && createPortal(
        <div
          onClick={() => setStatusPopover(null)}
          className="fixed inset-0 z-[110] bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4 animate-modal-in"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h4 className="text-sm font-black text-slate-900 dark:text-white">
                  تغيير حالة الاستلام
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {statusPopover.item.title} • {Number(statusPopover.item.amount || 0).toLocaleString('ar-EG')} {currency.symbol}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStatusPopover(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setStatusPopover((prev) => ({ ...prev, statusDraft: 'received' }))}
                className={`w-full p-3.5 rounded-2xl border text-right transition flex items-center gap-3 ${
                  statusPopover.statusDraft === 'received'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/20'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-300'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900 dark:text-white">مُستلم (تم التحصيل)</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">يُحسب ضمن الرصيد المحصل وأرصدة المحافظ</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStatusPopover((prev) => ({ ...prev, statusDraft: 'pending' }))}
                className={`w-full p-3.5 rounded-2xl border text-right transition flex items-center gap-3 ${
                  statusPopover.statusDraft === 'pending'
                    ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-500 ring-2 ring-amber-500/20'
                    : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-amber-300'
                }`}
              >
                <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-black text-slate-900 dark:text-white">معلق (قيد الانتظار)</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">يُعرض كمستحقات متوقعة لحين السداد</div>
                </div>
              </button>
            </div>

            {statusPopover.statusDraft === 'received' && wallets.length > 0 && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                  محفظة / حساب الاستلام:
                </label>
                <select
                  value={statusPopover.walletIdDraft}
                  onChange={(e) => setStatusPopover((prev) => ({ ...prev, walletIdDraft: e.target.value }))}
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="">-- بدون تحديد محفظة --</option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStatusPopover(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleStatus(
                    statusPopover.item.id,
                    statusPopover.statusDraft,
                    statusPopover.statusDraft === 'received' ? statusPopover.walletIdDraft : statusPopover.item.walletId
                  );
                  setStatusPopover(null);
                }}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-500/20 hover:opacity-95 transition active:scale-95"
              >
                حفظ الحالة
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

    </div>
  );
}
