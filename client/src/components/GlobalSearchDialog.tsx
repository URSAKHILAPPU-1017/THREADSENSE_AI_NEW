import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  X,
  Layers3,
  Shirt,
  Droplets,
  Sparkles,
  Leaf,
  ArrowRight,
  Loader2,
  Tag,
} from "lucide-react";
import { trpc } from "@/lib/trpc";

interface GlobalSearchDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: string, itemId?: string) => void;
  userId?: string;
}

export default function GlobalSearchDialog({
  isOpen,
  onClose,
  onNavigate,
  userId = "guest",
}: GlobalSearchDialogProps) {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery("");
    }
  }, [isOpen]);

  // Global keydown Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        if (isOpen) onClose();
      } else if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const searchQuery = trpc.search.globalSearch.useQuery(
    { query, userId },
    { enabled: query.trim().length >= 1 }
  );

  if (!isOpen) return null;

  const results = searchQuery.data?.resultsByCategory;
  const totalMatches = searchQuery.data?.totalMatches || 0;

  const handleSelect = (route: string, itemId: string) => {
    onNavigate(route, itemId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-2xl bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col text-card-foreground">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 p-4 border-b border-border bg-muted/20">
          <Search className="w-5 h-5 text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search clothes, colors, fabrics, outfits, laundry, care..."
            className="w-full bg-transparent border-none outline-none text-base placeholder:text-muted-foreground text-foreground"
          />
          {searchQuery.isFetching && <Loader2 className="w-4 h-4 text-primary animate-spin shrink-0" />}
          {query && (
            <button onClick={() => setQuery("")} className="p-1 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold bg-muted text-muted-foreground border border-border rounded">
            ESC
          </kbd>
        </div>

        {/* Results Area */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {!query.trim() ? (
            <div className="py-10 text-center text-muted-foreground text-xs space-y-2">
              <Search className="w-8 h-8 mx-auto text-muted-foreground/40 mb-2" />
              <p className="font-medium text-foreground">Type to search across THREADSENSE AI</p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {["Denim", "Silk", "Navy", "Formal", "Wash loads", "Expenses"].map(s => (
                  <button
                    key={s}
                    onClick={() => setQuery(s)}
                    className="px-2.5 py-1 rounded-lg bg-muted text-xs hover:bg-muted/80 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : totalMatches === 0 && !searchQuery.isFetching ? (
            <div className="py-10 text-center text-muted-foreground text-xs space-y-1">
              <p className="font-semibold text-foreground">No matches found for "{query}"</p>
              <p>Try searching for a clothing category, color name, or laundry setting.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Wardrobe Items */}
              {results?.wardrobe && results.wardrobe.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Layers3 className="w-3.5 h-3.5 text-primary" />
                    <span>Wardrobe Pieces ({results.wardrobe.length})</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {results.wardrobe.map(item => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.actionRoute, item.id)}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted/60 transition-colors text-left group border border-transparent hover:border-border"
                      >
                        <div className="flex items-center gap-3">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-10 h-10 rounded-lg object-cover bg-muted shrink-0 border border-border"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <Shirt className="w-5 h-5" />
                            </div>
                          )}
                          <div>
                            <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors block">
                              {item.title}
                            </span>
                            <span className="text-xs text-muted-foreground">{item.subtitle}</span>
                          </div>
                        </div>
                        {item.badge && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-muted text-muted-foreground">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Outfit Recommendations */}
              {results?.outfit && results.outfit.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Outfits & Styling ({results.outfit.length})</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {results.outfit.map(item => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.actionRoute, item.id)}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted/60 transition-colors text-left group border border-transparent hover:border-border"
                      >
                        <div>
                          <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors block">
                            {item.title}
                          </span>
                          <span className="text-xs text-muted-foreground">{item.subtitle}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-500 border border-indigo-500/20">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Clothing Care */}
              {results?.care && results.care.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Droplets className="w-3.5 h-3.5 text-cyan-500" />
                    <span>Fabric Care Instructions ({results.care.length})</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {results.care.map(item => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.actionRoute, item.id)}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted/60 transition-colors text-left group border border-transparent hover:border-border"
                      >
                        <div>
                          <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors block">
                            {item.title}
                          </span>
                          <span className="text-xs text-muted-foreground">{item.subtitle}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-500">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Laundry Loads */}
              {results?.laundry && results.laundry.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Laundry Loads ({results.laundry.length})</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {results.laundry.map(item => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.actionRoute, item.id)}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted/60 transition-colors text-left group border border-transparent hover:border-border"
                      >
                        <div>
                          <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors block">
                            {item.title}
                          </span>
                          <span className="text-xs text-muted-foreground">{item.subtitle}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Sustainability */}
              {results?.sustainability && results.sustainability.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-border">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    <Leaf className="w-3.5 h-3.5 text-amber-500" />
                    <span>Sustainability & Expenses ({results.sustainability.length})</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {results.sustainability.map(item => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(item.actionRoute, item.id)}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted/60 transition-colors text-left group border border-transparent hover:border-border"
                      >
                        <div>
                          <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors block">
                            {item.title}
                          </span>
                          <span className="text-xs text-muted-foreground">{item.subtitle}</span>
                        </div>
                        {item.badge && (
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-amber-500/10 text-amber-500">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-muted/40 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Navigate with click or arrow keys</span>
          <div className="flex items-center gap-1">
            <span>Press</span>
            <kbd className="px-1.5 py-0.5 bg-card border border-border rounded text-[10px]">ESC</kbd>
            <span>to close</span>
          </div>
        </div>
      </div>
    </div>
  );
}
