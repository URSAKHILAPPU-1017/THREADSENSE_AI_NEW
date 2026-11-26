import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  CloudRain,
  CloudSun,
  Database,
  Droplets,
  Eye,
  Fingerprint,
  FolderHeart,
  Gauge,
  Heart,
  History,
  Home as HomeIcon,
  Layers3,
  Leaf,
  Menu,
  Moon,
  MoreHorizontal,
  Plus,
  RotateCcw,
  Ruler,
  Search,
  Shirt,
  Sparkles,
  Sun,
  Tag,
  Thermometer,
  Trash2,
  Upload,
  UserRound,
  WandSparkles,
  Wind,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildInventoryLooks,
  createLowConfidenceGarments,
  getModelProfile,
} from "@shared/threadsense-refinement";
import ThreadView3D from "@/components/ThreadView3D";
import BrandLogo from "@/components/BrandLogo";
import { trpc } from "@/lib/trpc";

type Stage = "splash" | "login" | "onboarding" | "dna" | "app";
type View =
  | "home"
  | "wardrobe"
  | "stylelab"
  | "threadview"
  | "favorites"
  | "history"
  | "planner"
  | "profile";
type Gender = "Male" | "Female" | "Other / Prefer not to say";
type Garment = {
  id: string;
  name: string;
  category: string;
  color: string;
  pattern: string;
  fit: string;
  style: string;
  tone: string;
  confidence?: number;
  material?: string;
  sleeve?: string;
  referenceImage?: string;
  imageUrl?: string;
  model3D?: string;
};
export type Outfit = {
  id: string;
  title: string;
  top: string;
  bottom: string;
  shoes: string;
  topColor: string;
  bottomColor: string;
  accent: string;
  occasion: string;
  score: number;
  reason: string;
  tags: string[];
  colorNote: string;
  gender?: Gender | "All";
  topImageUrl?: string;
  bottomImageUrl?: string;
  shoesImageUrl?: string;
};

const STYLE_TAGS = [
  "Minimal",
  "Smart casual",
  "Streetwear",
  "Classic",
  "Trendy",
  "Vintage",
  "Elegant",
  "Sporty",
  "Bold",
  "Comfortable",
  "Oversized",
  "Experimental",
];
const FIT_TAGS = [
  "Slim",
  "Regular",
  "Relaxed",
  "Oversized",
  "Tailored",
  "Loose",
  "Straight",
  "Comfortable",
];
const OCCASIONS = [
  "College",
  "Office",
  "Interview",
  "Date",
  "Party",
  "Wedding",
  "Travel",
  "Casual",
  "Dinner",
  "Workout",
  "Festival",
];
const WEATHER = ["Sunny", "Cloudy", "Rainy", "Cold", "Humid", "Windy"];
const DEFAULT_GARMENTS: Garment[] = [
  {
    id: "g1",
    name: "Midnight Oxford",
    category: "Shirt",
    color: "Navy",
    pattern: "Solid",
    fit: "Relaxed",
    style: "Smart casual",
    tone: "navy",
    referenceImage: "/wardrobe/navy-shirt.jpg",
  },
  {
    id: "g2",
    name: "Cloud Cotton Tee",
    category: "T-shirt",
    color: "White",
    pattern: "Solid",
    fit: "Regular",
    style: "Minimal",
    tone: "white",
    referenceImage: "/wardrobe/white-tee.png",
  },
  {
    id: "g3",
    name: "Rose Archive Shirt",
    category: "Shirt",
    color: "Dusty rose",
    pattern: "Micro stripe",
    fit: "Regular",
    style: "Vintage",
    tone: "rose",
    referenceImage: "/wardrobe/rose-shirt.jpg",
  },
  {
    id: "g4",
    name: "Graphite Trousers",
    category: "Trousers",
    color: "Charcoal",
    pattern: "Solid",
    fit: "Straight",
    style: "Tailored",
    tone: "charcoal",
    referenceImage: "/wardrobe/charcoal-trousers.jpg",
  },
  {
    id: "g5",
    name: "Stone Utility Pant",
    category: "Trousers",
    color: "Beige",
    pattern: "Solid",
    fit: "Relaxed",
    style: "Minimal",
    tone: "beige",
    referenceImage: "/wardrobe/stone-pants.jpg",
  },
  {
    id: "g6",
    name: "Indigo Straight Jeans",
    category: "Jeans",
    color: "Indigo",
    pattern: "Solid",
    fit: "Straight",
    style: "Casual",
    tone: "indigo",
    referenceImage: "/wardrobe/blue-jeans.jpg",
  },
  {
    id: "g7",
    name: "Oxblood Overshirt",
    category: "Jacket",
    color: "Oxblood",
    pattern: "Solid",
    fit: "Oversized",
    style: "Streetwear",
    tone: "oxblood",
    referenceImage: "/wardrobe/black-jacket.jpg",
  },
  {
    id: "g8",
    name: "Clean Court Sneakers",
    category: "Shoes",
    color: "White",
    pattern: "Minimal",
    fit: "Regular",
    style: "Minimal",
    tone: "sneakers",
    referenceImage: "/wardrobe/white-sneakers.jpg",
  },
  {
    id: "g9",
    name: "Summer Linen Shorts",
    category: "Shorts",
    color: "Khaki",
    pattern: "Solid",
    fit: "Relaxed",
    style: "Casual",
    tone: "beige",
    referenceImage: "/wardrobe/stone-pants.jpg",
  },
];
const OUTFITS: Outfit[] = [
  {
    id: "o1",
    title: "Quiet authority",
    top: "Midnight Oxford",
    bottom: "Stone Utility Pant",
    shoes: "Clean Court Sneakers",
    topColor: "navy",
    bottomColor: "beige",
    accent: "cobalt",
    occasion: "Office",
    score: 94,
    reason:
      "Your relaxed-fit preference meets a clean office silhouette. Navy and stone create controlled contrast without feeling overworked.",
    tags: ["Relaxed fit", "Balanced contrast", "Wardrobe-first"],
    colorNote:
      "Navy anchors the look while stone keeps the contrast warm and approachable.",
  },
  {
    id: "o2",
    title: "Gallery weekend",
    top: "Cloud Cotton Tee",
    bottom: "Graphite Trousers",
    shoes: "Clean Court Sneakers",
    topColor: "white",
    bottomColor: "charcoal",
    accent: "violet",
    occasion: "Casual",
    score: 92,
    reason:
      "A crisp monochrome base gives your bolder pieces room to breathe. It is comfortable enough for a long day, polished enough for anywhere after.",
    tags: ["Minimal", "Monochrome", "Easy movement"],
    colorNote:
      "A soft white-to-charcoal scale makes the silhouette feel longer and more intentional.",
  },
  {
    id: "o3",
    title: "Rose after hours",
    top: "Rose Archive Shirt",
    bottom: "Graphite Trousers",
    shoes: "Clean Court Sneakers",
    topColor: "rose",
    bottomColor: "charcoal",
    accent: "rose",
    occasion: "Dinner",
    score: 91,
    reason:
      "The micro-stripe shirt adds personality without leaving your clean-silhouette comfort zone. Charcoal gives the color space to feel refined.",
    tags: ["Soft statement", "Refined", "Dinner-ready"],
    colorNote:
      "Dusty rose and charcoal are an elegant near-complement with low visual noise.",
  },
  {
    id: "o4",
    title: "Indigo interval",
    top: "Oxblood Overshirt",
    bottom: "Indigo Straight Jeans",
    shoes: "Clean Court Sneakers",
    topColor: "oxblood",
    bottomColor: "indigo",
    accent: "orange",
    occasion: "Travel",
    score: 89,
    reason:
      "The oversized overshirt works with your streetwear signal while the straight jean keeps the proportion grounded and easy to move in.",
    tags: ["Layered", "Travel-proof", "Streetwear"],
    colorNote:
      "Oxblood and indigo sit close in depth, so the white sneaker creates the needed lift.",
  },
  {
    id: "o5",
    title: "Soft structure",
    top: "Midnight Oxford",
    bottom: "Graphite Trousers",
    shoes: "Clean Court Sneakers",
    topColor: "navy",
    bottomColor: "charcoal",
    accent: "cobalt",
    occasion: "Interview",
    score: 93,
    reason:
      "A dark tonal pairing communicates confidence while the sneaker keeps the look modern. It is a familiar outfit, tuned with intention.",
    tags: ["Confident", "Tonal", "Modern classic"],
    colorNote:
      "Analogous dark tones feel composed; a white shoe prevents the look from becoming heavy.",
  },
  {
    id: "o6",
    title: "Off-duty archive",
    top: "Cloud Cotton Tee",
    bottom: "Indigo Straight Jeans",
    shoes: "Clean Court Sneakers",
    topColor: "white",
    bottomColor: "indigo",
    accent: "mint",
    occasion: "College",
    score: 90,
    reason:
      "The most effortless combination in your closet, elevated by the clean proportions you keep gravitating toward.",
    tags: ["Comfortable", "Everyday", "High repeatability"],
    colorNote:
      "White and indigo are a reliable high-contrast pairing that stays timeless.",
  },
  {
    id: "o7",
    title: "Rain check",
    top: "Oxblood Overshirt",
    bottom: "Stone Utility Pant",
    shoes: "Clean Court Sneakers",
    topColor: "oxblood",
    bottomColor: "beige",
    accent: "violet",
    occasion: "Rainy",
    score: 88,
    reason:
      "The overshirt adds a practical layer for unsettled weather. A relaxed base keeps the look resilient, not fussy.",
    tags: ["Layered", "Weather-aware", "Relaxed"],
    colorNote:
      "Oxblood gives stone a richer edge while maintaining a grounded, earthy palette.",
  },
  {
    id: "o8",
    title: "The clean line",
    top: "Rose Archive Shirt",
    bottom: "Stone Utility Pant",
    shoes: "Clean Court Sneakers",
    topColor: "rose",
    bottomColor: "beige",
    accent: "rose",
    occasion: "Date",
    score: 90,
    reason:
      "A softer palette feels considered and personal. The relaxed trouser offsets the delicate color story with confident ease.",
    tags: ["Personal", "Soft contrast", "Date-ready"],
    colorNote:
      "Rose and beige are analogous warmth; the sneaker adds a quiet modern finish.",
  },
];

const NAV_ITEMS: { id: View; label: string; icon: typeof HomeIcon }[] = [
  { id: "home", label: "Overview", icon: HomeIcon },
  { id: "wardrobe", label: "Wardrobe", icon: Layers3 },
  { id: "stylelab", label: "Style Lab", icon: WandSparkles },
  { id: "threadview", label: "ThreadView", icon: Eye },
  { id: "favorites", label: "Favorites", icon: FolderHeart },
  { id: "history", label: "History", icon: History },
  { id: "planner", label: "Weekly planner", icon: CalendarDays },
];

