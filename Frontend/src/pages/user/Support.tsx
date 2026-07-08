import React, { useState } from 'react';
import { supportApi } from '../../api/support';
import PageHeader from '../../components/PageHeader';
import InputField from '../../components/InputField';
import Button from '../../components/Button';
import { LifeBuoy, Send, Paperclip, CheckCircle2, AlertCircle } from 'lucide-react';

export const Support: React.FC = () => {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || !message) {
      setError('موضوع و متن پیام الزامی است.');
      return;
    }

    setIsLoading(true);
    setSuccess(false);
    setError(null);

    try {
      await supportApi.sendTicket(subject, message);
      setSuccess(true);
      setSubject('');
      setMessage('');
      setFile(null);
    } catch (err: any) {
      setError(err.message || 'خطا در ارسال پیام پشتیبانی');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col">
      <PageHeader title="ارتباط با پشتیبانی پارک‌یار" />

      <div className="max-w-3xl w-full mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-300">
        
        {/* Info Sidebar */}
        <div className="md:col-span-1 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 text-right dir-rtl space-y-4">
          <div className="bg-parkyar-dark text-white w-12 h-12 rounded-2xl flex items-center justify-center shadow-md shadow-slate-900/10 mb-4">
            <LifeBuoy className="h-6 w-6" />
          </div>
          <h3 className="font-extrabold text-lg text-slate-800 dark:text-slate-100">راهنمای پشتیبانی</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-light">
            در صورت بروز هرگونه مشکل در فرآیند ثبت پلاک، رزرو جای پارک یا تراکنش‌های پرداخت، همکاران ما آماده پاسخگویی هستند.
          </p>
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700/50 text-xs text-slate-400 dark:text-slate-500 space-y-2">
            <div>ساعات پاسخگویی: ۲۴ ساعته</div>
            <div>زمان پاسخگویی تقریبی: کمتر از ۱ ساعت</div>
          </div>
        </div>

        {/* Support Form */}
        <div className="md:col-span-2 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-6 md:p-8">
          <form onSubmit={handleSubmit} className="space-y-4 text-right dir-rtl">
            {success && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm font-bold animate-fade-in">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>پیام شما با موفقیت ثبت شد. به زودی پاسخ خواهیم داد.</span>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm font-bold">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <InputField
              label="موضوع درخواست"
              placeholder="مثال: عدم فعال شدن رزرو پس از تراکنش"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />

            <div>
              <label className="block text-sm font-medium text-parkyar-text dark:text-slate-300 mb-1.5 text-right">
                متن پیام / شرح درخواست
              </label>
              <textarea
                rows={5}
                placeholder="جزئیات درخواست یا مشکل خود را به طور کامل شرح دهید..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full rounded-lg bg-parkyar-input/50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 py-2.5 px-3 focus:outline-none focus:ring-2 focus:ring-parkyar-accent/50 focus:border-parkyar-accent text-right text-parkyar-text dark:text-slate-200 placeholder-slate-400 transition-all text-sm leading-relaxed"
                required
              />
            </div>

            {/* File Upload Selector */}
            <div>
              <label className="block text-sm font-medium text-parkyar-text dark:text-slate-300 mb-1.5 text-right">
                پیوست تصویر یا مستندات (اختیاری)
              </label>
              <div className="flex items-center justify-between border border-dashed border-slate-300 dark:border-slate-600 rounded-lg p-4 bg-slate-50/50 dark:bg-slate-900/50 hover:bg-slate-100/30 dark:hover:bg-slate-900/80 transition-colors">
                <input
                  type="file"
                  id="support-file"
                  className="hidden"
                  onChange={(e) => {
                    const files = e.target.files;
                    if (files && files.length > 0) {
                      setFile(files[0]);
                    }
                  }}
                />
                <label
                  htmlFor="support-file"
                  className="cursor-pointer flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm py-2 px-4 rounded-lg transition-colors"
                >
                  <Paperclip className="h-4 w-4" />
                  انتخاب فایل
                </label>
                <span className="text-xs text-slate-400 dark:text-slate-500 font-medium truncate max-w-xs">
                  {file ? file.name : 'فایلی انتخاب نشده است (حداکثر ۵ مگابایت)'}
                </span>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-700/50">
              <Button type="submit" isLoading={isLoading} icon={<Send className="h-4 w-4 rotate-180" />}>
                ارسال پیام پشتیبانی
              </Button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
};
export default Support;
