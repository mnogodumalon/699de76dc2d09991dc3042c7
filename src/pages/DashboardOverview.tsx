import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { ArtikelEinstellen } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatCurrency, displayLookup, lookupKey } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { ArtikelEinstellenDialog } from '@/components/dialogs/ArtikelEinstellenDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { AlertCircle, Plus, Search, Tag, ShoppingBag, TrendingUp, MapPin, Pencil, Trash2, Package, Layers } from 'lucide-react';

const CATEGORY_LABELS: Record<string, string> = {
  elektronik: 'Elektronik',
  moebel: 'Möbel',
  kleidung: 'Kleidung',
  sport_freizeit: 'Sport & Freizeit',
  haushalt: 'Haushalt',
  garten: 'Garten',
  fahrzeuge: 'Fahrzeuge',
  buecher_medien: 'Bücher & Medien',
  sonstiges: 'Sonstiges',
};

const CONDITION_COLORS: Record<string, string> = {
  neu: 'bg-emerald-100 text-emerald-800',
  wie_neu: 'bg-teal-100 text-teal-800',
  sehr_gut: 'bg-blue-100 text-blue-800',
  gut: 'bg-indigo-100 text-indigo-800',
  akzeptabel: 'bg-amber-100 text-amber-800',
  defekt: 'bg-red-100 text-red-800',
};

const CATEGORY_COLORS: Record<string, string> = {
  elektronik: 'bg-violet-100 text-violet-700',
  moebel: 'bg-amber-100 text-amber-700',
  kleidung: 'bg-pink-100 text-pink-700',
  sport_freizeit: 'bg-green-100 text-green-700',
  haushalt: 'bg-cyan-100 text-cyan-700',
  garten: 'bg-lime-100 text-lime-700',
  fahrzeuge: 'bg-orange-100 text-orange-700',
  buecher_medien: 'bg-indigo-100 text-indigo-700',
  sonstiges: 'bg-slate-100 text-slate-700',
};

