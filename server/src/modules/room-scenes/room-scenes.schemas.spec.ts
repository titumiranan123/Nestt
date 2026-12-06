import {describe,it,expect} from 'vitest';
import {saveRoomSceneSchema} from './room-scenes.schemas.js';
const base = {name:'Living room',slug:'living-room',category:'LIVING_ROOM',furnishingLevel:'FULLY_FURNISHED',widthM:5,lengthM:4,heightM:2.8};
const furniture = {productVariantId:'a3b3b4a5-7b12-44d2-9853-01b454811002',positionX:0,positionZ:1};
describe('room scene validation', () => {
  it('allows an unfinished draft',()=>expect(saveRoomSceneSchema.safeParse(base).success).toBe(true));
  it('requires assets and furniture when publishing a furnished room',()=>expect(saveRoomSceneSchema.safeParse({...base,status:'PUBLISHED'}).success).toBe(false));
  it('accepts a complete furnished scene and repeated variants',()=>expect(saveRoomSceneSchema.safeParse({...base,status:'PUBLISHED',interiorModelUrl:'/media/models/room.glb',thumbnailUrl:'/media/images/room.webp',items:[furniture,furniture]}).success).toBe(true));
  it('rejects furniture in an empty room and invalid dimensions',()=>{expect(saveRoomSceneSchema.safeParse({...base,furnishingLevel:'EMPTY',items:[furniture]}).success).toBe(false);expect(saveRoomSceneSchema.safeParse({...base,widthM:0}).success).toBe(false);});
  it('rejects unsafe model URLs and unsupported scene settings',()=>{expect(saveRoomSceneSchema.safeParse({...base,interiorModelUrl:'//evil.test/x'}).success).toBe(false);expect(saveRoomSceneSchema.safeParse({...base,sceneConfig:{version:2}}).success).toBe(false);});
});
