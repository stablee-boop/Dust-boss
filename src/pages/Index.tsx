import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import BottomNav from "@/components/BottomNav";
import HeroCarousel from "@/components/HeroCarousel";
import SectionHeader from "@/components/SectionHeader";
import ChannelCard from "@/components/ChannelCard";
import PaymentDialog from "@/components/PaymentDialog";
import TokenDialog from "@/components/TokenDialog";
import TrendingSection from "@/components/TrendingSection";
import VideoPlayer from "@/components/VideoPlayer";
import { useSubscription } from "@/hooks/useSubscription";
import { supabase } from "@/integrations/supabase/client";
import { Tv, Key } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

import azamSports from "@/assets/azam-sports.jpg";
import azamMovies from "@/assets/azam-movies.jpg";
import azamKids from "@/assets/azam-kids.jpg";
import azamMusic from "@/assets/azam-music.jpg";
import azamDocumentary from "@/assets/azam-documentary.jpg";
import azamLifestyle from "@/assets/azam-lifestyle.jpg";

interface Channel {
  id: string;
  name: string;
  image_url: string | null;
  category: string | null;
}

const defaultChannels = [
  {
    id: "1",
    image: azamSports,
    name: "Azam Sports",
    viewers: "5.2K",
  },
  {
    id: "2",
    image: azamMovies,
    name: "Azam Movies",
    viewers: "4.8K",
  },
  {
    id: "3",
    image: azamKids,
    name: "Azam Kids",
    viewers: "3.5K",
  },
  {
    id: "4",
    image: azamMusic,
    name: "Azam Music",
    viewers: "4.1K",
  },
  {
    id: "5",
    image: azamDocumentary,
    name: "Azam Documentary",
    viewers: "2.9K",
  },
  {
    id: "6",
    image: azamLifestyle,
    name: "Azam Lifestyle",
    viewers: "3.3K",
  },
];

interface TrendingChannel {
  id: string;
  channel_id: string;
  display_order: number;
  viewers_display: string;
  is_live: boolean;
  channels?: {
    id: string;
    name: string;
    image_url: string | null;
  };
}

