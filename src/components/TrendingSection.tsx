import { TrendingUp, Eye } from "lucide-react";

interface TrendingChannel {
  id: string;
  name: string;
  image: string;
  viewers: string;
  isLive: boolean;
  channelId?: string;
  streamUrl?: string;
}

interface TrendingSectionProps {
  channels: TrendingChannel[];
  onChannelClick: (channel: TrendingChannel) => void;
  isLocked: boolean;
}

const TrendingSection = ({ channels, onChannelClick, isLocked }: TrendingSectionProps) => {
  if (channels.length === 0) return null;

  // Sort by viewers to show most watched
  const trendingChannels = [...channels]
    .sort((a, b) => parseFloat(b.viewers) - parseFloat(a.viewers))
    .slice(0, 6);

  return (
    <section className="mb-8">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-5 h-5 text-primary" />
        <h2 className="text-lg font-bold text-foreground">Zinazotazamwa Sana</h2>
      </div>

      <div className="flex overflow-x-auto gap-3 pb-2 scrollbar-hide">
        {trendingChannels.map((channel, index) => (
          <button
            key={channel.id}
            onClick={() => onChannelClick(channel)}
            className="relative flex-shrink-0 w-32 rounded-xl overflow-hidden group"
          >
            {/* Rank Badge */}
            <div className="absolute top-2 left-2 z-10 w-6 h-6 rounded-full bg-primary flex items-center justify-center">
              <span className="text-xs font-bold text-primary-foreground">{index + 1}</span>
            </div>

            {/* Live Badge */}
            {channel.isLive && (
              <div className="absolute top-2 right-2 z-10">
                <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  LIVE
                </span>
              </div>
            )}

            {/* Image */}
            <div className="aspect-[4/5] overflow-hidden">
              <img
                src={channel.image}
                alt={channel.name}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
              />
              {/* Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
            </div>

            {/* Info */}
            <div className="absolute bottom-0 left-0 right-0 p-2">
              <h4 className="text-white text-xs font-semibold truncate">{channel.name}</h4>
              <div className="flex items-center gap-1 mt-0.5">
                <Eye className="w-3 h-3 text-white/70" />
                <span className="text-[10px] text-white/70">{channel.viewers}</span>
              </div>
            </div>

            {/* Lock overlay */}
            {isLocked && (
              <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                <span className="text-white text-xs">🔒</span>
              </div>
            )}
          </button>
        ))}
      </div>
    </section>
  );
};

export default TrendingSection;
