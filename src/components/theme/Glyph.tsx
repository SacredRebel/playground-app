import {BookOpen, Bot, Boxes, Building2, CalendarDays, ClipboardList, Compass, Contact, DoorOpen, FilePen, Flag, Gem, Globe, Hammer, Handshake, HeartHandshake, Home, IdCard, Info, Landmark, Leaf, Link2, ListChecks, Map as MapIcon, MapPin, Moon, Mountain, Orbit, Palette, PenLine, PersonStanding, Plus, Puzzle, Rainbow, Search, Settings, Shield, Smartphone, Sparkles, Sprout, Square, Sun, Sunrise, Tag, TrendingUp, Trophy, Type, Award, CircleDot, Hourglass, Lightbulb, LifeBuoy, MessageCircle, User, Wallet, BadgeCheck, Bird, Clapperboard, Crown, Droplets, Flame, Network, Nut, Trees, Shovel, Zap, Backpack, Bell, Footprints, LockKeyhole, Mic, Plug, Trash2, Drama, Flower2, Brain, Laptop, Rocket, Shirt, HandHeart, PawPrint, Flower, Hexagon, Gamepad2, Hand, Scissors, TriangleAlert, Video, MountainSnow, ScanFace, ReceiptText, Timer, Watch, SunMoon, Box, Glasses, Plane, RadioTower, Dna, Wrench, Telescope, Star, Check, KeyRound, Coins, Gift, History, Calculator, Scale, BellOff, ThumbsUp, Camera, MessageSquareText, Briefcase, Music, Megaphone, type LucideIcon} from 'lucide-react';
import {useInterfaceTheme} from './InterfaceTheme';

// The names pages use for their icons are Paul's original emoji; each is drawn as its line twin, in the colour of the words
// around it. A person who chose Emoji in Settings still sees the emoji.
const LINE: Record<string, LucideIcon> = {
  '🔑': KeyRound, '🪙': Coins, '🎁': Gift, '🕰️': History, '🧮': Calculator, '⚖️': Scale, '🔕': BellOff,
  '👤': User, '🔗': Link2, '🌱': Sprout, '📋': ListChecks, '🌍': Globe, '🌎': Compass, '✨': Sparkles, '🏗️': Building2, '🏡': Home, '🏠': Home, '🛠️': Hammer,
  '⚙️': Settings, '☀️': Sun, '🌙': Moon, '👛': Wallet, '🛡️': Shield, '🧩': Puzzle, '🌅': Sunrise, '🎨': Palette, '🏆': Trophy, '💛': LifeBuoy, '🧭': Compass,
  '⛰️': Mountain, '🗺️': MapIcon, '📝': FilePen, '🪐': Orbit, '🧍': PersonStanding, '🏅': Award, '🪪': IdCard, '💎': Gem, '📈': TrendingUp, '🌿': Leaf, '✍️': PenLine,
  '🏷️': Tag, '📚': BookOpen, '🤖': Bot, 'ℹ️': Info, '📍': MapPin, '➕': Plus, '🔎': Search, '🚪': DoorOpen, '🗓️': CalendarDays, '📱': Smartphone, '🤝': Handshake,
  '🌈': Rainbow, '🔤': Type, '🃏': Square, '🔘': CircleDot, '✏️': PenLine, '💬': MessageCircle, '⏳': Hourglass, '💡': Lightbulb, '🏛️': Landmark, '📦': Boxes,
  '👥': Contact, '🎯': Flag, '📊': ClipboardList, '💚': HeartHandshake, '🪱': Shovel, '💧': Droplets, '🦋': Bird, '⚡': Zap, '🎬': Clapperboard, '🌳': Trees, '🕸️': Network,
  '🔥': Flame, '✅': BadgeCheck, '📅': CalendarDays, '🌰': Nut, '👑': Crown, '🎒': Backpack, '🚶': Footprints, '🎙️': Mic, '🔌': Plug, '🔐': LockKeyhole, '🔔': Bell, '🗑️': Trash2,
  '🎭': Drama, '🌺': Flower2, '🌐': Globe, '🧠': Brain, '💻': Laptop, '🚀': Rocket, '👘': Shirt, '🤲': HandHeart, '👣': Footprints, '🦌': PawPrint, '🏵️': Flower, '🎙': Mic, '🐝': Hexagon, '🎮': Gamepad2,
  '🖐️': Hand, '💇': Scissors, '🧥': Shirt, '⚠️': TriangleAlert, '🎥': Video, '🌄': MountainSnow, '🪞': ScanFace, '🧾': ReceiptText, '⏱': Timer, '⌚': Watch, '🔒': LockKeyhole, '🌗': SunMoon, '🧊': Box, '🥽': Glasses, '🚁': Plane,
  // Outside services Playground may link to one day: a plain sign of what each is for, never its logo.
  '👍': ThumbsUp, '📷': Camera, '🗨️': MessageSquareText, '💼': Briefcase, '🎵': Music, '📣': Megaphone,
  '📡': RadioTower, '🧬': Dna, '🔧': Wrench, '🏙️': Building2, '🛸': Orbit, '🌌': Telescope, '✦': Star, '✓': Check,
};

export function Glyph({e, className = 'inline-block h-[1.1em] w-[1.1em] align-[-.15em]'}: {e: string; className?: string}) {
  const {theme} = useInterfaceTheme(); const Icon = LINE[e];
  return theme.icons === 'line' && Icon ? <Icon className={className} strokeWidth={1.7} aria-hidden /> : <>{e}</>;
}
