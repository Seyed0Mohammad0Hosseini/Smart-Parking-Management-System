import React from 'react';
import { Outlet } from 'react-router-dom';

export const AuthLayout: React.FC = () => {
  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-slate-950 font-sans antialiased select-none">
      {/* Right side: Branding & Tagline (Hidden on mobile) */}
      <div className="hidden md:flex md:w-1/2 bg-gradient-to-br from-parkyar-bgStart to-parkyar-bgEnd flex-col justify-between p-12 text-white relative overflow-hidden">
        {/* Subtle Background Pattern */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none"></div>
        
        {/* Brand Header */}
        <div className="flex items-center gap-3 z-10">
          <div className="bg-white text-parkyar-text w-12 h-12 rounded-xl flex items-center justify-center font-black text-2xl shadow-lg">
            P
          </div>
          <span className="font-extrabold text-2xl tracking-wider">
            پارک‌<span className="text-sky-300">یار</span>
          </span>
        </div>

        {/* Tagline & Illustration Description */}
        <div className="space-y-6 z-10 max-w-lg mb-12">
          <h2 className="text-4xl font-extrabold leading-tight text-right">
            سامانه هوشمند و یکپارچه مدیریت پارکینگ پارک‌یار
          </h2>
          <p className="text-lg text-slate-100/90 leading-relaxed text-right font-light">
            به راحتی آب خوردن جای پارک خود را رزرو کنید، پلاک خودروها را ثبت کنید و پارکینگ خود را هوشمندانه مدیریت کنید.
          </p>
          
          {/* Mock visual mockups container */}
          <div className="pt-8 flex items-center gap-4">
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-xl flex items-center gap-3 text-right">
              <span className="text-3xl">🚗</span>
              <div>
                <h5 className="font-bold text-sm">صرفه‌جویی در زمان</h5>
                <p className="text-xs text-slate-200">کاهش معطلی یافتن جای پارک</p>
              </div>
            </div>
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-xl flex items-center gap-3 text-right">
              <span className="text-3xl">💳</span>
              <div>
                <h5 className="font-bold text-sm">پرداخت آنلاین</h5>
                <p className="text-xs text-slate-200">سریع، امن و بدون واسطه</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Brand copyright */}
        <div className="z-10 text-xs text-slate-200/80 text-right">
          © ۱۴۰۵ پارک‌یار - تمامی حقوق محفوظ است.
        </div>
      </div>

      {/* Left side: Frosted Glass Auth Card Form */}
      <div className="w-full md:w-1/2 flex items-center justify-center p-6 bg-slate-900 md:bg-slate-950 relative overflow-hidden">
        {/* Animated gradients in bg */}
        <div className="absolute w-96 h-96 -top-48 -left-48 bg-parkyar-bgStart/20 rounded-full blur-3xl"></div>
        <div className="absolute w-96 h-96 -bottom-48 -right-48 bg-parkyar-accent/20 rounded-full blur-3xl"></div>

        <div className="w-full max-w-md bg-white/95 rounded-2xl shadow-2xl border border-slate-200/80 p-8 z-10 glassmorphism-card animate-in fade-in slide-in-from-bottom-8 duration-500 relative overflow-hidden">
          <Outlet />
        </div>
      </div>
    </div>
  );
};
export default AuthLayout;
