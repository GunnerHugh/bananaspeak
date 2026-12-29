import {
  Bed, Box, CalendarDays, Camera, Car, Cloud, Crown, DoorOpen, Drum, Footprints, Gift, Hand, History, Layers, Lightbulb, Link2, Mail, Map, MapPin,
  MessageCircleQuestion, Mic, Music, Package, Plane, Refrigerator, Repeat, Sandwich, Scissors, ShoppingBag, Swords, Timer, TriangleAlert, Tv, UserRound, Users, Wallet, Wheat, Wind, Zap, ZoomOut,
} from 'lucide-react';
import type { PictureSide } from '../types';

const ICONS = {
  Bed, Box, CalendarDays, Camera, Car, Cloud, Crown, DoorOpen, Drum, Footprints, Gift, Hand, History, Layers, Lightbulb, Link2, Mail, Map, MapPin,
  MessageCircleQuestion, Mic, Music, Package, Plane, Refrigerator, Repeat, Sandwich, Scissors, ShoppingBag, Swords, Timer, TriangleAlert, Tv, UserRound, Users, Wallet, Wheat, Wind, Zap, ZoomOut,
};
export type PictureIcon = keyof typeof ICONS;

/** 헷갈리는 두 감각을 나란히 놓은 비유 그림 */
export default function Picture({ sides }: { sides: [PictureSide, PictureSide] }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {sides.map((side, i) => {
        const Icon = ICONS[side.icon];
        return (
          <div key={i} className={`min-w-0 rounded-2xl p-3 text-center ${i ? 'bg-ink text-surface' : 'bg-surface text-ink ring-1 ring-inset ring-edge'}`}>
            <Icon size={36} strokeWidth={1.8} className="mx-auto my-1" aria-hidden />
            <p className="font-bold leading-snug">{side.label}</p>
            {side.en && <p lang="en" className="mt-0.5 break-words text-[0.9375rem] leading-snug">{side.en}</p>}
          </div>
        );
      })}
    </div>
  );
}
