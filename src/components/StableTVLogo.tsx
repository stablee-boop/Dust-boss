const StableTVLogo = () => {
  return (
    <div className="flex items-center">
      <span 
        className="text-2xl sm:text-3xl font-black tracking-tight stable-tv-text"
        style={{
          background: "linear-gradient(90deg, #FFD700, #FF69B4, #FFD700, #FF69B4, #FFD700)",
          backgroundSize: "300% 100%",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
        }}
      >
        Stable TV
      </span>

      <style>{`
        @keyframes gradient-flow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        
        @keyframes glow-pulse {
          0%, 100% { 
            filter: drop-shadow(0 0 8px rgba(255, 215, 0, 0.8)) drop-shadow(0 0 16px rgba(255, 105, 180, 0.6));
          }
          50% { 
            filter: drop-shadow(0 0 16px rgba(255, 215, 0, 1)) drop-shadow(0 0 32px rgba(255, 105, 180, 0.9));
          }
        }
        
        .stable-tv-text {
          animation: gradient-flow 2s ease-in-out infinite, glow-pulse 1.5s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
};

export default StableTVLogo;
