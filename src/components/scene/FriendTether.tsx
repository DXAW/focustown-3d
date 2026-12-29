'use client';
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { QuadraticBezierLine } from '@react-three/drei';
import * as THREE from 'three';
import type { RoomOccupant, SeatDef } from '@/types';

const TEAM_COLORS = ['#ffb35c', '#ff8fab', '#80ed99', '#72efdd', '#a0c4ff'];

/** 好友同频 3D 彩色弧形连线（SPEC §4.1） */
export function FriendTether({ occupants, seats }: { occupants: RoomOccupant[]; seats: SeatDef[] }) {
  const pairs = useMemo(() => {
    const groups = new Map<string, RoomOccupant[]>();
    occupants.forEach((o) => {
      if (!o.teamGroupId) return;
      const list = groups.get(o.teamGroupId) ?? [];
      list.push(o);
      groups.set(o.teamGroupId, list);
    });
    const out: { key: string; start: [number, number, number]; end: [number, number, number]; mid: [number, number, number]; color: string }[] = [];
    let gi = 0;
    groups.forEach((list, gid) => {
      if (list.length < 2) return;
      const color = TEAM_COLORS[gi++ % TEAM_COLORS.length];
      for (let i = 0; i < list.length - 1; i++) {
        const a = seats[list[i].seatIndex];
        const b = seats[list[i + 1].seatIndex];
        if (!a || !b) continue;
        const start: [number, number, number] = [a.position[0], a.position[1] + 1.5, a.position[2]];
        const end: [number, number, number] = [b.position[0], b.position[1] + 1.5, b.position[2]];
        const mid: [number, number, number] = [
          (start[0] + end[0]) / 2,
          Math.max(start[1], end[1]) + 1.15,
          (start[2] + end[2]) / 2,
        ];
        out.push({ key: `${gid}-${i}`, start, end, mid, color });
      }
    });
    return out;
  }, [occupants, seats]);

  return (
    <group>
      {pairs.map(({ key, ...rest }) => (
        <TetherArc key={key} {...rest} />
      ))}
    </group>
  );
}

function TetherArc({
  start,
  mid,
  end,
  color,
}: {
  start: [number, number, number];
  mid: [number, number, number];
  end: [number, number, number];
  color: string;
}) {
  const orb = useRef<THREE.Mesh>(null);
  const curve = useMemo(
    () => new THREE.QuadraticBezierCurve3(new THREE.Vector3(...start), new THREE.Vector3(...mid), new THREE.Vector3(...end)),
    [start, mid, end],
  );
  useFrame(({ clock }) => {
    if (!orb.current) return;
    const t = (clock.elapsedTime * 0.35) % 1;
    orb.current.position.copy(curve.getPoint(t));
  });
  return (
    <group>
      <QuadraticBezierLine start={start} mid={mid} end={end} color={color} lineWidth={2.5} transparent opacity={0.85} dashed dashScale={8} />
      <mesh ref={orb}>
        <sphereGeometry args={[0.075, 10, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
}
