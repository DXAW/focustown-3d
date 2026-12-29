import { RoomExperience } from '@/components/RoomExperience';

export default function PrivateRoomPage({ params }: { params: { roomId: string } }) {
  const code = decodeURIComponent(params.roomId).toUpperCase().slice(0, 12);
  return <RoomExperience roomId={code} />;
}
