// ═══ Layer 1: Gemini API Response ═══

export interface TripPlanResponse {
  tripTitle: string;
  locations: LocationNode[];
  routes: RouteOption[];
}

export interface LocationNode {
  name: string;
  type: "origin" | "destination" | "layover" | "hub";
  country: string;
  stayDuration: number;
  hotels: HotelInfo[];
  localTransport: LocalTransport[];
  attractions: Attraction[];
  dailyBudget: DailyBudget;
  dining: DiningInfo;
}

export interface HotelInfo {
  name: string;
  tier: "budget" | "mid" | "luxury";
  pricePerNight: number;
  currency: string;
  rating: number;
  bookingSource: string;
  neighborhood: string;
  highlights: string[];
}

export interface LocalTransport {
  mode: "metro" | "taxi" | "bus" | "rideshare" | "tram" | "ferry";
  averageCost: number;
  dayPass: number | null;
  currency: string;
  description: string;
}

export interface Attraction {
  name: string;
  description: string;
  category:
    | "landmark"
    | "museum"
    | "nature"
    | "market"
    | "religious"
    | "entertainment"
    | "neighborhood"
    | "viewpoint";
  entryFee: number;
  currency: string;
  durationHours: number;
  bestTime: string;
}

export interface DailyBudget {
  budget: number;
  mid: number;
  luxury: number;
  currency: string;
}

export interface DiningInfo {
  streetFoodMeal: number;
  casualRestaurant: number;
  fineRestaurant: number;
  currency: string;
  mustTryDishes: MustTryDish[];
}

export interface MustTryDish {
  dish: string;
  description: string;
  typicalPrice: number;
  whereToTry: string;
}

export interface RouteOption {
  routeName: string;
  isPrimary: boolean;
  totalCost: number;
  currency: string;
  totalDuration: string;
  segments: Segment[];
}

export interface Segment {
  from: string;
  to: string;
  mode: "flight" | "train" | "bus" | "ferry" | "drive";
  cost: number;
  duration: string;
  carrier: string;
  details: string;
}

// ═══ Layer 2: Layouted Graph (after dagre) ═══

export interface LayoutedNode {
  id: string;
  label: string;
  type: LocationNode["type"];
  country: string;
  x: number;
  y: number;
  width: number;
  height: number;
  // Rich data from Gemini
  stayDuration: number;
  hotels: HotelInfo[];
  localTransport: LocalTransport[];
  attractions: Attraction[];
  dailyBudget: DailyBudget;
  dining: DiningInfo;
}

export type SubNodeKind = "hotel" | "sight" | "transport";

export interface LayoutedSubNode {
  id: string;
  parentId: string;
  kind: SubNodeKind;
  label: string;
  detail: string;
  x: number;
  y: number;
  width: number;
  height: number;
  data: HotelInfo | Attraction | LocalTransport;
}

export interface LayoutedEdge {
  id: string;
  source: string;
  target: string;
  isPrimary: boolean;
  routeName: string;
  mode: Segment["mode"];
  cost: number;
  duration: string;
  carrier: string;
  points: Point[];
}

export interface BranchEdge {
  id: string;
  parentId: string;
  childId: string;
  kind: SubNodeKind;
}

export interface Point {
  x: number;
  y: number;
}

// ═══ Layer 3: UI State ═══

export interface Camera {
  x: number;
  y: number;
  zoom: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface TripState {
  tripData: TripPlanResponse | null;
  nodes: LayoutedNode[];
  subNodes: LayoutedSubNode[];
  edges: LayoutedEdge[];
  branchEdges: BranchEdge[];
  loading: boolean;
  error: string | null;
  animationStart: number | null;
}

// ═══ Constants ═══

export const NODE_WIDTH = 260;
export const NODE_HEIGHT = 140;
export const SUB_NODE_WIDTH = 180;
export const SUB_NODE_HEIGHT = 48;
export const SUB_NODE_SPACING = 8;
export const BRANCH_GAP = 40;
