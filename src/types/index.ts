export type CameraMode = 'overview' | 'vista' | 'desk_pov' | 'focus_character' | 'wardrobe';
export type TimerMode = 'pomodoro' | 'stopwatch' | 'reading';
export type UserFocusState = 'idle' | 'focusing' | 'break';
export type ThemeId =
  | 'rainy_cafe'
  | 'night_study'
  | 'coastal_train'
  | 'forest_lib'
  | 'sakura_rooftop'
  | 'space_pod'
  | 'snow_chalet'
  | 'harbor_cafe'
  | 'manhattan_park'
  | 'nyc_winter'
  | 'jiangnan_teahouse'
  | 'shanghai_bund'
  | 'beijing_siheyuan';
export type LightingMood = 'warm' | 'dusk' | 'moonlight' | 'auto';
export type GraphicsQuality = 'low' | 'medium' | 'cinema';
export type HudSkin = 'warm_gold' | 'celadon' | 'frost_blue' | 'rose_dusk';

export type HairStyle = 'short' | 'bun' | 'bob' | 'curly';
export type Headwear = 'none' | 'beret' | 'headphones' | 'bear_ears' | 'bucket_hat' | 'cat_ears' | 'beanie' | 'astronaut';
export type Eyewear = 'none' | 'round_glasses' | 'sunglasses';
export type Outfit = 'hoodie' | 'cardigan' | 'shirt' | 'sweater';
export type DeskProp = 'coffee' | 'cat_figurine' | 'succulent' | 'orange_cat' | 'lamp' | 'vinyl' | 'matcha' | 'shiba' | 'bunny';

export interface AvatarConfig {
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  headwear: Headwear;
  eyewear: Eyewear;
  outfit: Outfit;
  outfitColor: string;
  deskProp: DeskProp;
}

export interface RoomOccupant {
  userId: string;
  nickname: string;
  seatIndex: number; // 0 ~ 7
  statusTag: string;
  focusState: UserFocusState;
  timerEndsAt: number | null;
  avatar: AvatarConfig;
  teamGroupId?: string | null;
  isBot?: boolean;
  region?: string;
}

export interface FocusSessionRecord {
  id: string;
  userId: string;
  mode: TimerMode;
  statusTag: string;
  taskNote?: string;
  bookId?: string;
  durationMinutes: number;
  beansEarned: number;
  roomTheme: string;
  completedAt: string;
  distractions?: number;
  teamBoost?: boolean;
}

export interface BookItem {
  id: string;
  title: string;
  author?: string;
  totalPages: number;
  currentPage: number;
  coverColor: string;
  totalFocusMinutes: number;
  status: 'reading' | 'finished';
}

export type ReactionType = 'coffee' | 'cheer' | 'team' | 'note';

export interface ReactionEvent {
  id: string;
  type: ReactionType;
  fromId: string;
  fromName: string;
  toId: string;
  at: number;
  note?: string;
}

export interface SeatDef {
  position: [number, number, number];
  rotationY: number;
  chair: 'stool' | 'chair' | 'booth' | 'sofa';
}

export type PetKind = 'orange_cat' | 'cat_figurine' | 'shiba' | 'bunny' | 'rug_cat';
