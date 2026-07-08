import React, { useEffect, useState } from 'react';

interface LoginSplashProps {
  onComplete: () => void;
}

const LoginSplash: React.FC<LoginSplashProps> = ({ onComplete }) => {
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 2700);

    const completeTimer = setTimeout(() => {
      onComplete();
    }, 3200);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete]);

  // Generate random particles
  const particles = Array.from({ length: 15 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    size: Math.random() * 6 + 3,
    delay: Math.random() * 3,
    duration: Math.random() * 3 + 2,
  }));

  return (
    <>
      <style>{`
        @keyframes splashGradient {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        @keyframes splashLogoScale {
          0% { transform: scale(0.3); opacity: 0; }
          50% { transform: scale(1.1); }
          70% { transform: scale(0.95); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes splashGlow {
          0%, 100% { box-shadow: 0 0 20px rgba(52, 152, 219, 0.3); }
          50% { box-shadow: 0 0 40px rgba(52, 152, 219, 0.6), 0 0 60px rgba(52, 152, 219, 0.3); }
        }
        @keyframes splashTextFade {
          0% { opacity: 0; transform: translateY(10px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes splashSubtitle {
          0% { opacity: 0; transform: translateY(15px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes splashCar {
          0% { transform: translateX(100vw); }
          100% { transform: translateX(-150px); }
        }
        @keyframes splashParticle {
          0%, 100% { transform: translateY(0) translateX(0); opacity: 0.3; }
          25% { transform: translateY(-15px) translateX(8px); opacity: 0.7; }
          50% { transform: translateY(-25px) translateX(-5px); opacity: 0.5; }
          75% { transform: translateY(-10px) translateX(12px); opacity: 0.8; }
        }
        @keyframes splashProgress {
          0% { width: 0%; }
          100% { width: 100%; }
        }
        @keyframes splashFadeOut {
          0% { opacity: 1; }
          100% { opacity: 0; }
        }
      `}</style>
      <div
        className="absolute inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden rounded-2xl"
        style={{
          background: 'linear-gradient(-45deg, #4A6FA5, #3498DB, #2C3E50, #4A6FA5)',
          backgroundSize: '400% 400%',
          animation: 'splashGradient 6s ease infinite',
        }}
        dir="rtl"
      >
        {/* Floating particles */}
        {particles.map((p) => (
          <div
            key={p.id}
            className="absolute rounded-full bg-white/20"
            style={{
              left: p.left,
              top: p.top,
              width: p.size,
              height: p.size,
              animation: `splashParticle ${p.duration}s ease-in-out ${p.delay}s infinite`,
            }}
          />
        ))}

        {/* Center content */}
        <div className="flex flex-col items-center gap-4">
          {/* Logo "P" */}
          <div
            className="w-24 h-24 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center"
            style={{
              animation: 'splashLogoScale 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards, splashGlow 2s ease-in-out infinite',
            }}
          >
            <span className="text-white text-5xl font-extrabold select-none">P</span>
          </div>

          {/* Brand text */}
          <h1
            className="text-white text-4xl font-extrabold mt-4 opacity-0"
            style={{
              animation: 'splashTextFade 0.6s ease-out 0.6s forwards',
              fontFamily: 'Vazirmatn, sans-serif',
            }}
          >
            پارک‌یار
          </h1>

          {/* Subtitle */}
          <p
            className="text-white/80 text-lg font-medium opacity-0"
            style={{
              animation: 'splashSubtitle 0.6s ease-out 1s forwards',
              fontFamily: 'Vazirmatn, sans-serif',
            }}
          >
            سامانه هوشمند مدیریت پارکینگ
          </p>

          {/* Loading progress bar */}
          <div className="w-48 h-1.5 bg-white/20 rounded-full mt-6 overflow-hidden">
            <div
              className="h-full bg-white rounded-full"
              style={{
                animation: 'splashProgress 2.5s ease-out forwards',
              }}
            />
          </div>
        </div>

        {/* Animated car */}
        <div
          className="absolute bottom-16 text-4xl"
          style={{
            animation: 'splashCar 3s ease-in-out forwards',
          }}
        >
          🚗
        </div>
      </div>
    </>
  );
};

export default LoginSplash;
