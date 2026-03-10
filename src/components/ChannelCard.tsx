import { Play, Lock } from "lucide-react";

interface ChannelCardProps {
  image: string;
  name: string;
  viewers?: string;
  isLive?: boolean;
  delay?: number;
  isLocked?: boolean;
  onClick?: () => void;
}

const ChannelCard = ({ 
  image, 
  name, 
  viewers = "1.2K", 
  isLive = true,
  delay = 0,
  isLocked = false,
  onClick
}: ChannelCardProps) => {
  return (
    <div 
      className="relative group cursor-pointer card-hover rounded-xl overflow-hidden gradient-card border border-border animate-slide-up"
      style={{ animationDelay: `${delay}ms` }}
      onClick={onClick}
    >
      {/* Image Container */}
      <div className="aspect-video w-full overflow-hidden">
        <img
          src={image}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      {/* Live Badge */}
      {isLive && (
        <div className="absolute top-2 right-2">
          <span className="badge-live text-[10px]">● LIVE</span>
        </div>
      )}

      {/* Lock Overlay for non-subscribers */}
      {isLocked && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/70">
          <div className="text-center">
            <Lock className="w-8 h-8 text-primary mx-auto mb-1" />
            <span className="text-xs text-muted-foreground">Lipia Kutazama</span>
          </div>
        </div>
      )}

      {/* Hover Play - only if not locked */}
      {!isLocked && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
            <Play className="w-4 h-4 text-primary-foreground fill-primary-foreground ml-0.5" />
          </div>
        </div>
      )}

      {/* Info */}
      <div className="p-3">
        <h4 className="text-sm font-semibold text-foreground truncate">{name}</h4>
        <div className="flex items-center gap-2 mt-1">
          <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
          <span className="text-xs text-muted-foreground">{viewers} wanaotazama</span>
        </div>
      </div>
    </div>
  );
};

export default ChannelCard;
