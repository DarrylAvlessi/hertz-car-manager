export const HERO_PHOTO =
  "https://images.unsplash.com/photo-1616804947838-6646ae0e423d?auto=format&fit=crop&w=1800&q=88"
export const LOGIN_PHOTO =
  "https://images.unsplash.com/photo-1617244148194-7971ce22f2fb?auto=format&fit=crop&w=1200&q=88"

export const HERO_SLIDES = [
  {
    url: HERO_PHOTO,
    category: "MOBILITÉ AFFAIRES",
    label: "Berlines & accueil VIP",
  },
  {
    url: "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=1800&q=88",
    category: "FLOTTE PREMIUM",
    label: "Véhicules entretenus & contrôlés",
  },
  {
    url: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1800&q=88",
    category: "COURTE & LONGUE DURÉE",
    label: "Disponibilité en temps réel",
  },
  {
    url: "https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1800&q=88",
    category: "RÉSEAU HERTZ BÉNIN",
    label: "Pilotage multi-agences",
  },
] as const

export const MODULE_ICONS: Record<string, string> = {
  "Vue d’ensemble": "dashboard",
  Agences: "agency",
  Commerciaux: "sellers",
  Centres: "center",
  Véhicules: "car",
  "Véhicules de sous-location": "car",
  Locations: "rental",
  Réservations: "booking",
  Contraventions: "ticket",
  Clients: "client",
  Conducteurs: "driver",
  Administrateurs: "shield",
  Statistiques: "stats",
}