const Index = () => {
  const navigate = useNavigate();
  const { hasActiveSubscription, loading, user, refreshSubscription } = useSubscription();
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showTokenDialog, setShowTokenDialog] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState<string>("");
  const [dbChannels, setDbChannels] = useState<Channel[]>([]);
  const [trendingChannels, setTrendingChannels] = useState<TrendingChannel[]>([]);
  
  // Video Player State
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [currentStreamUrl, setCurrentStreamUrl] = useState("");
  const [currentChannelName, setCurrentChannelName] = useState("");
  const [isTrial, setIsTrial] = useState(false);
  const [loadingStream, setLoadingStream] = useState(false);

  useEffect(() => {
    fetchChannels();
    fetchTrendingChannels();
  }, []);

  const fetchChannels = async () => {
    const { data } = await supabase
      .from("channels")
      .select("id, name, image_url, category")
      .eq("is_active", true)
      .order("created_at", { ascending: false });
    
    if (data) {
      setDbChannels(data);
    }
  };

  const fetchTrendingChannels = async () => {
    const { data } = await supabase
      .from("trending_channels")
      .select("*, channels(id, name, image_url)")
      .order("display_order", { ascending: true });
    
    if (data) {
      setTrendingChannels(data);
    }
  };

  const handleChannelClick = async (channelName: string, channelId?: string) => {
    if (!user) {
      navigate("/auth");
      return;
    }

    if (!channelId) return;

    setLoadingStream(true);
    try {
      // Fetch stream URL from server-side (validates subscription)
      const { data, error } = await supabase.functions.invoke("get-stream-url", {
        body: { channelId },
      });

      if (error || !data?.stream_url) {
        toast.error("Imeshindikana kupakia stream. Jaribu tena.");
        return;
      }

      setCurrentStreamUrl(data.stream_url);
      setCurrentChannelName(channelName);
      setIsTrial(data.isTrial);
      setShowVideoPlayer(true);
    } catch (err) {
      toast.error("Kuna tatizo. Jaribu tena.");
    } finally {
      setLoadingStream(false);
    }
  };

  const handleTrialEnd = () => {
    setShowVideoPlayer(false);
    setSelectedChannel(currentChannelName);
    setShowPaymentDialog(true);
  };

  // Transform trending channels from database
  const trendingForDisplay = trendingChannels.length > 0
    ? trendingChannels.map(tc => ({
        id: tc.channels?.id || tc.channel_id,
        image: tc.channels?.image_url || azamSports,
        name: tc.channels?.name || "Unknown",
        viewers: tc.viewers_display,
        channelId: tc.channels?.id || tc.channel_id,
        isLive: tc.is_live,
      }))
    : [];

  const allChannels = dbChannels.length > 0 
    ? dbChannels.map(ch => ({
        id: ch.id,
        image: ch.image_url || azamSports,
        name: ch.name,
        viewers: `${Math.floor(Math.random() * 5) + 1}.${Math.floor(Math.random() * 9)}K`,
        channelId: ch.id,
        isLive: true,
      }))
    : defaultChannels.map(ch => ({ ...ch, channelId: undefined, isLive: true }));

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <Header />

      {/* Main Content */}
      <main className="pt-20 pb-24 md:pb-8">
        <div className="container mx-auto px-4">
          {/* Subscription Status Banner */}
          {user && !loading && (
            <div className={`mb-4 p-3 rounded-xl text-sm flex items-center justify-between ${hasActiveSubscription ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}`}>
              <span>
                {hasActiveSubscription 
                  ? "✓ Package yako ni active - Tazama chaneli zote!" 
                  : "⏱ Trial mode - Sekunde 10 kwa chaneli. Lipia kupata ufikiaji kamili!"}
              </span>
              {!hasActiveSubscription && (
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => setShowTokenDialog(true)}
                  className="gap-1 text-xs border-yellow-500/50 text-yellow-400 hover:bg-yellow-500/20"
                >
                  <Key className="w-3 h-3" />
                  Token
                </Button>
              )}
            </div>
          )}

          {/* Hero Carousel */}
          <section className="mb-8">
            <HeroCarousel />
          </section>

          {/* Trending / Most Watched Section */}
          <TrendingSection 
            channels={trendingForDisplay.length > 0 ? trendingForDisplay : allChannels}
            onChannelClick={(channel) => handleChannelClick(channel.name, channel.channelId)}
            isLocked={!hasActiveSubscription}
          />

          {/* Live Now - Channels */}
          <section className="mb-8">
            <SectionHeader 
              title="LIVE NOW" 
              subtitle="Chaneli zinazorushwa moja kwa moja"
            />
            {allChannels.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4">
                {allChannels.map((channel, index) => (
                  <ChannelCard
                    key={channel.id}
                    image={channel.image}
                    name={channel.name}
                    viewers={channel.viewers}
                    isLive={true}
                    delay={index * 100}
                    isLocked={!hasActiveSubscription}
                    onClick={() => handleChannelClick(channel.name, channel.channelId)}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Tv className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                <p className="text-muted-foreground">Hakuna chaneli kwa sasa</p>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Bottom Navigation - Mobile */}
      <BottomNav />

      {/* Payment Dialog */}
      <PaymentDialog 
        open={showPaymentDialog}
        onOpenChange={setShowPaymentDialog}
        channelName={selectedChannel}
      />

      {/* Token Dialog */}
      <TokenDialog
        open={showTokenDialog}
        onOpenChange={setShowTokenDialog}
        onSuccess={refreshSubscription}
      />

      {/* Loading Stream Overlay */}
      {loadingStream && (
        <div className="fixed inset-0 z-[100] bg-black/80 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-white text-sm">Inapakia stream...</p>
          </div>
        </div>
      )}

      {/* Video Player */}
      {showVideoPlayer && (
        <VideoPlayer 
          streamUrl={currentStreamUrl}
          channelName={currentChannelName}
          onClose={() => setShowVideoPlayer(false)}
          isTrial={isTrial}
          trialSeconds={10}
          onTrialEnd={handleTrialEnd}
        />
      )}
    </div>
  );
};

export default Index;
