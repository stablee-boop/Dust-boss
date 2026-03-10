import { useState, useEffect } from "react";
import { ChevronLeft, ChevronRight, Play, Info } from "lucide-react";
import heroAzamSports from "@/assets/hero-azam-sports.jpg";
import heroAzamDrama from "@/assets/hero-azam-drama.jpg";
import heroAzamNews from "@/assets/hero-azam-news.jpg";

interface Slide {
  id: number;
  image: string;
  title: string;
  description: string;
  isPremium: boolean;
  isLive: boolean;
}

const slides: Slide[] = [
  {
    id: 1,
    image: heroAzamSports,
    title: "Azam Sports - Ligi Kuu Afrika",
    description: "Tazama mechi zote za ligi kuu za Afrika moja kwa moja. Komenteri kwa Kiswahili na wachambuzi bora wa michezo.",
    isPremium: true,
    isLive: true,
  },
  {
    id: 2,
    image: heroAzamDrama,
    title: "Azam Two - Drama za Kiafrika",
    description: "Drama bora za Kiafrika zinazogusa mioyo. Hadithi za familia, mapenzi na maisha ya kila siku.",
    isPremium: true,
    isLive: false,
  },
  {
    id: 3,
    image: heroAzamNews,
    title: "Azam News - Habari za Uhakika",
    description: "Habari za hivi punde kutoka Tanzania na Afrika nzima. Uchambuzi wa kina na wachambuzi wazoefu.",
    isPremium: false,
    isLive: true,
  },
];

const HeroCarousel = () => {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const slide = slides[currentSlide];

  return (
    <div className="relative w-full aspect-[16/9] md:aspect-[21/9] overflow-hidden rounded-xl md:rounded-2xl">
      {/* Background Image */}
      <div className="absolute inset-0">
        <img
          src={slide.image}
          alt={slide.title}
          className="w-full h-full object-cover transition-transform duration-700"
        />
        {/* Gradient Overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/60 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="absolute inset-0 flex items-end md:items-center p-4 md:p-8 lg:p-12">
        <div className="max-w-lg animate-fade-in" key={currentSlide}>
          {/* Badges */}
          <div className="flex gap-2 mb-3">
            {slide.isPremium && <span className="badge-premium">PREMIUM</span>}
            {slide.isLive && <span className="badge-live">● LIVE</span>}
          </div>

          {/* Title */}
          <h1 className="text-2xl md:text-4xl lg:text-5xl font-bold text-foreground mb-2 md:mb-4">
            {slide.title}
          </h1>

          {/* Description */}
          <p className="text-sm md:text-base text-muted-foreground mb-4 md:mb-6 line-clamp-2 md:line-clamp-3">
            {slide.description}
          </p>

          {/* Buttons */}
          <div className="flex gap-3">
            <button className="flex items-center gap-2 px-4 md:px-6 py-2.5 md:py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors glow-primary">
              <Play className="w-4 h-4 md:w-5 md:h-5 fill-current" />
              <span className="text-sm md:text-base">Tazama Sasa</span>
            </button>
            <button className="flex items-center gap-2 px-4 md:px-6 py-2.5 md:py-3 bg-secondary text-secondary-foreground rounded-lg font-semibold hover:bg-secondary/80 transition-colors">
              <Info className="w-4 h-4 md:w-5 md:h-5" />
              <span className="text-sm md:text-base hidden sm:inline">Maelezo Zaidi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Navigation Arrows */}
      <button
        onClick={prevSlide}
        className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/50 hover:bg-background/80 transition-colors hidden md:block"
      >
        <ChevronLeft className="w-6 h-6 text-foreground" />
      </button>
      <button
        onClick={nextSlide}
        className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 p-2 rounded-full bg-background/50 hover:bg-background/80 transition-colors hidden md:block"
      >
        <ChevronRight className="w-6 h-6 text-foreground" />
      </button>

      {/* Dots Indicator */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => goToSlide(index)}
            className={`h-1.5 rounded-full transition-all duration-300 ${
              index === currentSlide
                ? "w-8 bg-primary"
                : "w-1.5 bg-muted-foreground/50 hover:bg-muted-foreground"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

export default HeroCarousel;
