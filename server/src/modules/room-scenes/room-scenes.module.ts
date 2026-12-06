import {Module} from '@nestjs/common';
import {UploadsModule} from '../uploads/uploads.module.js';
import {AuthModule} from '../auth/auth.module.js';
import {RolesGuard} from '../../common/guards/roles.guard.js';
import {PermissionsGuard} from '../../common/guards/permissions.guard.js';
import {AdminRoomScenesController,PublicRoomScenesController} from './room-scenes.controller.js';
import {RoomScenesService} from './room-scenes.service.js';
@Module({imports:[AuthModule,UploadsModule],controllers:[AdminRoomScenesController,PublicRoomScenesController],providers:[RoomScenesService,RolesGuard,PermissionsGuard]})
export class RoomScenesModule {}
