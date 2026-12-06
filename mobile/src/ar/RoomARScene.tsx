import React, { useRef, useState } from 'react';
import { Viro3DObject, ViroAmbientLight, ViroARPlaneSelector, ViroARScene, ViroTrackingStateConstants } from '@reactvision/react-viro';
import type { ViroARPlaneSelector as PlaneSelector } from '@reactvision/react-viro';
import type { ViroAnchor } from '@reactvision/react-viro/dist/components/Types/ViroEvents';
import type { Viro3DPoint } from '@reactvision/react-viro/dist/components/Types/ViroUtils';
import { getARProduct } from '../catalog/ar-products';
import { selectRoomItem, setModelFailed, setModelLoading, setPlaneFound, setPlaneSelected, setRoomItemPosition, setTracking, useARRoom } from '../state/ar-room-store';

function isUsableFloor(anchor: ViroAnchor) {
  return anchor.type === 'plane' && (anchor.alignment === 'HorizontalUpward' || anchor.alignment === 'Horizontal') && (!anchor.classification || ['Floor', 'Unknown', 'None'].includes(anchor.classification)) && (anchor.width ?? 0) >= 0.8 && (anchor.height ?? 0) >= 0.8;
}
export function RoomARScene() {
  const room = useARRoom();
  const selector = useRef<PlaneSelector | null>(null);
  const planes = useRef(new Map<string, number>());
  const activePlane = useRef<string | null>(null);
  const lastHit = useRef(0);
  const [preview, setPreview] = useState<Viro3DPoint | null>(null);
  const [floorHeight, setFloorHeight] = useState(0);
  const first = room.items[0];
  const model = first && getARProduct(first.productId);
  function remove(anchor: ViroAnchor) {
    if (!planes.current.delete(anchor.anchorId)) return;
    selector.current?.handleAnchorRemoved(anchor);
    setPlaneFound(planes.current.size > 0);
    if (activePlane.current === anchor.anchorId) { activePlane.current = null; setPlaneSelected(false); }
  }
  function observe(anchor: ViroAnchor) {
    if (!isUsableFloor(anchor)) { remove(anchor); return; }
    const known = planes.current.has(anchor.anchorId);
    planes.current.set(anchor.anchorId, anchor.position[1]);
    if (known) selector.current?.handleAnchorUpdated(anchor); else selector.current?.handleAnchorFound(anchor);
    setPlaneFound(true);
  }
  return <ViroARScene anchorDetectionTypes={['PlanesHorizontal']} onTrackingUpdated={(value) => setTracking(value === ViroTrackingStateConstants.TRACKING_NORMAL ? 'normal' : value === ViroTrackingStateConstants.TRACKING_LIMITED ? 'limited' : 'unavailable')} onAnchorFound={observe} onAnchorUpdated={observe} onAnchorRemoved={(anchor) => { if (anchor) remove(anchor); }} onCameraARHitTest={({ hitTestResults }) => {
    if (room.planeSelected || Date.now() - lastHit.current < 120) return;
    lastHit.current = Date.now();
    const hit = hitTestResults.find((result) => result.type === 'ExistingPlaneUsingExtent' && [...planes.current.values()].some((height) => Math.abs(height - result.transform.position[1]) < 0.08));
    setPreview(hit?.transform.position ?? null);
  }}>
    <ViroAmbientLight color="#ffffff" intensity={170} />
    {!room.planeSelected && room.tracking === 'normal' && preview && model && <Viro3DObject key={`preview-${first.instanceId}`} source={model.source} type="GLB" position={[preview[0], preview[1] + model.floorOffsetMeters, preview[2]]} scale={model.scale} opacity={0.4} ignoreEventHandling onError={() => setModelFailed(first.instanceId)} />}
    <ViroARPlaneSelector ref={selector} minHeight={0.8} minWidth={0.8} alignment="HorizontalUpward" onPlaneDetected={isUsableFloor} hideOverlayOnSelection onPlaneSelected={(plane, tap) => {
      if (room.tracking !== 'normal') { selector.current?.reset(); return; }
      activePlane.current = plane.anchorId; setFloorHeight(tap?.[1] ?? plane.position[1]); setPreview(null); setPlaneSelected(true);
    }} onPlaneRemoved={(id) => { if (activePlane.current === id) { activePlane.current = null; setPlaneSelected(false); } }}>
      {room.items.map((item) => { const product = getARProduct(item.productId); if (!product || product.placement !== 'floor') return null; return <Viro3DObject key={item.instanceId} source={product.source} type="GLB" position={[item.position[0], product.floorOffsetMeters, item.position[2]]} rotation={[0, item.rotationY, 0]} scale={product.scale} dragType="FixedToPlane" dragPlane={{ planePoint: [0, floorHeight + product.floorOffsetMeters, 0], planeNormal: [0, 1, 0], maxDistance: 7 }} onClick={() => selectRoomItem(item.instanceId)} onDrag={(position) => setRoomItemPosition(item.instanceId, position)} onLoadStart={() => setModelLoading(item.instanceId, true)} onLoadEnd={(event) => event.nativeEvent.success ? setModelLoading(item.instanceId, false) : setModelFailed(item.instanceId)} onError={() => setModelFailed(item.instanceId)} />; })}
    </ViroARPlaneSelector>
  </ViroARScene>;
}
