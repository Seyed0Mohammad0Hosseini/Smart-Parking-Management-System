import React, { useState } from 'react';
import { Bell, Check, CheckCircle2, Info } from 'lucide-react';
import Modal from './Modal';
import Button from './Button';

interface Notification {
  id: string;
  title: string;
  message: string;
  date: string;
  read: boolean;
  type: 'info' | 'success' | 'warning';
}

export const NotificationsBell: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      title: 'خوش آمدید!',
      message: 'به سیستم مدیریت هوشمند پارکینگ پارک‌یار خوش آمدید.',
      date: 'لحظاتی پیش',
      read: false,
      type: 'info',
    },
    {
      id: '2',
      title: 'تکمیل پروفایل',
      message: 'لطفاً برای استفاده از تمامی امکانات، پروفایل خود را تکمیل کنید.',
      date: '۱ ساعت پیش',
      read: false,
      type: 'warning',
    }
  ]);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedMessage, setSelectedMessage] = useState<Notification | null>(null);

  const unreadCount = notifications.filter(n => !n.read).length;
  const readCount = notifications.length - unreadCount;

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const clearReadMessages = () => {
    setNotifications(notifications.filter(n => !n.read));
    if (expandedId && notifications.find(n => n.id === expandedId)?.read) {
      setExpandedId(null);
    }
  };

  const handleMessageClick = (msg: Notification) => {
    setSelectedMessage(msg);
    // Mark as read when entering the detailed view
    if (!msg.read) {
      setNotifications(notifications.map(n => n.id === msg.id ? { ...n, read: true } : n));
    }
  };

  const markAsUnread = (id: string) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: false } : n));
    setSelectedMessage(null); // Go back to list
  };

  const handleClose = () => {
    setIsOpen(false);
    setTimeout(() => setSelectedMessage(null), 300); // reset after animation
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="relative p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-parkyar-accent"
        title="پیام‌ها و اعلان‌ها"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 border-2 border-white dark:border-slate-900"></span>
          </span>
        )}
      </button>

      <Modal isOpen={isOpen} onClose={handleClose} title="پیام‌ها و اعلان‌ها">
        <div className="flex flex-col h-[50vh] max-h-[500px]">
          {selectedMessage ? (
            /* --- Detail View --- */
            <div className="flex flex-col h-full animate-in slide-in-from-left-4 duration-300">
              <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100 dark:border-slate-700">
                <button
                  onClick={() => setSelectedMessage(null)}
                  className="p-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-lg transition-colors text-slate-600 dark:text-slate-300"
                  title="بازگشت به لیست"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </button>
                <div className="flex-1">
                  <h3 className="font-extrabold text-lg text-slate-800 dark:text-slate-100">{selectedMessage.title}</h3>
                  <span className="text-xs text-slate-400">{selectedMessage.date}</span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-700/50">
                  <p className="text-sm leading-loose text-slate-700 dark:text-slate-300 text-justify">
                    {selectedMessage.message}
                  </p>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 dark:border-slate-700 mt-2 flex justify-end gap-3">
                <Button variant="outline" onClick={() => markAsUnread(selectedMessage.id)}>
                  علامت‌گذاری به عنوان خوانده نشده
                </Button>
                <Button onClick={handleClose}>
                  بستن
                </Button>
              </div>
            </div>
          ) : (
            /* --- List View --- */
            <>
              {/* Header Action */}
              <div className="flex justify-between items-center mb-4 border-b border-slate-100 dark:border-slate-700 pb-3">
                <span className="text-sm font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full shrink-0">
                  {unreadCount} پیام جدید
                </span>
                <div className="flex gap-3">
                  {readCount > 0 && (
                    <button
                      onClick={clearReadMessages}
                      className="text-xs text-slate-500 hover:text-red-500 font-bold transition-colors"
                    >
                      پاک کردن خوانده شده‌ها
                    </button>
                  )}
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="text-xs text-parkyar-accent hover:text-parkyar-dark font-bold flex items-center gap-1 transition-colors"
                    >
                      <Check className="h-3.5 w-3.5" />
                      خواندن همه
                    </button>
                  )}
                </div>
              </div>

              {/* Messages List */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {notifications.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                    <Bell className="h-8 w-8 opacity-50" />
                    <span className="text-sm">هیچ پیامی ندارید</span>
                  </div>
                ) : (
                  notifications.map((n) => {
                    return (
                      <div
                        key={n.id}
                        onClick={() => handleMessageClick(n)}
                        className={`p-4 rounded-xl border transition-all duration-300 cursor-pointer group ${
                          n.read
                            ? 'bg-slate-50 border-slate-100 dark:bg-slate-800/30 dark:border-slate-800 opacity-70 hover:opacity-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                            : 'bg-white border-blue-100 shadow-sm dark:bg-slate-800 dark:border-blue-900/30 hover:border-blue-300 dark:hover:border-blue-500'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className={`mt-0.5 shrink-0 ${n.read ? 'text-slate-400' : 'text-blue-500'}`}>
                            {n.read ? <CheckCircle2 className="h-5 w-5" /> : <Info className="h-5 w-5" />}
                          </div>
                          <div className="flex-1 overflow-hidden">
                            <div className="flex justify-between items-start gap-2 mb-1">
                              <h4 className={`text-sm font-bold group-hover:text-parkyar-dark dark:group-hover:text-parkyar-accent transition-colors ${n.read ? 'text-slate-600 dark:text-slate-400' : 'text-slate-800 dark:text-slate-200'}`}>
                                {n.title}
                              </h4>
                              <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">{n.date}</span>
                            </div>
                            <p className={`text-xs leading-relaxed line-clamp-1 ${n.read ? 'text-slate-500' : 'text-slate-600 dark:text-slate-300'}`}>
                              {n.message}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Footer */}
              <div className="pt-4 border-t border-slate-100 dark:border-slate-700 mt-2 flex justify-end">
                <Button variant="outline" onClick={handleClose}>
                  بستن
                </Button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </>
  );
};

export default NotificationsBell;