function usePersistentState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = window.localStorage.getItem(key);
      if (!saved) return initial;
      const parsed = JSON.parse(saved) as T;
      if (Array.isArray(parsed) && Array.isArray(initial)) {
        const existingIds = new Set(parsed.map((item: any) => item?.id));
        const missing = (initial as any[]).filter((item: any) => item?.id && !existingIds.has(item.id));
        return [...parsed, ...missing] as unknown as T;
      }
      return parsed;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* local demo only */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

function OfficialLogoSlot({ compact = false }: { compact?: boolean }) {
  return <BrandLogo variant="full" size={compact ? "xs" : "sm"} />;
}

function BrandWordmark({ small = false }: { small?: boolean }) {
  return <BrandLogo variant="full" size={small ? "sm" : "md"} />;
}

function Pill({
  children,
  active = false,
  onClick,
  muted = false,
}: {
  children: React.ReactNode;
  active?: boolean;
  onClick?: () => void;
  muted?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`tag-pill ${active ? "is-active" : ""} ${muted ? "is-muted" : ""}`}
    >
      {children}
    </button>
  );
}

function SectionHeading({
  eyebrow,
  title,
  body,
  action,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h2>{title}</h2>
        {body && <p>{body}</p>}
      </div>
      {action}
    </div>
  );
}

function GarmentAssetStatus({ garment }: { garment: Garment }) {
  const imgSrc = garment.referenceImage || garment.imageUrl;
  return (
    <div className="garment-asset-status">
      {imgSrc ? (
        <img src={imgSrc} alt={`${garment.name} product reference`} />
      ) : (
        <div className="garment-asset-icon"><Layers3 size={22} /></div>
      )}
      <span>{garment.model3D ? "TRY-ON READY" : "PRODUCT REFERENCE"}</span>
      <strong>{garment.category}</strong>
      <small>{garment.model3D ? "3D model available" : "3D model not available"}</small>
    </div>
  );
}

function RealisticOutfitPreview({
  outfit,
  gender,
  mini = false,
}: {
  outfit: Outfit;
  gender: Gender;
  mini?: boolean;
}) {
  return (
    <ThreadView3D
      outfit={outfit}
      gender={gender}
      rotate={0}
      zoom={mini ? 0.9 : 1}
      skin={2}
      mini={mini}
    />
  );
}

function LoadingOverlay({ message }: { message: string }) {
  return (
    <div className="loading-overlay">
      <div className="loading-orbit">
        <span />
        <span />
        <span />
      </div>
      <div className="loading-title">{message}</div>
      <div className="loading-caption">Styling from what you already own</div>
    </div>
  );
}

