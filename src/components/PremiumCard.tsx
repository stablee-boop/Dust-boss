import { Play } from "lucide-react";

interface PremiumCardProps {
  image: string;
  title: string;
  subtitle: string;
  isPremium?: boolean;
  isLive?: boolean;
  delay?: number;
}

const PremiumCard = ({ 
  image, 
  title, 
  subtitle, 
  isPremium = false, 
  isLive = false,
  delay = 0 
}: PremiumCardProps) => {
  return (
    <div 
      className="relative group cursor-pointer card-hover rounded-xl overflow-hidden animate-fade-in"
      style={{ animationDelay: `${delay}ms` }}
    >
      {/* Image */}
      <div className="aspect-video w-full overflow-hidden">
        <img
          src={image}
          alt={title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      </div>

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent" />

      {/* Badges */}
      <div className="absolute top-3 left-3 flex gap-2">
        {isPremium && <span className="badge-premium">PREMIUM</span>}
        {isLive && <span className="badge-live">● LIVE</span>}
      </div>

      {/* Play Button */}
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div className="w-14 h-14 rounded-full bg-primary/90 flex items-center justify-center glow-primary transform scale-90 group-hover:scale-100 transition-transform">
          <Play className="w-6 h-6 text-primary-foreground fill-primary-foreground ml-1" />
        </div>
      </div>

      {/* Info */}
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <h3 className="text-lg font-semibold text-foreground truncate">{title}</h3>
        <p className="text-sm text-muted-foreground truncate">{subtitle}</p>
      </div>
    </div>
  );
};

export default PremiumCard;
