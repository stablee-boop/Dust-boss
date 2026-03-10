import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Plus, Trash2, Edit, Upload, Link as LinkIcon, Tv, Loader2,
  Package, Settings, Users, BarChart3, CreditCard, LogOut,
  DollarSign, Calendar, TrendingUp, Eye, Flame, GripVertical,
  Key, Copy, Check, Bell, MessageCircle, ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAdmin } from "@/hooks/useAdmin";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";

interface Channel {
  id: string;
  name: string;
  image_url: string | null;
  stream_url: string;
  category: string | null;
  is_active: boolean;
}

interface Package {
  id: string;
  name: string;
  price: number;
  duration_days: number;
}

interface Stats {
  totalSubscribers: number;
  activeSubscribers: number;
  totalRevenue: number;
  todayRevenue: number;
  totalChannels: number;
}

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
    stream_url: string;
  };
}

interface ActivationToken {
  id: string;
  token: string;
  package_id: string;
  phone_number: string;
  is_used: boolean;
  used_at: string | null;
  expires_at: string;
  created_at: string;
  packages?: { name: string; duration_days: number };
}

const Admin = () => {
  const navigate = useNavigate();
  const { isAdmin, loading: adminLoading, user } = useAdmin();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Channels State
  const [channels, setChannels] = useState<Channel[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showChannelDialog, setShowChannelDialog] = useState(false);
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [channelForm, setChannelForm] = useState({
    name: "",
    stream_url: "",
    category: "General",
  });

  // Packages State
  const [packages, setPackages] = useState<Package[]>([]);
  const [showPackageDialog, setShowPackageDialog] = useState(false);
  const [editingPackage, setEditingPackage] = useState<Package | null>(null);
  const [packageForm, setPackageForm] = useState({
    name: "",
    price: "",
    duration_days: "",
  });

  // Stats
  const [stats, setStats] = useState<Stats>({
    totalSubscribers: 0,
    activeSubscribers: 0,
    totalRevenue: 0,
    todayRevenue: 0,
    totalChannels: 0,
  });

  // Subscriptions for viewing
  const [subscriptions, setSubscriptions] = useState<any[]>([]);

  // Trending Channels State
  const [trendingChannels, setTrendingChannels] = useState<TrendingChannel[]>([]);
  const [showTrendingDialog, setShowTrendingDialog] = useState(false);
  const [editingTrending, setEditingTrending] = useState<TrendingChannel | null>(null);
  const [trendingForm, setTrendingForm] = useState({
    channel_id: "",
    display_order: "0",
    viewers_display: "1.0K",
    is_live: true,
  });

  // Tokens State
  const [tokens, setTokens] = useState<ActivationToken[]>([]);
  const [showTokenDialog, setShowTokenDialog] = useState(false);
  const [tokenForm, setTokenForm] = useState({
    package_id: "",
    user_id: "",
    expires_days: "7",
  });
  const [generatedToken, setGeneratedToken] = useState("");
  const [copiedToken, setCopiedToken] = useState(false);

  // Expiring subscriptions state
  const [expiringSubscriptions, setExpiringSubscriptions] = useState<any[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);

  // Note: Admin access control is now handled by AdminGuard component in App.tsx
  // This component only renders if user is already verified as admin

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [isAdmin]);

  const fetchData = async () => {
    await Promise.all([
      fetchChannels(),
      fetchPackages(),
      fetchStats(),
      fetchSubscriptions(),
      fetchTrendingChannels(),
      fetchTokens(),
    ]);
    setLoading(false);
  };

  const fetchChannels = async () => {
    const { data } = await supabase
      .from("channels")
      .select("*")
      .order("created_at", { ascending: false });
    setChannels(data || []);
  };

  const fetchPackages = async () => {
    const { data } = await supabase
      .from("packages")
      .select("*")
      .order("price", { ascending: true });
    setPackages(data || []);
  };

  const fetchStats = async () => {
    // Get subscriptions stats
    const { data: subs } = await supabase
      .from("subscriptions")
      .select("*");

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const activeSubs = (subs || []).filter(s => 
      s.status === "active" && new Date(s.expires_at) > now
    );
    
    const totalRevenue = (subs || []).reduce((sum, s) => sum + (s.amount || 0), 0);
    const todayRevenue = (subs || [])
      .filter(s => new Date(s.created_at) >= todayStart)
      .reduce((sum, s) => sum + (s.amount || 0), 0);

    // Get channels count
    const { count: channelsCount } = await supabase
      .from("channels")
      .select("*", { count: "exact", head: true });

    setStats({
      totalSubscribers: subs?.length || 0,
      activeSubscribers: activeSubs.length,
      totalRevenue,
      todayRevenue,
      totalChannels: channelsCount || 0,
    });
  };

  const fetchSubscriptions = async () => {
    const { data } = await supabase
      .from("subscriptions")
      .select("*, packages(name)")
      .order("created_at", { ascending: false })
      .limit(50);
    setSubscriptions(data || []);
  };

  const fetchTrendingChannels = async () => {
    const { data } = await supabase
      .from("trending_channels")
      .select("*, channels(id, name, image_url, stream_url)")
      .order("display_order", { ascending: true });
    setTrendingChannels(data || []);
  };

  const fetchTokens = async () => {
    const { data } = await supabase
      .from("activation_tokens")
      .select("*, packages(name, duration_days)")
      .order("created_at", { ascending: false })
      .limit(50);
    setTokens(data || []);
  };

  // Generate random token
  const generateTokenString = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let result = "STB-";
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  // Token handlers
  const handleTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const token = generateTokenString();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(tokenForm.expires_days));

      const { error } = await supabase.from("activation_tokens").insert({
        token,
        package_id: tokenForm.package_id,
        phone_number: tokenForm.user_id, // Using user_id in phone_number field for tracking
        user_id: tokenForm.user_id || null, // Store user_id if provided
        expires_at: expiresAt.toISOString(),
        created_by: user?.id,
      });

      if (error) throw error;

      setGeneratedToken(token);
      toast.success("Token imetengenezwa!");
      fetchTokens();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const copyToken = (token: string) => {
    navigator.clipboard.writeText(token);
    setCopiedToken(true);
    toast.success("Token imenakiliwa!");
    setTimeout(() => setCopiedToken(false), 2000);
  };

  const handleDeleteToken = async (id: string) => {
    if (!confirm("Una uhakika?")) return;
    const { error } = await supabase.from("activation_tokens").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Imefutwa!");
      fetchTokens();
    }
  };

  // Check expiring subscriptions
  const checkExpiringSubscriptions = async () => {
    setLoadingNotifications(true);
    try {
      const { data, error } = await supabase.functions.invoke("subscription-expiry-notify");
      
      if (error) throw error;
      
      if (data?.notifications) {
        setExpiringSubscriptions(data.notifications);
        toast.success(`Wateja ${data.summary?.total || 0} wanasubscription zinazoisha`);
      }
    } catch (error: any) {
      console.error("Error checking subscriptions:", error);
      toast.error("Imeshindikana kuangalia subscriptions");
    } finally {
      setLoadingNotifications(false);
    }
  };

  // Open WhatsApp to notify customer
  const openWhatsAppNotify = (notification: any) => {
    const status = notification.status === "expired" ? "imeisha" : "inaisha hivi karibuni";
    const message = encodeURIComponent(
      `Habari! Subscription yako ya ${notification.package_name} ${status}.\n\nLipia sasa kupitia 0626941821 (Tumaini Joseph) ili kuendelea kutazama chaneli zote.\n\nBaada ya malipo, tuma screenshot WhatsApp hapa ili upate token mpya.`
    );
    window.open(`https://wa.me/${notification.phone}?text=${message}`, "_blank");
  };

  const closeTokenDialog = () => {
    setShowTokenDialog(false);
    setTokenForm({ package_id: "", user_id: "", expires_days: "7" });
    setGeneratedToken("");
  };

  // Trending handlers
  const handleTrendingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const data = {
        channel_id: trendingForm.channel_id,
        display_order: parseInt(trendingForm.display_order),
        viewers_display: trendingForm.viewers_display,
        is_live: trendingForm.is_live,
      };

      if (editingTrending) {
        const { error } = await supabase
          .from("trending_channels")
          .update(data)
          .eq("id", editingTrending.id);
        if (error) throw error;
        toast.success("Trending imebadilishwa!");
      } else {
        const { error } = await supabase.from("trending_channels").insert(data);
        if (error) throw error;
        toast.success("Trending imeongezwa!");
      }

      closeTrendingDialog();
      fetchTrendingChannels();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDeleteTrending = async (id: string) => {
    if (!confirm("Una uhakika?")) return;
    const { error } = await supabase.from("trending_channels").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Imefutwa!");
      fetchTrendingChannels();
    }
  };

  const openEditTrending = (trending: TrendingChannel) => {
    setEditingTrending(trending);
    setTrendingForm({
      channel_id: trending.channel_id,
      display_order: trending.display_order.toString(),
      viewers_display: trending.viewers_display,
      is_live: trending.is_live,
    });
    setShowTrendingDialog(true);
  };

  const closeTrendingDialog = () => {
    setShowTrendingDialog(false);
    setEditingTrending(null);
    setTrendingForm({ channel_id: "", display_order: "0", viewers_display: "1.0K", is_live: true });
  };

  // Channel handlers
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `channels/${fileName}`;
    
    const { error } = await supabase.storage
      .from("channel-images")
      .upload(filePath, file);

    if (error) throw error;

    // For private buckets, create a signed URL instead of public URL
    const { data } = await supabase.storage
      .from("channel-images")
      .createSignedUrl(filePath, 60 * 60 * 24 * 365); // 1 year expiry
    
    return data?.signedUrl || null;
  };

  const handleChannelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    
    try {
      let imageUrl = editingChannel?.image_url || null;
      if (selectedFile) imageUrl = await uploadImage(selectedFile);

      if (editingChannel) {
        const { error } = await supabase
          .from("channels")
          .update({ ...channelForm, image_url: imageUrl })
          .eq("id", editingChannel.id);
        if (error) throw error;
        toast.success("Channel imebadilishwa!");
      } else {
        const { error } = await supabase.from("channels").insert({
          ...channelForm,
          image_url: imageUrl,
        });
        if (error) throw error;
        toast.success("Channel imeongezwa!");
      }

      closeChannelDialog();
      fetchChannels();
      fetchStats();
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteChannel = async (id: string) => {
    if (!confirm("Una uhakika unataka kufuta?")) return;
    const { error } = await supabase.from("channels").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Imefutwa!");
      fetchChannels();
      fetchStats();
    }
  };

  const openEditChannel = (channel: Channel) => {
    setEditingChannel(channel);
    setChannelForm({
      name: channel.name,
      stream_url: channel.stream_url,
      category: channel.category || "General",
    });
    setImagePreview(channel.image_url);
    setShowChannelDialog(true);
  };

  const closeChannelDialog = () => {
    setShowChannelDialog(false);
    setEditingChannel(null);
    setChannelForm({ name: "", stream_url: "", category: "General" });
    setImagePreview(null);
    setSelectedFile(null);
  };

  // Package handlers
  const handlePackageSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const data = {
        name: packageForm.name,
        price: parseInt(packageForm.price),
        duration_days: parseInt(packageForm.duration_days),
      };

      if (editingPackage) {
        const { error } = await supabase
          .from("packages")
          .update(data)
          .eq("id", editingPackage.id);
        if (error) throw error;
        toast.success("Package imebadilishwa!");
      } else {
        const { error } = await supabase.from("packages").insert(data);
        if (error) throw error;
        toast.success("Package imeongezwa!");
      }

      closePackageDialog();
      fetchPackages();
    } catch (error: any) {
      toast.error(error.message);
    }
  };

  const handleDeletePackage = async (id: string) => {
    if (!confirm("Una uhakika?")) return;
    const { error } = await supabase.from("packages").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Imefutwa!");
      fetchPackages();
    }
  };

  const openEditPackage = (pkg: Package) => {
    setEditingPackage(pkg);
    setPackageForm({
      name: pkg.name,
      price: pkg.price.toString(),
      duration_days: pkg.duration_days.toString(),
    });
    setShowPackageDialog(true);
  };

  const closePackageDialog = () => {
    setShowPackageDialog(false);
    setEditingPackage(null);
    setPackageForm({ name: "", price: "", duration_days: "" });
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  if (adminLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdmin) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Admin Header */}
      <header className="sticky top-0 z-50 bg-card border-b border-border px-4 py-3">
        <div className="container mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center">
              <Tv className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-bold text-foreground">Admin Panel</h1>
              <p className="text-xs text-muted-foreground">Simamia mfumo wako</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Toka
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-card border border-border rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-500" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">TZS {stats.totalRevenue.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">Mapato Yote</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-blue-500" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">TZS {stats.todayRevenue.toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">Leo</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-purple-500" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.activeSubscribers}</p>
            <p className="text-xs text-muted-foreground">Wanaotazama Sasa</p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-orange-500/20 flex items-center justify-center">
                <Tv className="w-5 h-5 text-orange-500" />
              </div>
            </div>
            <p className="text-2xl font-bold text-foreground">{stats.totalChannels}</p>
            <p className="text-xs text-muted-foreground">Chaneli</p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="channels" className="space-y-4">
          <TabsList className="bg-card border border-border flex-wrap">
            <TabsTrigger value="channels" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Tv className="w-4 h-4 mr-2" />
              Chaneli
            </TabsTrigger>
            <TabsTrigger value="trending" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Flame className="w-4 h-4 mr-2" />
              Trending
            </TabsTrigger>
            <TabsTrigger value="packages" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Package className="w-4 h-4 mr-2" />
              Packages
            </TabsTrigger>
            <TabsTrigger value="subscribers" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Users className="w-4 h-4 mr-2" />
              Wateja
            </TabsTrigger>
            <TabsTrigger value="tokens" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Key className="w-4 h-4 mr-2" />
              Tokens
            </TabsTrigger>
            <TabsTrigger value="notifications" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Bell className="w-4 h-4 mr-2" />
              Arifa
            </TabsTrigger>
          </TabsList>

          {/* Channels Tab */}
          <TabsContent value="channels" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">Simamia Chaneli</h2>
              <Button onClick={() => setShowChannelDialog(true)} className="bg-gradient-primary">
                <Plus className="w-4 h-4 mr-2" />
                Ongeza
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {channels.map((channel) => (
                <div key={channel.id} className="bg-card border border-border rounded-2xl overflow-hidden">
                  {channel.image_url ? (
                    <img src={channel.image_url} alt={channel.name} className="w-full h-32 object-cover" />
                  ) : (
                    <div className="w-full h-32 bg-muted flex items-center justify-center">
                      <Tv className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                  <div className="p-4">
                    <h3 className="font-bold text-foreground">{channel.name}</h3>
                    <p className="text-sm text-muted-foreground mb-3">{channel.category}</p>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" className="flex-1" onClick={() => openEditChannel(channel)}>
                        <Edit className="w-4 h-4 mr-1" />
                        Badilisha
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteChannel(channel.id)} className="text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Trending Tab */}
          <TabsContent value="trending" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">Simamia Zinazotazamwa Sana</h2>
              <Button onClick={() => setShowTrendingDialog(true)} className="bg-gradient-primary">
                <Plus className="w-4 h-4 mr-2" />
                Ongeza
              </Button>
            </div>

            {trendingChannels.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-8 text-center">
                <Flame className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Hakuna chaneli za trending bado.</p>
                <p className="text-sm text-muted-foreground">Bonyeza "Ongeza" kuongeza chaneli kwenye trending.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {trendingChannels.map((trending, index) => (
                  <div key={trending.id} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/20 text-primary font-bold">
                      {index + 1}
                    </div>
                    {trending.channels?.image_url ? (
                      <img src={trending.channels.image_url} alt={trending.channels.name} className="w-16 h-12 object-cover rounded-lg" />
                    ) : (
                      <div className="w-16 h-12 bg-muted rounded-lg flex items-center justify-center">
                        <Tv className="w-6 h-6 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1">
                      <h3 className="font-bold text-foreground">{trending.channels?.name || "Unknown"}</h3>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          {trending.viewers_display}
                        </span>
                        {trending.is_live && (
                          <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-500 text-xs">● LIVE</span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => openEditTrending(trending)}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDeleteTrending(trending.id)} className="text-red-500">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Packages Tab */}
          <TabsContent value="packages" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">Simamia Packages</h2>
              <Button onClick={() => setShowPackageDialog(true)} className="bg-gradient-primary">
                <Plus className="w-4 h-4 mr-2" />
                Ongeza
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {packages.map((pkg) => (
                <div key={pkg.id} className="bg-card border border-border rounded-2xl p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-xl bg-gradient-primary flex items-center justify-center">
                      <Package className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground">{pkg.name}</h3>
                      <p className="text-sm text-muted-foreground">Siku {pkg.duration_days}</p>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-primary mb-4">TZS {pkg.price.toLocaleString()}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" className="flex-1" onClick={() => openEditPackage(pkg)}>
                      <Edit className="w-4 h-4 mr-1" />
                      Badilisha
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleDeletePackage(pkg.id)} className="text-red-500">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Subscribers Tab */}
          <TabsContent value="subscribers" className="space-y-4">
            <h2 className="text-xl font-bold">Wateja Waliojisajili</h2>
            
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Simu</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Package</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Kiasi</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Status</th>
                      <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Inaisha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {subscriptions.map((sub) => (
                      <tr key={sub.id}>
                        <td className="px-4 py-3 text-sm text-foreground">{sub.phone_number}</td>
                        <td className="px-4 py-3 text-sm text-foreground">{sub.packages?.name || "-"}</td>
                        <td className="px-4 py-3 text-sm text-foreground">TZS {sub.amount?.toLocaleString()}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-1 rounded-full text-xs ${
                            sub.status === "active" ? "bg-green-500/20 text-green-500" : "bg-red-500/20 text-red-500"
                          }`}>
                            {sub.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">
                          {new Date(sub.expires_at).toLocaleDateString("sw-TZ")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          {/* Tokens Tab */}
          <TabsContent value="tokens" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">Simamia Tokens</h2>
              <Button onClick={() => setShowTokenDialog(true)} className="bg-gradient-primary">
                <Plus className="w-4 h-4 mr-2" />
                Tengeneza Token
              </Button>
            </div>

            {tokens.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-8 text-center">
                <Key className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Hakuna tokens bado.</p>
                <p className="text-sm text-muted-foreground">Bonyeza "Tengeneza Token" kuunda token mpya.</p>
              </div>
            ) : (
              <div className="bg-card border border-border rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-muted/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Token</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Package</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Simu</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Status</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-foreground">Inaisha</th>
                        <th className="px-4 py-3 text-left text-sm font-semibold text-foreground"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {tokens.map((tok) => (
                        <tr key={tok.id}>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <code className="text-sm font-mono bg-muted px-2 py-1 rounded text-foreground">{tok.token}</code>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => copyToken(tok.token)}
                                className="h-7 w-7 p-0"
                              >
                                <Copy className="w-3 h-3" />
                              </Button>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-foreground">{tok.packages?.name || "-"}</td>
                          <td className="px-4 py-3 text-sm text-foreground">{tok.phone_number}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-1 rounded-full text-xs ${
                              tok.is_used 
                                ? "bg-muted text-muted-foreground" 
                                : new Date(tok.expires_at) < new Date()
                                  ? "bg-red-500/20 text-red-500"
                                  : "bg-green-500/20 text-green-500"
                            }`}>
                              {tok.is_used ? "Imetumika" : new Date(tok.expires_at) < new Date() ? "Imekwisha" : "Active"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {new Date(tok.expires_at).toLocaleDateString("sw-TZ")}
                          </td>
                          <td className="px-4 py-3">
                            {!tok.is_used && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                onClick={() => handleDeleteToken(tok.id)}
                                className="text-red-500 hover:text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold">Arifa za Subscription</h2>
              <Button 
                onClick={checkExpiringSubscriptions} 
                disabled={loadingNotifications}
                className="bg-gradient-primary"
              >
                {loadingNotifications ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Bell className="w-4 h-4 mr-2" />
                )}
                Angalia Zinazoisha
              </Button>
            </div>

            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-4">
              <p className="text-sm text-yellow-600 dark:text-yellow-400 flex items-center gap-2">
                <Bell className="w-4 h-4" />
                Bonyeza "Angalia Zinazoisha" kupata orodha ya wateja wanasubscription zinaisha au zimeisha. 
                Kisha unaweza kutuma ujumbe WhatsApp kwa kila mteja.
              </p>
            </div>

            {expiringSubscriptions.length === 0 ? (
              <div className="bg-card border border-border rounded-2xl p-8 text-center">
                <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">Bonyeza "Angalia Zinazoisha" kuona wateja.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {expiringSubscriptions.map((notification, index) => (
                  <div key={index} className="bg-card border border-border rounded-2xl p-4 flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      notification.status === "expired" 
                        ? "bg-destructive/20" 
                        : "bg-yellow-500/20"
                    }`}>
                      <Bell className={`w-5 h-5 ${
                        notification.status === "expired" 
                          ? "text-destructive" 
                          : "text-yellow-500"
                      }`} />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-foreground">
                        {notification.phone?.replace(/(\d{6})(\d+)/, "$1****")}
                      </p>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground">
                        <span>{notification.package_name}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs ${
                          notification.status === "expired" 
                            ? "bg-destructive/20 text-destructive" 
                            : "bg-yellow-500/20 text-yellow-600 dark:text-yellow-400"
                        }`}>
                          {notification.status === "expired" ? "Imeisha" : "Inaisha hivi karibuni"}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Expires: {new Date(notification.expires_at).toLocaleDateString("sw-TZ")}
                      </p>
                    </div>
                    <Button 
                      onClick={() => openWhatsAppNotify(notification)}
                      className="bg-green-600 hover:bg-green-700 gap-2"
                      size="sm"
                    >
                      <MessageCircle className="w-4 h-4" />
                      WhatsApp
                      <ExternalLink className="w-3 h-3" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Channel Dialog */}
      <Dialog open={showChannelDialog} onOpenChange={closeChannelDialog}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle>{editingChannel ? "Badilisha Channel" : "Ongeza Channel"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleChannelSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Jina</label>
              <Input
                value={channelForm.name}
                onChange={(e) => setChannelForm({ ...channelForm, name: e.target.value })}
                placeholder="Jina la channel"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Picha</label>
              <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
              {imagePreview ? (
                <div className="relative">
                  <img src={imagePreview} alt="Preview" className="w-full h-32 object-cover rounded-lg" />
                  <Button type="button" variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} className="absolute bottom-2 right-2">
                    <Upload className="w-4 h-4 mr-1" />
                    Badilisha
                  </Button>
                </div>
              ) : (
                <Button type="button" variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full h-32 border-dashed">
                  <Upload className="w-6 h-6 mr-2" />
                  Chagua picha
                </Button>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Stream URL</label>
              <Input
                value={channelForm.stream_url}
                onChange={(e) => setChannelForm({ ...channelForm, stream_url: e.target.value })}
                placeholder="https://..."
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Category</label>
              <Input
                value={channelForm.category}
                onChange={(e) => setChannelForm({ ...channelForm, category: e.target.value })}
                placeholder="Entertainment, News, Sports..."
              />
            </div>

            <Button type="submit" disabled={uploading} className="w-full bg-gradient-primary">
              {uploading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              {editingChannel ? "Hifadhi" : "Ongeza"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Package Dialog */}
      <Dialog open={showPackageDialog} onOpenChange={closePackageDialog}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle>{editingPackage ? "Badilisha Package" : "Ongeza Package"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePackageSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Jina</label>
              <Input
                value={packageForm.name}
                onChange={(e) => setPackageForm({ ...packageForm, name: e.target.value })}
                placeholder="Mfano: Daily, Weekly, Monthly"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Bei (TZS)</label>
              <Input
                type="number"
                value={packageForm.price}
                onChange={(e) => setPackageForm({ ...packageForm, price: e.target.value })}
                placeholder="Mfano: 1000"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Muda (Siku)</label>
              <Input
                type="number"
                value={packageForm.duration_days}
                onChange={(e) => setPackageForm({ ...packageForm, duration_days: e.target.value })}
                placeholder="Mfano: 7"
                required
              />
            </div>

            <Button type="submit" className="w-full bg-gradient-primary">
              {editingPackage ? "Hifadhi" : "Ongeza"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Trending Dialog */}
      <Dialog open={showTrendingDialog} onOpenChange={closeTrendingDialog}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle>{editingTrending ? "Badilisha Trending" : "Ongeza Trending"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleTrendingSubmit} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Chagua Channel</label>
              <Select
                value={trendingForm.channel_id}
                onValueChange={(value) => setTrendingForm({ ...trendingForm, channel_id: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Chagua channel..." />
                </SelectTrigger>
                <SelectContent>
                  {channels.map((ch) => (
                    <SelectItem key={ch.id} value={ch.id}>
                      {ch.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Nafasi (0 = juu kabisa)</label>
              <Input
                type="number"
                value={trendingForm.display_order}
                onChange={(e) => setTrendingForm({ ...trendingForm, display_order: e.target.value })}
                placeholder="0"
                min="0"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Watazamaji (mfano: 3.2K)</label>
              <Input
                value={trendingForm.viewers_display}
                onChange={(e) => setTrendingForm({ ...trendingForm, viewers_display: e.target.value })}
                placeholder="3.2K"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-sm text-muted-foreground">Inaonyesha Live?</label>
              <Switch
                checked={trendingForm.is_live}
                onCheckedChange={(checked) => setTrendingForm({ ...trendingForm, is_live: checked })}
              />
            </div>

            <Button type="submit" className="w-full bg-gradient-primary" disabled={!trendingForm.channel_id}>
              {editingTrending ? "Hifadhi" : "Ongeza"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Token Dialog */}
      <Dialog open={showTokenDialog} onOpenChange={closeTokenDialog}>
        <DialogContent className="bg-card border-border max-w-md">
          <DialogHeader>
            <DialogTitle>Tengeneza Token Mpya</DialogTitle>
          </DialogHeader>
          
          {generatedToken ? (
            <div className="space-y-4">
              <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 text-center">
                <p className="text-sm text-muted-foreground mb-2">Token Imetengenezwa!</p>
                <div className="flex items-center justify-center gap-2">
                  <code className="text-2xl font-mono font-bold text-green-500">{generatedToken}</code>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => copyToken(generatedToken)}
                  >
                    {copiedToken ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                Tuma token hii kwa mteja kupitia WhatsApp.
              </p>
              <Button onClick={closeTokenDialog} className="w-full" variant="outline">
                Funga
              </Button>
            </div>
          ) : (
            <form onSubmit={handleTokenSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">Chagua Package</label>
                <Select
                  value={tokenForm.package_id}
                  onValueChange={(value) => setTokenForm({ ...tokenForm, package_id: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Chagua package..." />
                  </SelectTrigger>
                  <SelectContent>
                    {packages.map((pkg) => (
                      <SelectItem key={pkg.id} value={pkg.id}>
                        {pkg.name} - TZS {pkg.price.toLocaleString()} ({pkg.duration_days} siku)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm text-muted-foreground">User ID ya Mteja</label>
                <Input
                  type="text"
                  value={tokenForm.user_id}
                  onChange={(e) => setTokenForm({ ...tokenForm, user_id: e.target.value.trim() })}
                  placeholder="Ingiza User ID (mteja anaipata kwenye profile yake)"
                  className="font-mono text-sm"
                />
                <p className="text-xs text-muted-foreground">
                  Mteja ataona User ID yake kwenye profile page (mfano: 2e2baaeb...)
                </p>
              </div>

              <Button
                type="submit" 
                className="w-full bg-gradient-primary" 
                disabled={!tokenForm.package_id}
              >
                <Key className="w-4 h-4 mr-2" />
                Tengeneza Token
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Admin;