export default function Home({
  initialView = "home",
  initialStage = "app",
}: {
  initialView?: View;
  initialStage?: Stage;
} = {}) {
  const [stage, setStage] = useState<Stage>(initialStage);
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [name, setName] = usePersistentState("threadsense-name", "Aarav");
  const [age, setAge] = usePersistentState("threadsense-age", "24");
  const [phone, setPhone] = usePersistentState("threadsense-phone", "");
  const [gender, setGender] = usePersistentState<Gender>(
    "threadsense-gender",
    "Other / Prefer not to say"
  );
  const [styles, setStyles] = usePersistentState<string[]>(
    "threadsense-styles",
    ["Minimal", "Smart casual"]
  );
  const [fits, setFits] = usePersistentState<string[]>("threadsense-fits", [
    "Relaxed",
  ]);
  const [customStyles, setCustomStyles] = usePersistentState<string[]>(
    "threadsense-custom-styles",
    []
  );
  const [customFits, setCustomFits] = usePersistentState<string[]>(
    "threadsense-custom-fits",
    []
  );
  const [customOccasions, setCustomOccasions] = usePersistentState<string[]>(
    "threadsense-custom-occasions",
    []
  );
  const [view, setView] = useState<View>(initialView);
  useEffect(() => {
    setView(initialView);
  }, [initialView]);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [garments, setGarments] = usePersistentState<Garment[]>(
    "threadsense-garments",
    DEFAULT_GARMENTS
  );

  const wardrobeListQuery = trpc.wardrobe.list.useQuery(
    { userId: name || "guest" },
    { retry: false, refetchOnWindowFocus: false }
  );
  const uploadAndRecognizeMutation = trpc.wardrobe.uploadAndRecognize.useMutation();
  const updateGarmentMutation = trpc.wardrobe.update.useMutation();
  const deleteGarmentMutation = trpc.wardrobe.delete.useMutation();

  useEffect(() => {
    if (wardrobeListQuery.data && wardrobeListQuery.data.length > 0) {
      const mapped: Garment[] = wardrobeListQuery.data.map(item => ({
        id: item.id,
        name: item.name,
        category: item.category,
        color: item.primaryColor,
        pattern: item.pattern || "Solid",
        fit: item.fit || "Regular",
        style: item.occasion || "Personal style",
        tone: item.tone || "navy",
        confidence: item.confidence ?? 90,
        material: item.fabric || "Cotton",
        sleeve: item.sleeve || undefined,
        referenceImage: item.imageUrl,
        imageUrl: item.imageUrl,
      }));
      setGarments(mapped);
    }
  }, [wardrobeListQuery.data, setGarments]);
  const [recommendationOutfits, setRecommendationOutfits] =
    useState<Outfit[]>(OUTFITS);
  const [favorites, setFavorites] = usePersistentState<Outfit[]>(
    "threadsense-favorites",
    [OUTFITS[0]]
  );
  const [history, setHistory] = usePersistentState<Outfit[]>(
    "threadsense-history",
    [OUTFITS[1], OUTFITS[4]]
  );
  const [planner, setPlanner] = usePersistentState<Record<string, string>>(
    "threadsense-planner",
    { Mon: "o1", Wed: "o6", Fri: "o3" }
  );
  const [selectedOccasion, setSelectedOccasion] = useState("Office");
  const [selectedWeather, setSelectedWeather] = useState("Cloudy");
  const [temperature, setTemperature] = useState(24);
  const [selectedFit, setSelectedFit] = useState("Relaxed");
  const [selectedStyles, setSelectedStyles] = useState<string[]>([
    "Minimal",
    "Smart casual",
  ]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(
    "Scanning your wardrobe..."
  );
  const [generated, setGenerated] = useState(false);
  const [outfitIndex, setOutfitIndex] = useState(0);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [swipeFeedback, setSwipeFeedback] = useState<"like" | "pass" | null>(
    null
  );
  const [selectedOutfit, setSelectedOutfit] = useState<Outfit>(OUTFITS[0]);
  const [threadRotate, setThreadRotate] = useState(0);
  const [threadZoom, setThreadZoom] = useState(1);
  const [skinTone, setSkinTone] = useState(2);
  const [dnaExpanded, setDnaExpanded] = useState(false);
  const [profileMenu, setProfileMenu] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<number | null>(null);
  const [pinchStart, setPinchStart] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Main application starts directly in app stage

  useEffect(() => {
    if (!isGenerating) return;
    const messages = [
      "Scanning your wardrobe...",
      "Understanding your style...",
      "Matching color harmony...",
      "Building your looks...",
    ];
    let index = 0;
    setLoadingMessage(messages[0]);
    const interval = window.setInterval(() => {
      index = (index + 1) % messages.length;
      setLoadingMessage(messages[index]);
    }, 520);
    const timer = window.setTimeout(() => {
      setIsGenerating(false);
      setGenerated(true);
      setOutfitIndex(0);
      setSwipeOffset(0);
      setSwipeFeedback(null);
      toast.success("8 looks built from your wardrobe");
    }, 1900);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timer);
    };
  }, [isGenerating]);

  const currentOutfit =
    recommendationOutfits[outfitIndex] ??
    recommendationOutfits[0] ??
    OUTFITS[0];
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 5) return "Good night";
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  }, []);
  const dnaLine = `${styles.slice(0, 2).join(" · ")} · ${fits[0] ?? "Regular"} fit · Neutral palette`;

  function selectView(next: View) {
    setView(next);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function toggleTag(
    value: string,
    collection: string[],
    setter: (next: string[]) => void
  ) {
    setter(
      collection.includes(value)
        ? collection.filter(tag => tag !== value)
        : [...collection, value]
    );
  }
  function completeOnboarding() {
    setStage("dna");
    setSelectedStyles(styles.length ? styles : ["Minimal"]);
    setSelectedFit(fits[0] ?? "Relaxed");
  }
  function startStudio() {
    setStage("app");
    setView("home");
    toast.success("Your style system is ready");
  }
  function selectGarment(garment: Garment) {
    const category = garment.category.toLowerCase();
    const next = { ...selectedOutfit };
    const stamp = Date.now();
    next.id = `outfit-select-${stamp}`;
    const garmentImage = garment.referenceImage || garment.imageUrl;

    if (
      category.includes("shirt") ||
      category.includes("tee") ||
      category.includes("top") ||
      category.includes("jacket") ||
      category.includes("overshirt") ||
      category.includes("coat")
    ) {
      next.top = garment.name;
      next.topColor = garment.tone;
      if (garmentImage) next.topImageUrl = garmentImage;
    } else if (
      category.includes("jean") ||
      category.includes("trouser") ||
      category.includes("pant") ||
      category.includes("short") ||
      category.includes("skirt")
    ) {
      next.bottom = garment.name;
      next.bottomColor = garment.tone;
      if (garmentImage) next.bottomImageUrl = garmentImage;
    } else if (category.includes("shoe") || category.includes("boot") || category.includes("sneaker")) {
      next.shoes = garment.name;
      if (garmentImage) next.shoesImageUrl = garmentImage;
    } else {
      next.top = garment.name;
      next.topColor = garment.tone;
      if (garmentImage) next.topImageUrl = garmentImage;
    }

    next.title = `${next.top} × ${next.bottom}`;
    setSelectedOutfit(next);
    setView("threadview");
    toast.success(`${garment.name} selected for ThreadView`);
  }
  function generateLooks() {
    const inventoryLooks = buildInventoryLooks(
      garments,
      selectedOccasion,
      selectedWeather,
      temperature,
      selectedFit,
      selectedStyles,
      gender
    );
    if (inventoryLooks.length > 0) {
      setRecommendationOutfits(inventoryLooks);
    } else if (garments.length === 0) {
      setRecommendationOutfits([]);
      toast.info("Your wardrobe is empty. Upload clothes to build personalized looks.");
    } else {
      setRecommendationOutfits(inventoryLooks);
    }
    setView("stylelab");
    setGenerated(false);
    setIsGenerating(true);
  }
  function openOutfit(outfit: Outfit) {
    setSelectedOutfit(outfit);
    setView("threadview");
  }
  function addFavorite(outfit: Outfit) {
    const stamp = Date.now();
    const randomHash = Math.random().toString(36).slice(2, 7);
    const favoriteSnapshot: Outfit = {
      ...outfit,
      id: `fav-${stamp}-${randomHash}`,
      title: outfit.title,
      top: outfit.top,
      bottom: outfit.bottom,
      shoes: outfit.shoes,
      topColor: outfit.topColor,
      bottomColor: outfit.bottomColor,
      accent: outfit.accent,
      occasion: outfit.occasion,
      score: outfit.score,
      reason: outfit.reason,
      tags: [...outfit.tags],
      colorNote: outfit.colorNote,
      gender: outfit.gender ?? gender,
      topImageUrl: outfit.topImageUrl,
      bottomImageUrl: outfit.bottomImageUrl,
      shoesImageUrl: outfit.shoesImageUrl,
    };
    setFavorites(prev => [favoriteSnapshot, ...prev]);
    toast.success("Saved look to Favorites");
  }
  function confirmOutfit(outfit: Outfit) {
    setSelectedOutfit(outfit);
    setHistory(
      [outfit, ...history.filter(item => item.id !== outfit.id)].slice(0, 12)
    );
    toast.success("Look confirmed — added to your history");
  }
  function handleSwipe(direction: "like" | "pass") {
    const outfit = currentOutfit;
    setSwipeFeedback(direction);
    setSwipeOffset(direction === "like" ? 520 : -520);
    if (direction === "like") addFavorite(outfit);
    setHistory(
      [outfit, ...history.filter(item => item.id !== outfit.id)].slice(0, 12)
    );
    window.setTimeout(() => {
      setOutfitIndex((outfitIndex + 1) % recommendationOutfits.length);
      setSwipeOffset(0);
      setSwipeFeedback(null);
    }, 240);
  }
  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    setDragStart(event.clientX);
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragStart !== null) setSwipeOffset(event.clientX - dragStart);
  }
  function handlePointerUp() {
    if (dragStart === null) return;
    const offset = swipeOffset;
    setDragStart(null);
    if (Math.abs(offset) > 80) handleSwipe(offset > 0 ? "like" : "pass");
    else setSwipeOffset(0);
  }
  async function handleUpload(files: FileList | null) {
    if (!files?.length) return;
    const imageFiles = Array.from(files).filter(file =>
      file.type.startsWith("image/")
    );
    if (!imageFiles.length) {
      toast.error("Please choose image files");
      return;
    }
    if (imageFiles.some(file => file.size > 10 * 1024 * 1024)) {
      toast.error("Please keep each wardrobe image under 10 MB");
      return;
    }
    setUploading(true);

    try {
      const newItems: Garment[] = [];
      for (const file of imageFiles) {
        toast.info(`Analyzing ${file.name} with AI vision...`);
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });

        setUploadedPreview(dataUrl);

        // Call backend tRPC recognition & persistent storage
        const saved = await uploadAndRecognizeMutation.mutateAsync({
          filename: file.name,
          base64Data: dataUrl,
          contentType: file.type,
          userId: name || "guest",
        });

        newItems.push({
          id: saved.id,
          name: saved.name,
          category: saved.category,
          color: saved.primaryColor,
          pattern: saved.pattern || "Solid",
          fit: saved.fit || "Regular",
          style: saved.occasion || "Personal style",
          tone: saved.tone || "navy",
          confidence: saved.confidence ?? 90,
          material: saved.fabric || "Cotton",
          sleeve: saved.sleeve || undefined,
          referenceImage: saved.imageUrl,
          imageUrl: saved.imageUrl,
        });
      }

      setGarments(prev => [...newItems, ...prev]);
      wardrobeListQuery.refetch();
      setUploading(false);
      toast.success(
        `Added ${newItems.length} recognized item${newItems.length > 1 ? "s" : ""} to your wardrobe`
      );
    } catch (err: any) {
      setUploading(false);
      toast.error(err?.message || "Failed to process and recognize uploaded images");
    }
  }

  async function handleUpdateGarment(id: string, patch: Partial<Garment>) {
    setGarments(current =>
      current.map(item => (item.id === id ? { ...item, ...patch } : item))
    );
    try {
      await updateGarmentMutation.mutateAsync({
        id,
        userId: name || "guest",
        patch: {
          name: patch.name,
          category: patch.category,
          primaryColor: patch.color,
          fit: patch.fit,
          fabric: patch.material,
          sleeve: patch.sleeve,
          occasion: patch.style,
          tone: patch.tone,
          confidence: patch.confidence,
        },
      });
      wardrobeListQuery.refetch();
    } catch (err) {
      console.warn("[Wardrobe] Update sync error:", err);
    }
  }

  async function handleDeleteGarment(id: string) {
    setGarments(current => current.filter(item => item.id !== id));
    try {
      await deleteGarmentMutation.mutateAsync({
        id,
        userId: name || "guest",
      });
      wardrobeListQuery.refetch();
      toast.success("Garment removed from wardrobe");
    } catch (err) {
      console.warn("[Wardrobe] Delete sync error:", err);
    }
  }
  function addPlanner(day: string) {
    setPlanner({ ...planner, [day]: selectedOutfit.id });
    toast.success(`${day} now has ${selectedOutfit.title}`);
  }

  if (stage === "splash")
    return <SplashScreen onSkip={() => setStage("login")} />;
  if (stage === "login")
    return (
      <LoginStage
        name={name}
        setName={setName}
        onLogin={() => {
          setStage("onboarding");
          setOnboardingStep(0);
        }}
      />
    );
  if (stage === "onboarding")
    return (
      <Onboarding
        step={onboardingStep}
        setStep={setOnboardingStep}
        name={name}
        setName={setName}
        age={age}
        setAge={setAge}
        phone={phone}
        setPhone={setPhone}
        gender={gender}
        setGender={setGender}
        styles={styles}
        setStyles={setStyles}
        fits={fits}
        setFits={setFits}
        customStyles={customStyles}
        setCustomStyles={setCustomStyles}
        customFits={customFits}
        setCustomFits={setCustomFits}
        onComplete={completeOnboarding}
      />
    );
  if (stage === "dna")
    return (
      <FashionDNA
        name={name}
        gender={gender}
        styles={styles}
        fits={fits}
        dnaLine={dnaLine}
        onEnter={startStudio}
      />
    );

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNavOpen ? "sidebar--open" : ""}`}>
        <div className="sidebar-top">
          <BrandLogo variant="full" size="sm" />
          <button
            type="button"
            className="mobile-close"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>
        <div className="sidebar-kicker">YOUR STYLE SYSTEM</div>
        <nav className="sidebar-nav" aria-label="Primary navigation">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                className={`nav-item ${view === item.id ? "is-active" : ""}`}
                onClick={() => selectView(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {item.id === "stylelab" && <span className="nav-live">AI</span>}
              </button>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="sustainability-mini">
            <Leaf size={15} />
            <div>
              <strong>Own less. Style more.</strong>
              <span>
                {garments.length} pieces ·{" "}
                {Math.max(18, garments.length * 3 + 13)} possible looks
              </span>
            </div>
          </div>
          <button
            type="button"
            className="profile-mini"
            onClick={() => selectView("profile")}
          >
            <div className="avatar">{name.slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{name || "Your profile"}</strong>
              <span>Fashion DNA active</span>
            </div>
            <MoreHorizontal size={15} />
          </button>
        </div>
      </aside>
      <main className="main-stage">
        <header className="topbar">
          <button
            type="button"
            className="mobile-menu"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div className="topbar-context">
            <span className="context-dot" />{" "}
            <span>
              {view === "stylelab"
                ? "STYLE LAB"
                : view === "threadview"
                  ? "THREADVIEW"
                  : view.replace("home", "OVERVIEW").toUpperCase()}
            </span>
          </div>
          <div className="topbar-actions">
            <button type="button" className="icon-button" aria-label="Help">
              <CircleHelp size={17} />
            </button>
            <button
              type="button"
              className="icon-button"
              aria-label="Notifications"
            >
              <span className="notification-dot" />
              <Zap size={17} />
            </button>
            <div className="topbar-brand">
              <BrandLogo variant="full" size="sm" />
            </div>
            <button
              type="button"
              className="topbar-profile"
              onClick={() => setProfileMenu(!profileMenu)}
            >
              <div className="avatar avatar--small">
                {name.slice(0, 1).toUpperCase()}
              </div>
              <ChevronDown size={14} />
            </button>
            {profileMenu && (
              <div className="profile-popover">
                <strong>{name}</strong>
                <span>{dnaLine}</span>
                <button type="button" onClick={() => selectView("profile")}>
                  View profile <ArrowUpRight size={13} />
                </button>
              </div>
            )}
          </div>
        </header>
        <div className="main-content">
          {view === "home" && (
            <HomeView
              name={name}
              greeting={greeting}
              gender={gender}
              garments={garments}
              favorites={favorites}
              history={history}
              selectedOutfit={selectedOutfit}
              onView={selectView}
              onGenerate={generateLooks}
              onOpen={openOutfit}
            />
          )}
          {view === "wardrobe" && (
            <WardrobeView
              garments={garments}
              uploading={uploading}
              uploadedPreview={uploadedPreview}
              fileInputRef={fileInputRef}
              onUpload={handleUpload}
              onPick={() => fileInputRef.current?.click()}
              onSelectGarment={selectGarment}
              onUpdateGarment={handleUpdateGarment}
              onDeleteGarment={handleDeleteGarment}
            />
          )}
          {view === "stylelab" && (
            <StyleLabView
              gender={gender}
              selectedOccasion={selectedOccasion}
              setSelectedOccasion={setSelectedOccasion}
              customOccasions={customOccasions}
              setCustomOccasions={setCustomOccasions}
              selectedWeather={selectedWeather}
              setSelectedWeather={setSelectedWeather}
              temperature={temperature}
              setTemperature={setTemperature}
              selectedFit={selectedFit}
              setSelectedFit={setSelectedFit}
              selectedStyles={selectedStyles}
              setSelectedStyles={setSelectedStyles}
              generated={generated}
              isGenerating={isGenerating}
              loadingMessage={loadingMessage}
              currentOutfit={currentOutfit}
              outfitIndex={outfitIndex}
              swipeOffset={swipeOffset}
              swipeFeedback={swipeFeedback}
              onGenerate={generateLooks}
              onSwipe={handleSwipe}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onOpen={openOutfit}
              onFavorite={addFavorite}
            />
          )}
          {view === "threadview" && (
            <ThreadView
              outfit={selectedOutfit}
              gender={gender}
              setGender={setGender}
              rotate={threadRotate}
              setRotate={setThreadRotate}
              zoom={threadZoom}
              setZoom={setThreadZoom}
              skin={skinTone}
              setSkin={setSkinTone}
              dnaExpanded={dnaExpanded}
              setDnaExpanded={setDnaExpanded}
              onFavorite={() => addFavorite(selectedOutfit)}
              onConfirm={() => confirmOutfit(selectedOutfit)}
              onPlanner={() => selectView("planner")}
            />
          )}
          {view === "favorites" && (
            <FavoritesView
              favorites={favorites}
              gender={gender}
              onOpen={openOutfit}
              onRemove={outfit =>
                setFavorites(favorites.filter(item => item.id !== outfit.id))
              }
            />
          )}
          {view === "history" && (
            <HistoryView history={history} onOpen={openOutfit} />
          )}
          {view === "planner" && (
            <PlannerView
              planner={planner}
              selectedOutfit={selectedOutfit}
              onPick={openOutfit}
              onAdd={addPlanner}
            />
          )}
          {view === "profile" && (
            <ProfileView
              name={name}
              age={age}
              phone={phone}
              gender={gender}
              styles={styles}
              fits={fits}
              dnaLine={dnaLine}
              onEdit={() => {
                setStage("onboarding");
                setOnboardingStep(0);
              }}
            />
          )}
        </div>
        <div className="mobile-bottom-nav">
          {NAV_ITEMS.slice(0, 5).map(item => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                className={view === item.id ? "is-active" : ""}
                onClick={() => selectView(item.id)}
              >
                <Icon size={18} />
                <span>{item.label.replace("Weekly planner", "Plan")}</span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}

function LoginStage({
  name,
  setName,
  onLogin,
}: {
  name: string;
  setName: (value: string) => void;
  onLogin: () => void;
}) {
  const [password, setPassword] = useState("••••••••");
  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    toast.success(`Welcome, ${name || "Aarav"}`);
    onLogin();
  }
  return (
    <div className="onboarding-page" style={{ justifyContent: "center", alignItems: "center", minHeight: "100vh" }}>
      <div className="onboarding-decoration onboarding-decoration--one" />
      <div className="onboarding-decoration onboarding-decoration--two" />
      <header className="onboarding-top" style={{ position: "absolute", top: 24, left: 32, right: 32 }}>
        <BrandLogo variant="full" size="md" />
      </header>
      <section className="onboarding-card" style={{ maxWidth: 440, width: "100%", padding: "40px 32px" }}>
        <div className="flex justify-center mb-6">
          <BrandLogo variant="full" size="lg" showTagline showSubtitle />
        </div>
        <div className="eyebrow" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <Sparkles size={14} /> SIGN IN TO YOUR STYLE SYSTEM
        </div>
        <h1 style={{ fontSize: "2rem", marginBottom: 8 }}>
          Welcome to<br />
          <em>ThreadSense AI.</em>
        </h1>
        <p className="lead" style={{ fontSize: "0.95rem", marginBottom: 24 }}>
          Sign in to begin your style journey and access your digital wardrobe.
        </p>
        <form onSubmit={handleSubmit} className="form-grid" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Your First Name</span>
            <input
              autoFocus
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Enter your name"
            />
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>Password</span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter password"
            />
          </label>
          <button
            type="submit"
            className="primary-button"
            style={{ width: "100%", justifyContent: "center", marginTop: 8, height: 44 }}
          >
            Sign In & Continue <ArrowRight size={16} />
          </button>
        </form>
      </section>
    </div>
  );
}

function SplashScreen({ onSkip }: { onSkip: () => void }) {
  return (
    <div className="splash-screen">
      <div className="splash-ribbon splash-ribbon--one" />
      <div className="splash-ribbon splash-ribbon--two" />
      <div className="splash-content">
        <div className="splash-hello">
          hello<span>.</span>
        </div>
        <div className="splash-brand">
          <BrandLogo variant="full" size="hero" showTagline showSubtitle />
        </div>
        <div className="splash-footer">
          <span>PERSONAL STYLE INTELLIGENCE</span>
          <button type="button" onClick={onSkip}>
            Enter studio <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

function Onboarding({
  step,
  setStep,
  name,
  setName,
  age,
  setAge,
  phone,
  setPhone,
  gender,
  setGender,
  styles,
  setStyles,
  fits,
  setFits,
  customStyles,
  setCustomStyles,
  customFits,
  setCustomFits,
  onComplete,
}: {
  step: number;
  setStep: (value: number) => void;
  name: string;
  setName: (value: string) => void;
  age: string;
  setAge: (value: string) => void;
  phone: string;
  setPhone: (value: string) => void;
  gender: Gender;
  setGender: (value: Gender) => void;
  styles: string[];
  setStyles: (value: string[]) => void;
  fits: string[];
  setFits: (value: string[]) => void;
  customStyles: string[];
  setCustomStyles: (value: string[]) => void;
  customFits: string[];
  setCustomFits: (value: string[]) => void;
  onComplete: () => void;
}) {
  const [customDraft, setCustomDraft] = useState("");
  const [customMode, setCustomMode] = useState<"style" | "fit" | null>(null);
  function addCustom() {
    const value = customDraft.trim();
    if (!value || !customMode) return;
    if (customMode === "style") {
      setCustomStyles([...customStyles, value]);
      setStyles([...styles, value]);
    } else {
      setCustomFits([...customFits, value]);
      setFits([...fits, value]);
    }
    setCustomDraft("");
    setCustomMode(null);
  }
  return (
    <div className="onboarding-page">
      <div className="onboarding-decoration onboarding-decoration--one" />
      <div className="onboarding-decoration onboarding-decoration--two" />
      <header className="onboarding-top">
        <BrandLogo variant="full" size="md" />
      </header>
      <div className="onboarding-progress">
        <span className="progress-step is-done">
          01 <b>Know me</b>
        </span>
        <i />
        <span className={step >= 1 ? "progress-step is-done" : "progress-step"}>
          02 <b>Find your language</b>
        </span>
        <i />
        <span className={step >= 2 ? "progress-step is-done" : "progress-step"}>
          03 <b>Find your fit</b>
        </span>
      </div>
      <section className="onboarding-card">
        {step === 0 && (
          <>
            <div className="eyebrow">WELCOME TO THREADSENSE</div>
            <h1>
              Let’s make your
              <br />
              <em>closet feel bigger.</em>
            </h1>
            <p className="lead">
              A personal style system that learns what you love, then helps you
              make more from the pieces you already own.
            </p>
            <div className="form-grid">
              <label>
                <span>What should we call you?</span>
                <input
                  autoFocus
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Your first name"
                />
              </label>
              <label>
                <span>Your age</span>
                <input
                  value={age}
                  onChange={e => setAge(e.target.value)}
                  inputMode="numeric"
                  placeholder="Optional"
                />
              </label>
              <label className="form-span">
                <span>
                  Phone number <small>optional</small>
                </span>
                <input
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  inputMode="tel"
                  placeholder="We’ll never share this"
                />
              </label>
            </div>
            <div className="gender-block">
              <div className="gender-heading">
                <span>Gender</span>
                <small>
                  Used only to tune model presentation and fit signals.
                </small>
              </div>
              <div className="gender-options">
                {(
                  ["Male", "Female", "Other / Prefer not to say"] as Gender[]
                ).map((option, index) => (
                  <button
                    type="button"
                    key={`gender-${index}-${option.toLowerCase()}`}
                    className={`gender-option ${gender === option ? "is-active" : ""}`}
                    onClick={() => setGender(option)}
                  >
                    <span
                      className={`gender-symbol gender-symbol--${option === "Male" ? "male" : option === "Female" ? "female" : "neutral"}`}
                    />
                    {option}
                    {gender === option && <Check size={14} />}
                  </button>
                ))}
              </div>
            </div>
            <button
              type="button"
              className="primary-button"
              onClick={() => setStep(1)}
            >
              Continue <ArrowRight size={16} />
            </button>
            <p className="privacy-note">
              <Fingerprint size={14} /> Your data stays yours. Phone number is
              optional.
            </p>
          </>
        )}
        {step === 1 && (
          <>
            <div className="eyebrow">YOUR STYLE LANGUAGE</div>
            <h1>
              What does your style
              <br />
              <em>feel like?</em>
            </h1>
            <p className="lead">
              Choose everything that feels true. We’ll tune your Fashion DNA as
              you interact.
            </p>
            <div className="tag-grid">
              {Array.from(new Set([...STYLE_TAGS, ...customStyles])).map(
                (tag, index) => (
                  <Pill
                    key={`style-option-${index}-${tag.toLowerCase().replace(/\s+/g, "-")}`}
                    active={styles.includes(tag)}
                    onClick={() =>
                      setStyles(
                        styles.includes(tag)
                          ? styles.filter(item => item !== tag)
                          : [...styles, tag]
                      )
                    }
                  >
                    {tag}
                  </Pill>
                )
              )}
              <Pill muted onClick={() => setCustomMode("style")}>
                + Add your own
              </Pill>
            </div>
            {customMode === "style" && (
              <div className="custom-tag-editor">
                <input
                  autoFocus
                  value={customDraft}
                  onChange={e => setCustomDraft(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addCustom()}
                  placeholder="Name your style signal"
                />
                <button type="button" onClick={addCustom}>
                  <Check size={15} />
                </button>
              </div>
            )}
            <div className="selection-count">
              <Sparkles size={14} /> {styles.length || 0} signals selected
            </div>
            <div className="onboarding-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setStep(0)}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => setStep(2)}
              >
                Continue <ArrowRight size={16} />
              </button>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <div className="eyebrow">THE WAY YOU LIKE TO MOVE</div>
            <h1>
              Find your
              <br />
              <em>ideal fit.</em>
            </h1>
            <p className="lead">
              Fit is personal. Select the silhouettes that make you feel most
              like yourself.
            </p>
            <div className="fit-grid">
              {Array.from(new Set([...FIT_TAGS, ...customFits])).map((tag, index) => (
                <button
                  type="button"
                  key={`fit-option-${index}-${tag.toLowerCase().replace(/\s+/g, "-")}`}
                  onClick={() =>
                    setFits(
                      fits.includes(tag)
                        ? fits.filter(item => item !== tag)
                        : [...fits, tag]
                    )
                  }
                  className={`fit-card ${fits.includes(tag) ? "is-active" : ""}`}
                >
                  <span className="fit-line fit-line--{tag.toLowerCase()}" />
                  <strong>{tag}</strong>
                  {fits.includes(tag) && <Check size={15} />}
                </button>
              ))}
              <button
                type="button"
                className="fit-card fit-card--add"
                onClick={() => setCustomMode("fit")}
              >
                <Plus size={17} />
                <strong>Add your own</strong>
              </button>
            </div>
            {customMode === "fit" && (
              <div className="custom-tag-editor">
                <input
                  autoFocus
                  value={customDraft}
                  onChange={e => setCustomDraft(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addCustom()}
                  placeholder="Name your fit preference"
                />
                <button type="button" onClick={addCustom}>
                  <Check size={15} />
                </button>
              </div>
            )}
            <div className="selection-count">
              <Ruler size={14} /> {fits.length || 0} fit preferences selected
            </div>
            <div className="onboarding-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setStep(1)}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={onComplete}
              >
                Build my Fashion DNA <Sparkles size={16} />
              </button>
            </div>
          </>
        )}
      </section>
      <div className="onboarding-caption">
        THREADSENSE AI <span>•</span> PRIVATE BETA / 2026
      </div>
    </div>
  );
}

function FashionDNA({
  name,
  gender,
  styles,
  fits,
  dnaLine,
  onEnter,
}: {
  name: string;
  gender: Gender;
  styles: string[];
  fits: string[];
  dnaLine: string;
  onEnter: () => void;
}) {
  return (
    <div className="dna-page">
      <div className="dna-noise" />
      <header className="dna-top">
        <BrandLogo variant="full" size="md" />
      </header>
      <div className="dna-layout">
        <div className="dna-copy">
          <div className="eyebrow">SIGNAL FOUND / 01</div>
          <h1>
            Your Fashion
            <br />
            <em>DNA.</em>
          </h1>
          <p className="lead">
            A living profile of the choices that make your style feel like
            yours, {name || "there"}.
          </p>
          <button type="button" className="primary-button" onClick={onEnter}>
            Enter your studio <ArrowRight size={16} />
          </button>
        </div>
        <div className="dna-card">
          <div className="dna-card-top">
            <span>THREADSENSE PROFILE</span>
            <Fingerprint size={18} />
          </div>
          <div className="dna-orb">
            <div className="orb-ring orb-ring--one" />
            <div className="orb-ring orb-ring--two" />
            <div className="orb-core">
              <Sparkles size={26} />
            </div>
          </div>
          <div className="dna-card-caption">YOUR STYLE SIGNALS</div>
          <div className="dna-tags">
            {Array.from(
              new Set([...styles.slice(0, 3), ...fits.slice(0, 1), gender])
            ).map(tag => (
              <span key={`dna-${tag}`}>{tag}</span>
            ))}
          </div>
          <p className="dna-summary">
            {dnaLine} · {gender} presentation.
          </p>
          <div className="dna-meter">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="dna-card-footer">
            <span>INITIAL READ</span>
            <strong>92%</strong>
          </div>
        </div>
      </div>
      <div className="dna-bottom">
        <span>YOUR PREFERENCES WILL EVOLVE AS YOU SWIPE.</span>
        <span>01 / 03</span>
      </div>
    </div>
  );
}

function HomeView({
  name,
  greeting,
  gender,
  garments,
  favorites,
  history,
  selectedOutfit,
  onView,
  onGenerate,
  onOpen,
}: {
  name: string;
  greeting: string;
  gender: Gender;
  garments: Garment[];
  favorites: Outfit[];
  history: Outfit[];
  selectedOutfit: Outfit;
  onView: (view: View) => void;
  onGenerate: () => void;
  onOpen: (outfit: Outfit) => void;
}) {
  return (
    <div className="page home-view">
      <div className="hero-row">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" /> YOUR DAILY SIGNAL
          </div>
          <h1>
            {greeting}, <em>{name || "there"}.</em>
          </h1>
          <p className="hero-subtitle">
            Your wardrobe has more possibilities than you think.
          </p>
        </div>
        <button
          type="button"
          className="primary-button primary-button--glow"
          onClick={onGenerate}
        >
          <WandSparkles size={16} /> Style me something
        </button>
      </div>
      <div className="insight-banner">
        <div className="insight-icon">
          <Leaf size={18} />
        </div>
        <div>
          <strong>Own less. Style more.</strong>
          <span>
            THREADSENSE found {Math.max(18, garments.length * 3 + 13)}{" "}
            compatible combinations hiding in your {garments.length}-piece
            wardrobe.
          </span>
        </div>
        <button type="button" onClick={() => onView("wardrobe")}>
          Explore your closet <ArrowUpRight size={15} />
        </button>
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-main">
          <div className="subsection-heading">
            <div>
              <span className="eyebrow">YOUR NEXT LOOK</span>
              <h3>Built for you, today.</h3>
            </div>
            <button
              type="button"
              className="text-button"
              onClick={() => onView("stylelab")}
            >
              Open Style Lab <ArrowRight size={14} />
            </button>
          </div>
          <div
            className="feature-outfit-card"
            onClick={() => onOpen(selectedOutfit)}
            role="button"
            tabIndex={0}
            onKeyDown={e => e.key === "Enter" && onOpen(selectedOutfit)}
          >
            <div className="feature-outfit-copy">
              <span className="look-number">LOOK 02 / 08</span>
              <h2>{selectedOutfit.title}</h2>
              <p>{selectedOutfit.reason}</p>
              <div className="feature-tags">
                {selectedOutfit.tags.map((tag, index) => (
                  <span key={`selected-tag-${index}-${tag.toLowerCase().replace(/\s+/g, "-")}`}>{tag}</span>
                ))}
              </div>
              <div className="feature-footer">
                <span>
                  <Gauge size={15} /> {selectedOutfit.score} / 100
                </span>
                <span>
                  Designed from your wardrobe <ArrowUpRight size={14} />
                </span>
              </div>
            </div>
            <div className="feature-visual">
              <div className="visual-glow" />
              <RealisticOutfitPreview
                outfit={selectedOutfit}
                gender={gender}
                mini
              />
            </div>
          </div>
          <div className="metrics-row">
            <div className="metric-card">
              <span className="metric-label">WARDROBE VERSATILITY</span>
              <strong>
                3.1<span>x</span>
              </strong>
              <p>more looks per piece</p>
              <div className="metric-sparkline">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
            <div className="metric-card">
              <span className="metric-label">FASHION DNA</span>
              <strong>
                92<span>%</span>
              </strong>
              <p>confidence in your signals</p>
              <div className="metric-progress">
                <span />
              </div>
            </div>
            <div className="metric-card metric-card--accent">
              <span className="metric-label">THIS WEEK</span>
              <strong>
                {favorites.length}
                <span> saved</span>
              </strong>
              <p>looks worth remembering</p>
              <button type="button" onClick={() => onView("planner")}>
                Plan your week <ArrowRight size={13} />
              </button>
            </div>
          </div>
        </div>
        <aside className="dashboard-side">
          <div className="side-card rotation-card">
            <div className="card-topline">
              <span className="eyebrow">WARDROBE ROTATION</span>
              <MoreHorizontal size={16} />
            </div>
            <div className="rotation-visual">
              <div className="rotation-pulse" />
              <Shirt size={44} strokeWidth={1.2} />
            </div>
            <strong>One piece, new energy.</strong>
            <p>
              Your <b>Oxblood Overshirt</b> has been waiting for a fresh
              combination.
            </p>
            <button type="button" className="soft-button" onClick={onGenerate}>
              Style this piece <ArrowUpRight size={14} />
            </button>
          </div>
          <div className="side-card activity-card">
            <div className="card-topline">
              <span className="eyebrow">RECENT ACTIVITY</span>
              <button
                type="button"
                className="icon-button"
                onClick={() => onView("history")}
              >
                <ArrowUpRight size={15} />
              </button>
            </div>
            {history.slice(0, 3).map((outfit, index) => (
              <button
                type="button"
                className="activity-row"
                key={`activity-${outfit.id}`}
                onClick={() => onOpen(outfit)}
              >
                <div
                  className={`activity-thumb activity-thumb--${outfit.topColor}`}
                />
                <div>
                  <strong>{outfit.title}</strong>
                  <span>
                    {index === 0 ? "Today" : `${index + 1} days ago`} ·{" "}
                    {outfit.score}/100
                  </span>
                </div>
                <ChevronRight size={14} />
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

function GarmentEditor({
  garment,
  onSave,
  onDelete,
}: {
  garment: Garment;
  onSave: (patch: Partial<Garment>) => void;
  onDelete?: () => void;
}) {
  const [draft, setDraft] = useState({
    name: garment.name,
    category: garment.category,
    color: garment.color,
    fit: garment.fit,
    style: garment.style,
    material: garment.material ?? "",
    sleeve: garment.sleeve ?? "",
  });
  return (
    <div className="garment-editor">
      <div className="garment-editor-grid">
        <label>
          Name
          <input
            value={draft.name}
            onChange={e => setDraft({ ...draft, name: e.target.value })}
          />
        </label>
        <label>
          Category
          <input
            value={draft.category}
            onChange={e => setDraft({ ...draft, category: e.target.value })}
          />
        </label>
        <label>
          Color
          <input
            value={draft.color}
            onChange={e => setDraft({ ...draft, color: e.target.value })}
          />
        </label>
        <label>
          Fit
          <input
            value={draft.fit}
            onChange={e => setDraft({ ...draft, fit: e.target.value })}
          />
        </label>
        <label>
          Material
          <input
            value={draft.material}
            onChange={e => setDraft({ ...draft, material: e.target.value })}
          />
        </label>
        <label>
          Sleeve / neck
          <input
            value={draft.sleeve}
            onChange={e => setDraft({ ...draft, sleeve: e.target.value })}
          />
        </label>
      </div>
      <div className="garment-editor-actions" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        {onDelete ? (
          <button
            type="button"
            style={{
              color: "#f87171",
              background: "rgba(127, 29, 29, 0.35)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              borderRadius: "6px",
              padding: "6px 12px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
              fontSize: "0.82rem",
            }}
            onClick={onDelete}
          >
            <Trash2 size={13} /> Delete item
          </button>
        ) : (
          <span>Corrections improve future styling.</span>
        )}
        <button
          type="button"
          onClick={() => onSave({ ...draft, confidence: 100 })}
        >
          Save corrections
        </button>
      </div>
    </div>
  );
}
function WardrobeView({
  garments,
  uploading,
  uploadedPreview,
  fileInputRef,
  onUpload,
  onPick,
  onUpdateGarment,
  onDeleteGarment,
  onSelectGarment,
}: {
  garments: Garment[];
  uploading: boolean;
  uploadedPreview: string | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  onUpload: (files: FileList | null) => void;
  onPick: () => void;
  onUpdateGarment: (id: string, patch: Partial<Garment>) => void;
  onDeleteGarment?: (id: string) => void;
  onSelectGarment: (garment: Garment) => void;
}) {
  const [category, setCategory] = useState("ALL");
  const [editingId, setEditingId] = useState<string | null>(null);
  const categories = [
    "ALL",
    ...Array.from(new Set(garments.map(item => item.category.toUpperCase()))),
  ];
  const visibleGarments =
    category === "ALL"
      ? garments
      : garments.filter(item => item.category.toUpperCase() === category);
  return (
    <div className="page">
      <SectionHeading
        eyebrow="DIGITAL WARDROBE"
        title="Know your closet."
        body="A living inventory of the pieces that make your personal style possible."
        action={
          <button type="button" className="primary-button" onClick={onPick}>
            <Upload size={16} /> Add clothes
          </button>
        }
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={e => onUpload(e.target.files)}
      />
      <div className="wardrobe-summary-row">
        <div className="wardrobe-count">
          <strong>{garments.length}</strong>
          <span>pieces in rotation</span>
        </div>
        <div className="wardrobe-stat">
          <Leaf size={16} />
          <span>
            <b>37</b> possible combinations
          </span>
        </div>
        <div className="wardrobe-stat">
          <Sparkles size={16} />
          <span>
            <b>18</b> high-fit looks
          </span>
        </div>
        <div className="wardrobe-search">
          <Search size={15} />
          <input placeholder="Search your closet" />
        </div>
      </div>
      {uploadedPreview && (
        <div className={`upload-status ${uploading ? "is-uploading" : ""}`}>
          <img src={uploadedPreview} alt="Uploaded wardrobe preview" />
          <div>
            <strong>
              {uploading
                ? "Separating garments..."
                : "Review required: low-confidence draft records"}
            </strong>
            <span>
              {uploading
                ? "Reading individual silhouettes and color signals."
                : "Each detected garment is separate and editable before it is used for styling."}
            </span>
          </div>
          {uploading ? <div className="mini-spinner" /> : <Check size={18} />}
        </div>
      )}
      <div className="wardrobe-category-tabs">
        {categories.map(item => (
          <button
            type="button"
            key={item}
            className={category === item ? "is-active" : ""}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="wardrobe-section-label">
        <span>{category === "ALL" ? "ALL PIECES" : category}</span>
        <span>
          Sorted by versatility <ChevronDown size={14} />
        </span>
      </div>
      <div className="wardrobe-grid">
        {visibleGarments.map(garment => (
          <article
            className="garment-card"
            key={garment.id}
            onClick={() => onSelectGarment(garment)}
          >
            <GarmentAssetStatus garment={garment} />
            <div className="garment-info">
              <div>
                <span className="garment-category">{garment.category}</span>
                <h3>{garment.name}</h3>
              </div>
              <button
                type="button"
                className="icon-button"
                onClick={event => {
                  event.stopPropagation();
                  setEditingId(editingId === garment.id ? null : garment.id);
                }}
                aria-label={`Edit ${garment.name}`}
              >
                <MoreHorizontal size={16} />
              </button>
            </div>
            <div className="garment-meta">
              <span>
                <i className={`color-dot color-dot--${garment.tone}`} />
                {garment.color}
              </span>
              <span>{garment.fit} fit</span>
              <span>{garment.style}</span>
            </div>
            {garment.confidence && (
              <div
                className={`confidence-row ${garment.confidence < 60 ? "is-low" : ""}`}
              >
                <span>ANALYSIS CONFIDENCE</span>
                <b>{garment.confidence}%</b>
                <button
                  type="button"
                  onClick={event => {
                    event.stopPropagation();
                    setEditingId(garment.id);
                  }}
                >
                  {editingId === garment.id ? "Close" : "Review"}
                </button>
              </div>
            )}
            {editingId === garment.id && (
              <div onClick={event => event.stopPropagation()}>
                <GarmentEditor
                  garment={garment}
                  onSave={patch => {
                    onUpdateGarment(garment.id, patch);
                    setEditingId(null);
                    toast.success("Garment corrections saved");
                  }}
                  onDelete={() => {
                    onDeleteGarment?.(garment.id);
                    setEditingId(null);
                  }}
                />
              </div>
            )}
          </article>
        ))}
        <button type="button" className="add-garment-card" onClick={onPick}>
          <div>
            <Plus size={20} />
          </div>
          <strong>Add another piece</strong>
          <span>JPG, PNG up to 10 MB</span>
        </button>
      </div>
      <div className="architecture-note">
        <Database size={17} />
        <div>
          <strong>Modular wardrobe intelligence</strong>
          <span>
            Multiple garments are represented as separate records with category,
            color, pattern, fit, style and confidence fields. Low-confidence
            results stay editable rather than being silently invented.
          </span>
        </div>
        <span className="status-chip">REVIEW FALLBACK</span>
      </div>
    </div>
  );
}

function StyleLabView({
  gender,
  selectedOccasion,
  setSelectedOccasion,
  customOccasions,
  setCustomOccasions,
  selectedWeather,
  setSelectedWeather,
  temperature,
  setTemperature,
  selectedFit,
  setSelectedFit,
  selectedStyles,
  setSelectedStyles,
  generated,
  isGenerating,
  loadingMessage,
  currentOutfit,
  outfitIndex,
  swipeOffset,
  swipeFeedback,
  onGenerate,
  onSwipe,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onOpen,
  onFavorite,
}: {
  gender: Gender;
  selectedOccasion: string;
  setSelectedOccasion: (value: string) => void;
  customOccasions: string[];
  setCustomOccasions: (value: string[]) => void;
  selectedWeather: string;
  setSelectedWeather: (value: string) => void;
  temperature: number;
  setTemperature: (value: number) => void;
  selectedFit: string;
  setSelectedFit: (value: string) => void;
  selectedStyles: string[];
  setSelectedStyles: (value: string[]) => void;
  generated: boolean;
  isGenerating: boolean;
  loadingMessage: string;
  currentOutfit: Outfit;
  outfitIndex: number;
  swipeOffset: number;
  swipeFeedback: "like" | "pass" | null;
  onGenerate: () => void;
  onSwipe: (direction: "like" | "pass") => void;
  onPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerMove: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onPointerUp: () => void;
  onOpen: (outfit: Outfit) => void;
  onFavorite: (outfit: Outfit) => void;
}) {
  const [occasionDraft, setOccasionDraft] = useState("");
  const [addingOccasion, setAddingOccasion] = useState(false);
  function addOccasion() {
    const value = occasionDraft.trim();
    if (!value) return;
    setCustomOccasions([...customOccasions, value]);
    setSelectedOccasion(value);
    setOccasionDraft("");
    setAddingOccasion(false);
  }
  const occasionOptions = [...OCCASIONS.slice(0, 8), ...customOccasions];
  return (
    <div className="page stylelab-page">
      <SectionHeading
        eyebrow="HOLOGRAPHIC STYLE LAB"
        title="Make a request."
        body="Tell the system what today needs. You stay in control of the weather — no GPS, no automatic detection."
        action={
          <div className="manual-badge">
            <span /> MANUAL INPUTS ONLY
          </div>
        }
      />
      <div className="stylelab-layout">
        <aside className="style-request-panel">
          <div className="request-block">
            <div className="request-label">
              <span>01</span> Occasion
            </div>
            <div className="choice-grid choice-grid--small">
              {occasionOptions.map((option, index) => (
                <Pill
                  key={`occasion-${index}-${option.toLowerCase().replace(/\s+/g, "-")}`}
                  active={selectedOccasion === option}
                  onClick={() => setSelectedOccasion(option)}
                >
                  {option}
                </Pill>
              ))}
              <Pill muted onClick={() => setAddingOccasion(true)}>
                + Add custom occasion
              </Pill>
            </div>
            {addingOccasion && (
              <div className="custom-tag-editor">
                <input
                  autoFocus
                  value={occasionDraft}
                  onChange={e => setOccasionDraft(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && addOccasion()}
                  placeholder="Create your occasion"
                />
                <button type="button" onClick={addOccasion}>
                  <Check size={15} />
                </button>
              </div>
            )}
          </div>
          <div className="request-block">
            <div className="request-label">
              <span>02</span> Weather
            </div>
            <div className="weather-grid">
              {WEATHER.map((option, index) => (
                <button
                  type="button"
                  key={`weather-${index}-${option.toLowerCase()}`}
                  className={`weather-choice ${selectedWeather === option ? "is-active" : ""}`}
                  onClick={() => setSelectedWeather(option)}
                >
                  {option === "Sunny" ? (
                    <Sun size={16} />
                  ) : option === "Rainy" ? (
                    <CloudRain size={16} />
                  ) : option === "Windy" ? (
                    <Wind size={16} />
                  ) : option === "Humid" ? (
                    <Droplets size={16} />
                  ) : (
                    <CloudSun size={16} />
                  )}
                  <span>{option}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="request-block">
            <div className="request-label">
              <span>03</span> Temperature <strong>{temperature}°C</strong>
            </div>
            <input
              className="range-input"
              type="range"
              min="18"
              max="35"
              value={temperature}
              onChange={e => setTemperature(Number(e.target.value))}
            />
            <div className="range-labels">
              <span>18°C</span>
              <span>35°C</span>
            </div>
          </div>
          <div className="request-block">
            <div className="request-label">
              <span>04</span> Fit
            </div>
            <div className="choice-grid choice-grid--small">
              {FIT_TAGS.slice(0, 6).map((option, index) => (
                <Pill
                  key={`fit-choice-${index}-${option.toLowerCase()}`}
                  active={selectedFit === option}
                  onClick={() => setSelectedFit(option)}
                >
                  {option}
                </Pill>
              ))}
              <Pill
                muted
                onClick={() =>
                  toast.info(
                    "Custom fit signals are available from Profile → Edit signals"
                  )
                }
              >
                +
              </Pill>
            </div>
          </div>
          <div className="request-block">
            <div className="request-label">
              <span>05</span> Style language
            </div>
            <div className="choice-grid">
              {STYLE_TAGS.slice(0, 8).map((option, index) => (
                <Pill
                  key={`style-choice-${index}-${option.toLowerCase().replace(/\s+/g, "-")}`}
                  active={selectedStyles.includes(option)}
                  onClick={() =>
                    setSelectedStyles(
                      selectedStyles.includes(option)
                        ? selectedStyles.filter(item => item !== option)
                        : [...selectedStyles, option]
                    )
                  }
                >
                  {option}
                </Pill>
              ))}
              <Pill
                muted
                onClick={() =>
                  toast.info(
                    "Custom style signals are available from Profile → Edit signals"
                  )
                }
              >
                +
              </Pill>
            </div>
          </div>
          <button
            type="button"
            className="primary-button generate-button"
            onClick={onGenerate}
            disabled={isGenerating}
          >
            <WandSparkles size={16} />{" "}
            {isGenerating ? "Building your looks..." : "Generate the looks"}
            <span className="button-shimmer" />
          </button>
          <div className="request-footnote">
            <Sparkles size={14} /> Hybrid intelligence · rules + preference
            learning
          </div>
        </aside>
        <section className="style-output">
          <div className="output-heading">
            <div>
              <span className="eyebrow">
                {generated ? "YOUR LOOKS / 01–08" : "THE HOLOGRAPHIC STUDIO"}
              </span>
              <h3>
                {generated
                  ? "A look worth trying."
                  : "Your wardrobe, reimagined."}
              </h3>
            </div>
            {generated && (
              <div className="output-counter">
                <span>{String(outfitIndex + 1).padStart(2, "0")}</span> / 08
              </div>
            )}
          </div>
          {isGenerating && (
            <div className="style-canvas style-canvas--loading">
              <LoadingOverlay message={loadingMessage} />
            </div>
          )}
          {!isGenerating && !generated && (
            <div className="style-canvas style-canvas--empty">
              <div className="empty-orbit">
                <div className="empty-orbit-core">
                  <WandSparkles size={24} />
                </div>
              </div>
              <span className="eyebrow">READY WHEN YOU ARE</span>
              <h2>
                Give your closet
                <br />
                <em>a new point of view.</em>
              </h2>
              <p>
                Select a few signals on the left and we’ll build eight looks
                from pieces already in your wardrobe.
              </p>
            </div>
          )}
          {!isGenerating && generated && (
            <>
              <div className="style-canvas style-canvas--generated">
                <div
                  className={`swipe-stamp swipe-stamp--like ${swipeFeedback === "like" ? "is-visible" : ""}`}
                >
                  <Heart size={20} /> KEEP
                </div>
                <div
                  className={`swipe-stamp swipe-stamp--pass ${swipeFeedback === "pass" ? "is-visible" : ""}`}
                >
                  <X size={20} /> PASS
                </div>
                <div
                  className="outfit-card-surface"
                  style={{
                    transform: `translateX(${swipeOffset}px) rotate(${swipeOffset / 28}deg)`,
                    transition:
                      swipeOffset === 0
                        ? "transform 240ms cubic-bezier(.23,1,.32,1)"
                        : "none",
                  }}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  onPointerCancel={onPointerUp}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === "ArrowLeft") onSwipe("pass");
                    if (e.key === "ArrowRight") onSwipe("like");
                  }}
                >
                  <div className="outfit-card-visual">
                    <div className="look-chip">
                      <Sparkles size={12} /> AI STYLED
                    </div>
                    <RealisticOutfitPreview
                      outfit={currentOutfit}
                      gender={gender}
                    />
                    <div className="drag-hint">
                      <ArrowLeft size={14} /> drag to decide{" "}
                      <ArrowRight size={14} />
                    </div>
                  </div>
                  <div className="outfit-card-details">
                    <span className="look-number">
                      LOOK {String(outfitIndex + 1).padStart(2, "0")} / 08
                    </span>
                    <h2>{currentOutfit.title}</h2>
                    <p>{currentOutfit.reason}</p>
                    <div className="outfit-detail-tags">
                      {currentOutfit.tags.map((tag, index) => (
                        <span key={`current-tag-${index}-${tag.toLowerCase().replace(/\s+/g, "-")}`}>{tag}</span>
                      ))}
                    </div>
                    <div className="outfit-card-score">
                      <div>
                        <span>OUTFIT SCORE</span>
                        <strong>
                          {currentOutfit.score}
                          <small>/100</small>
                        </strong>
                      </div>
                      <div className="score-ring">
                        <span>{currentOutfit.score}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="swipe-actions">
                <button
                  type="button"
                  className="swipe-action swipe-action--pass"
                  onClick={() => onSwipe("pass")}
                  aria-label="Pass on this look"
                >
                  <X size={22} />
                </button>
                <button
                  type="button"
                  className="swipe-action swipe-action--inspect"
                  onClick={() => onOpen(currentOutfit)}
                  aria-label="Inspect this look"
                >
                  <Eye size={19} />
                </button>
                <button
                  type="button"
                  className="swipe-action swipe-action--keep"
                  onClick={() => {
                    onSwipe("like");
                    onFavorite(currentOutfit);
                  }}
                  aria-label="Keep this look"
                >
                  <Heart size={21} />
                </button>
              </div>
              <p className="swipe-caption">
                <ArrowLeft size={13} /> swipe left to pass <span>•</span> swipe
                right to keep <ArrowRight size={13} />
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function ThreadView({
  outfit,
  gender,
  setGender,
  rotate,
  setRotate,
  zoom,
  setZoom,
  skin,
  setSkin,
  dnaExpanded,
  setDnaExpanded,
  onFavorite,
  onConfirm,
  onPlanner,
}: {
  outfit: Outfit;
  gender: Gender;
  setGender?: (gender: Gender) => void;
  rotate: number;
  setRotate: (value: number) => void;
  zoom: number;
  setZoom: (value: number) => void;
  skin: number;
  setSkin: (value: number) => void;
  dnaExpanded: boolean;
  setDnaExpanded: (value: boolean) => void;
  onFavorite: () => void;
  onConfirm: () => void;
  onPlanner: () => void;
}) {
  const dragX = useRef<number | null>(null);
  const pinchDistance = useRef<number | null>(null);
  function onDragStart(event: ReactPointerEvent<HTMLElement>) {
    dragX.current = event.clientX;
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onDragMove(event: ReactPointerEvent<HTMLElement>) {
    if (dragX.current === null) return;
    const delta = event.clientX - dragX.current;
    dragX.current = event.clientX;
    setRotate(rotate + delta * 0.55);
  }
  function onDragEnd() {
    dragX.current = null;
  }
  function onWheel(event: React.WheelEvent<HTMLElement>) {
    event.preventDefault();
    setZoom(Math.min(1.28, Math.max(0.78, zoom - event.deltaY * 0.001)));
  }
  function touchDistance(touches: React.TouchList) {
    if (touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  }
  function onTouchStart(event: React.TouchEvent<HTMLElement>) {
    const distance = touchDistance(event.touches);
    if (distance) pinchDistance.current = distance;
  }
  function onTouchMove(event: React.TouchEvent<HTMLElement>) {
    const distance = touchDistance(event.touches);
    if (!distance || !pinchDistance.current) return;
    setZoom(
      Math.min(1.28, Math.max(0.78, zoom * (distance / pinchDistance.current)))
    );
    pinchDistance.current = distance;
  }
  function onTouchEnd() {
    pinchDistance.current = null;
  }
  return (
    <div className="page threadview-page">
      <div className="threadview-head">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-dot" /> THREADVIEW / SELECTED LOOK
          </div>
          <h1>
            Inspect the <em>intention.</em>
          </h1>
          <p>Rotate, tune and understand why this combination works for you.</p>
        </div>
        <div className="threadview-head-actions">
          <button
            type="button"
            className="secondary-button"
            onClick={onFavorite}
          >
            <Heart size={16} /> Favorite
          </button>
          <button type="button" className="primary-button" onClick={onConfirm}>
            <Check size={16} /> Confirm look
          </button>
        </div>
      </div>
      <div className="threadview-layout">
        <section
          className="threadview-stage"
          onPointerDown={onDragStart}
          onPointerMove={onDragMove}
          onPointerUp={onDragEnd}
          onPointerCancel={onDragEnd}
          onWheel={onWheel}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <div className="stage-label">
            <span>03D / LIVE PREVIEW</span>
            <div className="flex items-center gap-2">
              <span className="live-dot" />
              {setGender ? (
                <div className="inline-flex rounded-md bg-white/10 p-0.5 border border-white/15 z-10" onClick={e => e.stopPropagation()}>
                  <button
                    type="button"
                    className={`px-2 py-0.5 text-xs rounded transition-colors ${gender === "Male" ? "bg-blue-600 text-white font-medium" : "text-white/70 hover:text-white"}`}
                    onClick={() => setGender("Male")}
                  >
                    Male
                  </button>
                  <button
                    type="button"
                    className={`px-2 py-0.5 text-xs rounded transition-colors ${gender === "Female" ? "bg-blue-600 text-white font-medium" : "text-white/70 hover:text-white"}`}
                    onClick={() => setGender("Female")}
                  >
                    Female
                  </button>
                </div>
              ) : (
                <span>{gender} PRESENTATION</span>
              )}
            </div>
          </div>
          <ThreadView3D
            outfit={outfit}
            gender={gender}
            rotate={rotate}
            zoom={zoom}
            skin={skin}
          />
          <div className="rotate-control">
            <button
              type="button"
              onClick={() => setRotate(rotate - 20)}
              aria-label="Rotate left"
            >
              <ChevronLeft size={18} />
            </button>
            <div>
              <RotateCcw size={15} />
              <span>Hold + drag to rotate 360°</span>
            </div>
            <button
              type="button"
              onClick={() => setRotate(rotate + 20)}
              aria-label="Rotate right"
            >
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="zoom-control">
            <button
              type="button"
              onClick={() => setZoom(Math.max(0.78, zoom - 0.1))}
              aria-label="Zoom out"
            >
              <ZoomOut size={15} />
            </button>
            <div className="zoom-bar">
              <span style={{ width: `${((zoom - 0.78) / 0.5) * 100}%` }} />
            </div>
            <button
              type="button"
              onClick={() => setZoom(Math.min(1.28, zoom + 0.1))}
              aria-label="Zoom in"
            >
              <ZoomIn size={15} />
            </button>
          </div>
        </section>
        <aside className="threadview-panel">
          <div className="threadview-look-header">
            <span className="look-number">
              {outfit.occasion.toUpperCase()} / LOOK
            </span>
            <h2>{outfit.title}</h2>
            <p>{outfit.reason}</p>
          </div>
          <div className="control-block">
            <div className="control-label">
              <span>
                <Sun size={14} /> Skin tone
              </span>
              <b>{["Light", "Warm", "Medium", "Deep", "Rich"][skin]}</b>
            </div>
            <input
              className="range-input range-input--skin"
              type="range"
              min="0"
              max="4"
              value={skin}
              onChange={e => setSkin(Number(e.target.value))}
            />
            <div className="range-labels">
              <span>Light</span>
              <span>Deep</span>
            </div>
          </div>
          <div className="score-panel">
            <div className="score-panel-top">
              <span>OUTFIT SCORE</span>
              <strong>
                {outfit.score}
                <small>/100</small>
              </strong>
            </div>
            <div className="score-list">
              <span>
                <i /> Occasion <b>95</b>
              </span>
              <span>
                <i /> Weather <b>90</b>
              </span>
              <span>
                <i /> Temperature <b>88</b>
              </span>
              <span>
                <i /> Fit <b>92</b>
              </span>
              <span>
                <i /> Style <b>96</b>
              </span>
              <span>
                <i /> Color <b>94</b>
              </span>
            </div>
            <p>
              <Sparkles size={13} /> Strong match for your style and fit
              preferences while using pieces already in your wardrobe.
            </p>
          </div>
          <button
            type="button"
            className="dna-toggle"
            onClick={() => setDnaExpanded(!dnaExpanded)}
          >
            <span>
              <Fingerprint size={15} /> View outfit DNA
            </span>
            {dnaExpanded ? (
              <ChevronDown size={15} />
            ) : (
              <ArrowUpRight size={15} />
            )}
          </button>
          {dnaExpanded && (
            <div className="outfit-dna">
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {outfit.topImageUrl ? (
                    <img src={outfit.topImageUrl} alt={outfit.top} style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)" }} />
                  ) : (
                    <div style={{ width: 44, height: 44, borderRadius: 8, background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Shirt size={20} className="text-white/60" />
                    </div>
                  )}
                  <div>
                    <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", letterSpacing: "0.06em" }}>TOP</span>
                    <strong style={{ display: "block", fontSize: "0.95rem" }}>{outfit.top}</strong>
                    <small>{outfit.topColor} · {outfit.occasion}</small>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  {outfit.bottomImageUrl ? (
                    <img src={outfit.bottomImageUrl} alt={outfit.bottom} style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 8, border: "1px solid rgba(255,255,255,0.2)" }} />
                  ) : (
                    <div style={{ width: 44, height: 44, borderRadius: 8, background: "rgba(255,255,255,0.08)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Layers3 size={20} className="text-white/60" />
                    </div>
                  )}
                  <div>
                    <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", letterSpacing: "0.06em" }}>BOTTOM</span>
                    <strong style={{ display: "block", fontSize: "0.95rem" }}>{outfit.bottom}</strong>
                    <small>{outfit.bottomColor} · versatile</small>
                  </div>
                </div>
              </div>
              <div className="dna-compatibility">
                <span>COMBINATION DNA</span>
                <p>
                  Color harmony <b>94%</b>
                </p>
                <p>
                  Fit compatibility <b>91%</b>
                </p>
                <p>
                  Style match <b>96%</b>
                </p>
              </div>
              <blockquote>“{outfit.colorNote}”</blockquote>
            </div>
          )}
          <button type="button" className="planner-link" onClick={onPlanner}>
            <CalendarDays size={14} /> Add this look to your weekly planner{" "}
            <ArrowRight size={14} />
          </button>
        </aside>
      </div>
    </div>
  );
}

function FavoritesView({
  favorites,
  gender,
  onOpen,
  onRemove,
}: {
  favorites: Outfit[];
  gender: Gender;
  onOpen: (outfit: Outfit) => void;
  onRemove: (outfit: Outfit) => void;
}) {
  return (
    <div className="page">
      <SectionHeading
        eyebrow="YOUR EDIT"
        title="Favorites worth repeating."
        body="The looks you kept — because they felt like you."
        action={
          <div className="section-count">{favorites.length} saved looks</div>
        }
      />
      {favorites.length === 0 ? (
        <EmptyState
          title="No saved looks yet."
          body="Swipe right in Style Lab when a look feels like a keeper."
          action="Open Style Lab"
        />
      ) : (
        <div className="saved-grid">
          {favorites.map(outfit => (
            <article className="saved-card" key={outfit.id}>
              <div className="saved-visual">
                <RealisticOutfitPreview outfit={outfit} gender={gender} mini />
                {(outfit.topImageUrl || outfit.bottomImageUrl) && (
                  <div style={{ position: "absolute", bottom: "8px", left: "8px", display: "flex", gap: "4px", zIndex: 3 }}>
                    {outfit.topImageUrl && (
                      <img
                        src={outfit.topImageUrl}
                        alt={outfit.top}
                        style={{ width: "24px", height: "24px", borderRadius: "4px", objectFit: "cover", border: "1px solid rgba(255,255,255,0.3)" }}
                      />
                    )}
                    {outfit.bottomImageUrl && (
                      <img
                        src={outfit.bottomImageUrl}
                        alt={outfit.bottom}
                        style={{ width: "24px", height: "24px", borderRadius: "4px", objectFit: "cover", border: "1px solid rgba(255,255,255,0.3)" }}
                      />
                    )}
                  </div>
                )}
                <span className="saved-score">
                  <Gauge size={12} /> {outfit.score}
                </span>
              </div>
              <div className="saved-copy">
                <span className="look-number">
                  {outfit.occasion.toUpperCase()} / FAVORITE
                </span>
                <h3>{outfit.title}</h3>
                <p>
                  {outfit.top} + {outfit.bottom}
                </p>
                <div>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => onOpen(outfit)}
                  >
                    Inspect <ArrowUpRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    onClick={() => onRemove(outfit)}
                    aria-label="Remove favorite"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function HistoryView({
  history,
  onOpen,
}: {
  history: Outfit[];
  onOpen: (outfit: Outfit) => void;
}) {
  return (
    <div className="page">
      <SectionHeading
        eyebrow="STYLE MEMORY"
        title="Your outfit history."
        body="Every reaction becomes a better signal for the next recommendation."
        action={
          <div className="history-chip">
            <History size={14} /> {history.length} looks tracked
          </div>
        }
      />
      <div className="history-timeline">
        {history.map((outfit, index) => (
          <button
            type="button"
            className="history-row"
            key={`history-${outfit.id}`}
            onClick={() => onOpen(outfit)}
          >
            <div className="history-date">
              <strong>{index === 0 ? "TODAY" : `${index + 1} SEP`}</strong>
              <span>{index === 0 ? "Just now" : "2026"}</span>
            </div>
            <div className="history-line">
              <span />
            </div>
            <div className="history-thumb">
              <div
                className={`history-color history-color--${outfit.topColor}`}
              />
              <div
                className={`history-color history-color--${outfit.bottomColor}`}
              />
            </div>
            <div className="history-detail">
              <span className="look-number">
                {outfit.occasion.toUpperCase()}
              </span>
              <h3>{outfit.title}</h3>
              <p>
                {outfit.top} · {outfit.bottom} · {outfit.shoes}
              </p>
            </div>
            <div className="history-score">
              <Gauge size={13} /> {outfit.score}
              <ChevronRight size={15} />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function PlannerView({
  planner,
  selectedOutfit,
  onPick,
  onAdd,
}: {
  planner: Record<string, string>;
  selectedOutfit: Outfit;
  onPick: (outfit: Outfit) => void;
  onAdd: (day: string) => void;
}) {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return (
    <div className="page">
      <SectionHeading
        eyebrow="WEEKLY PLANNER"
        title="A lighter week starts here."
        body="Put the decision on rails — then get on with your day."
        action={
          <div className="manual-badge">
            <CalendarDays size={14} /> WEEK OF SEP 14
          </div>
        }
      />
      <div className="planner-toolbar">
        <div>
          <span className="eyebrow">SELECTED LOOK</span>
          <strong>{selectedOutfit.title}</strong>
          <span>
            {selectedOutfit.top} · {selectedOutfit.bottom}
          </span>
        </div>
        <button
          type="button"
          className="secondary-button"
          onClick={() => onPick(selectedOutfit)}
        >
          <Eye size={15} /> Inspect look
        </button>
      </div>
      <div className="planner-grid">
        {days.map(day => {
          const planned = planner[day];
          const outfit = planned
            ? OUTFITS.find(item => item.id === planned)
            : null;
          return (
            <div
              className={`planner-day ${outfit ? "has-look" : ""}`}
              key={day}
            >
              <div className="planner-day-head">
                <span>{day}</span>
                <small>
                  {day === "Mon"
                    ? "14"
                    : day === "Tue"
                      ? "15"
                      : day === "Wed"
                        ? "16"
                        : day === "Thu"
                          ? "17"
                          : day === "Fri"
                            ? "18"
                            : day === "Sat"
                              ? "19"
                              : "20"}
                </small>
              </div>
              {outfit ? (
                <button
                  type="button"
                  className="planned-look"
                  onClick={() => onPick(outfit)}
                >
                  <div
                    className={`planned-color planned-color--${outfit.topColor}`}
                  />
                  <strong>{outfit.title}</strong>
                  <span>{outfit.occasion}</span>
                  <ChevronRight size={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className="empty-day"
                  onClick={() => onAdd(day)}
                >
                  <Plus size={17} />
                  <span>Add a look</span>
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="planner-note">
        <Sparkles size={16} />
        <p>
          <strong>Try rotating your least-worn piece.</strong> The Oxblood
          Overshirt hasn’t appeared this week yet — an easy way to keep your
          closet in motion.
        </p>
        <button
          type="button"
          className="text-button"
          onClick={() => onAdd("Sat")}
        >
          Add it to Saturday <ArrowRight size={14} />
        </button>
      </div>
    </div>
  );
}

function ProfileView({
  name,
  age,
  phone,
  gender,
  styles,
  fits,
  dnaLine,
  onEdit,
}: {
  name: string;
  age: string;
  phone: string;
  gender: Gender;
  styles: string[];
  fits: string[];
  dnaLine: string;
  onEdit: () => void;
}) {
  return (
    <div className="page">
      <SectionHeading
        eyebrow="YOUR PROFILE"
        title="The person behind the pieces."
        body="Your Fashion DNA is a starting point — it gets smarter with every choice."
        action={
          <button type="button" className="secondary-button" onClick={onEdit}>
            Edit signals <ArrowUpRight size={15} />
          </button>
        }
      />
      <div className="profile-grid">
        <div className="profile-identity">
          <div className="profile-avatar-large">
            {name.slice(0, 1).toUpperCase()}
          </div>
          <h2>{name || "Your profile"}</h2>
          <span>Fashion intelligence member</span>
          <div className="profile-detail-list">
            <div>
              <span>Name</span>
              <b>{name || "Not set"}</b>
            </div>
            <div>
              <span>Age</span>
              <b>{age || "Not set"}</b>
            </div>
            <div>
              <span>Gender</span>
              <b>{gender}</b>
            </div>
            <div>
              <span>Phone</span>
              <b>{phone || "Not shared"}</b>
            </div>
          </div>
        </div>
        <div className="profile-dna-card">
          <div className="card-topline">
            <span className="eyebrow">FASHION DNA</span>
            <Fingerprint size={17} />
          </div>
          <div className="profile-dna-orb">
            <Sparkles size={24} />
          </div>
          <h3>{dnaLine}</h3>
          <p>
            Your {gender.toLowerCase()} presentation is used only to tune
            mannequin proportions, garment compatibility and fit signals.
          </p>
          <div className="profile-tags">
            <div>
              <span>STYLE</span>
              {Array.from(new Set(styles)).map(tag => (
                <i key={`profile-style-${tag}`}>{tag}</i>
              ))}
            </div>
            <div>
              <span>FIT</span>
              {Array.from(new Set(fits)).map(tag => (
                <i key={`profile-fit-${tag}`}>{tag}</i>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action: string;
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        <Sparkles size={22} />
      </div>
      <h3>{title}</h3>
      <p>{body}</p>
      <button type="button" className="secondary-button">
        {action} <ArrowRight size={15} />
      </button>
    </div>
  );
}
