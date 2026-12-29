'use client';
import dynamic from 'next/dynamic';
import { useRoomRuntime } from '@/lib/useRoomRuntime';
import { useKeyboardShortcuts } from '@/lib/useKeyboardShortcuts';
import { TopBar } from '@/components/hud/TopBar';
import { TimerDock } from '@/components/hud/TimerDock';
import { WardrobeDrawer } from '@/components/hud/WardrobeDrawer';
import { AudioMixerPopover } from '@/components/hud/AudioMixerPopover';
import { TodoPopover } from '@/components/hud/TodoPopover';
import { StatsModal } from '@/components/hud/StatsModal';
import { ReceiptModal } from '@/components/hud/ReceiptModal';
import { OccupantMenu } from '@/components/hud/OccupantMenu';
import { OnboardingModal } from '@/components/hud/OnboardingModal';
import { MobileNavBar } from '@/components/hud/MobileNavBar';
import { PetCompanionModal } from '@/components/hud/PetCompanionModal';
import { BreathingGuide } from '@/components/hud/BreathingGuide';
import { AudioVisualizerBar } from '@/components/hud/AudioVisualizerBar';
import { DesktopAudioDock } from '@/components/hud/DesktopAudioDock';
import { MiniPiPOverlay } from '@/components/hud/MiniPiPOverlay';
import { StreamPlayerPopover } from '@/components/hud/StreamPlayerPopover';
import { StickyBoardModal } from '@/components/hud/StickyBoardModal';
import { CoFocusPolaroidModal } from '@/components/hud/CoFocusPolaroidModal';
import { CommandPalette } from '@/components/hud/CommandPalette';
import { WeeklyReportModal } from '@/components/hud/WeeklyReportModal';
import { ZenFlipClockOverlay } from '@/components/hud/ZenFlipClockOverlay';
import { ToastLayer } from '@/components/hud/ToastLayer';
import { useUserStore } from '@/stores/useUserStore';

const StudyCanvas = dynamic(() => import('@/components/scene/StudyCanvas').then((m) => m.StudyCanvas), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 flex items-center justify-center bg-night-900 text-sm text-cream-200">
      正在点亮 3D 治愈自习室…
    </div>
  ),
});

export function RoomExperience({ roomId }: { roomId: string }) {
  useRoomRuntime(roomId);
  useKeyboardShortcuts();
  const hudSkin = useUserStore((s) => s.settings.hudSkin ?? 'warm_gold');
  return (
    <main data-hud-skin={hudSkin} className="relative h-screen w-screen overflow-hidden bg-night-900">
      <StudyCanvas />
      <TopBar />
      <ZenFlipClockOverlay />
      <TimerDock />
      <DesktopAudioDock />
      <AudioVisualizerBar />
      <MobileNavBar />
      <WardrobeDrawer />
      <AudioMixerPopover />
      <StreamPlayerPopover />
      <TodoPopover />
      <PetCompanionModal />
      <BreathingGuide />
      <OccupantMenu />
      <StatsModal />
      <ReceiptModal />
      <StickyBoardModal />
      <CoFocusPolaroidModal />
      <WeeklyReportModal />
      <CommandPalette />
      <MiniPiPOverlay />
      <OnboardingModal />
      <ToastLayer />
    </main>
  );
}