export default function DashboardOverview() {
  const { artikelEinstellen, loading, error, fetchAll } = useDashboardData();

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<ArtikelEinstellen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ArtikelEinstellen | null>(null);

  const filtered = useMemo(() => {
    let items = artikelEinstellen;
    if (activeCategory) {
      items = items.filter(a => lookupKey(a.fields.kategorie) === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter(a =>
        (a.fields.artikelname ?? '').toLowerCase().includes(q) ||
        (a.fields.beschreibung ?? '').toLowerCase().includes(q) ||
        (a.fields.standort ?? '').toLowerCase().includes(q) ||
        (a.fields.vorname ?? '').toLowerCase().includes(q) ||
        (a.fields.nachname ?? '').toLowerCase().includes(q)
      );
    }
    return items;
  }, [artikelEinstellen, activeCategory, search]);

  const stats = useMemo(() => {
    const total = artikelEinstellen.length;
    const withPrice = artikelEinstellen.filter(a => a.fields.preis != null);
    const avgPrice = withPrice.length
      ? withPrice.reduce((s, a) => s + (a.fields.preis ?? 0), 0) / withPrice.length
      : 0;
    const categories = new Set(artikelEinstellen.map(a => lookupKey(a.fields.kategorie)).filter(Boolean)).size;
    const highestPrice = withPrice.length
      ? Math.max(...withPrice.map(a => a.fields.preis ?? 0))
      : 0;
    return { total, avgPrice, categories, highestPrice };
  }, [artikelEinstellen]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    artikelEinstellen.forEach(a => {
      const key = lookupKey(a.fields.kategorie) ?? 'sonstiges';
      counts[key] = (counts[key] ?? 0) + 1;
    });
    return counts;
  }, [artikelEinstellen]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteArtikelEinstellenEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  const openCreate = () => {
    setEditRecord(null);
    setDialogOpen(true);
  };

  const openEdit = (item: ArtikelEinstellen) => {
    setEditRecord(item);
    setDialogOpen(true);
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Marktplatz</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{artikelEinstellen.length} Artikel insgesamt</p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <Plus size={16} className="mr-2" />
          Artikel einstellen
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Artikel"
          value={String(stats.total)}
          description="Insgesamt eingestellt"
          icon={<ShoppingBag size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Ø Preis"
          value={formatCurrency(stats.avgPrice)}
          description="Durchschnittspreis"
          icon={<TrendingUp size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kategorien"
          value={String(stats.categories)}
          description="Verschiedene Bereiche"
          icon={<Layers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Höchstpreis"
          value={formatCurrency(stats.highestPrice)}
          description="Teuerstes Angebot"
          icon={<Tag size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveCategory(null)}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
            activeCategory === null
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
          }`}
        >
          Alle ({artikelEinstellen.length})
        </button>
        {Object.entries(categoryCounts)
          .sort((a, b) => b[1] - a[1])
          .map(([key, count]) => (
            <button
              key={key}
              onClick={() => setActiveCategory(activeCategory === key ? null : key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                activeCategory === key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              }`}
            >
              {CATEGORY_LABELS[key] ?? key} ({count})
            </button>
          ))}
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          placeholder="Artikel suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Listings Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
            <Package size={24} className="text-muted-foreground" />
          </div>
          <div>
            <p className="font-semibold text-foreground">Keine Artikel gefunden</p>
            <p className="text-sm text-muted-foreground mt-1">
              {artikelEinstellen.length === 0
                ? 'Stellen Sie Ihren ersten Artikel ein!'
                : 'Versuchen Sie eine andere Suche oder Kategorie.'}
            </p>
          </div>
          {artikelEinstellen.length === 0 && (
            <Button onClick={openCreate} size="sm">
              <Plus size={14} className="mr-1.5" />
              Jetzt einstellen
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(item => {
            const conditionKey = lookupKey(item.fields.zustand);
            const categoryKey = lookupKey(item.fields.kategorie);
            const sellerName = [item.fields.vorname, item.fields.nachname].filter(Boolean).join(' ');

            return (
              <div
                key={item.record_id}
                className="bg-card border border-border rounded-2xl overflow-hidden hover:shadow-md transition-shadow group flex flex-col"
              >
                {/* Photo or placeholder */}
                {item.fields.fotos ? (
                  <div className="h-40 overflow-hidden bg-muted">
                    <img
                      src={item.fields.fotos}
                      alt={item.fields.artikelname ?? 'Artikel'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                ) : (
                  <div className="h-40 bg-muted flex items-center justify-center">
                    <Package size={32} className="text-muted-foreground/40" />
                  </div>
                )}

                <div className="p-4 flex flex-col gap-2 flex-1">
                  {/* Category + Condition badges */}
                  <div className="flex flex-wrap gap-1.5">
                    {categoryKey && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[categoryKey] ?? 'bg-slate-100 text-slate-700'}`}>
                        {CATEGORY_LABELS[categoryKey] ?? displayLookup(item.fields.kategorie)}
                      </span>
                    )}
                    {conditionKey && (
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CONDITION_COLORS[conditionKey] ?? 'bg-slate-100 text-slate-700'}`}>
                        {displayLookup(item.fields.zustand)}
                      </span>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className="font-semibold text-foreground text-sm leading-snug line-clamp-2">
                    {item.fields.artikelname ?? 'Ohne Titel'}
                  </h3>

                  {/* Description */}
                  {item.fields.beschreibung && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.fields.beschreibung}
                    </p>
                  )}

                  <div className="flex-1" />

                  {/* Price */}
                  <div className="flex items-end justify-between mt-1">
                    <span className="text-lg font-bold text-primary">
                      {item.fields.preis != null ? formatCurrency(item.fields.preis) : 'Preis n. a.'}
                    </span>
                  </div>

                  {/* Seller + Location */}
                  <div className="flex flex-col gap-0.5 pt-1 border-t border-border">
                    {sellerName && (
                      <p className="text-xs text-muted-foreground truncate">{sellerName}</p>
                    )}
                    {item.fields.standort && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                        <MapPin size={11} className="shrink-0" />
                        {item.fields.standort}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={() => openEdit(item)}
                    >
                      <Pencil size={12} className="mr-1" />
                      Bearbeiten
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteTarget(item)}
                    >
                      <Trash2 size={12} />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <ArtikelEinstellenDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateArtikelEinstellenEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createArtikelEinstellenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['ArtikelEinstellen']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Artikel löschen"
        description={`Soll "${deleteTarget?.fields.artikelname ?? 'dieser Artikel'}" wirklich gelöscht werden?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-10 rounded-xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
